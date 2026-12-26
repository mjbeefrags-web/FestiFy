"""A free, local music recommender.

Everything here runs on the self-hosted box with no paid services and no API
keys. It learns from two things you already have on disk: the play history
(`plays`) and the library itself. From those it works out which artists you keep
returning to, what you like, and what you have not heard in a while, then:

* recommends library songs you would enjoy right now (``recommend_songs``),
* builds a mix for each favourite artist (``mixes``), a few artists a mix for each day (``daily``)
  and a station for each artist you return to (``stations``),
* names songs you have been playing and finds what goes with them (``because``),
* extends a queue that has run dry into artist radio (``radio`` / ``next_up``),
* and surfaces brand-new songs you do not own yet (``discover``), reusing the
  public catalog search filtered to things outside your library.

The model is deliberately simple and explainable: a recency-decayed affinity per
artist and album, nudged by likes and play counts. No training, no external
call for the core — only ``discover`` touches the network.
"""
from __future__ import annotations

import random
import re
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from itertools import pairwise

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import present
from ..db import utcnow
from ..models import Album, Play, Track
from . import catalog

# How fast an old play stops counting: a listen 30 days ago is worth half of one today.
HALF_LIFE_DAYS = 30.0
# Songs heard in the last few days are pushed down so recommendations feel fresh.
RECENT_PENALTY_DAYS = 3.0
# "Because you listened to …" only looks at songs played this recently.
BECAUSE_DAYS = 30
# Two songs played this close together were one sitting, which says they go together.
SITTING_MINUTES = 45


@dataclass
class Taste:
    """A snapshot of what the listener gravitates toward, derived from history."""

    artist: dict[str, float]
    album: dict[int, float]
    plays: int

    def top_artists(self, n: int) -> list[str]:
        return [a for a, _ in sorted(self.artist.items(), key=lambda kv: kv[1], reverse=True)[:n]]

    @property
    def has_signal(self) -> bool:
        return bool(self.artist)


def _decay(age_days: float) -> float:
    return 0.5 ** (max(0.0, age_days) / HALF_LIFE_DAYS)


def _artist_of(track: Track) -> str:
    return (track.artist or (track.album.artist if track.album else "") or "Unknown").strip()


def build_taste(session: Session) -> Taste:
    """Weigh every artist and album by recency-decayed listens, likes and replays."""
    now = utcnow()
    artist: dict[str, float] = defaultdict(float)
    album: dict[int, float] = defaultdict(float)

    rows = session.execute(
        select(Play.played_at, Play.seconds, Track.album_id, Track.artist, Album.artist)
        .join(Track, Track.id == Play.track_id)
        .join(Album, Album.id == Track.album_id)
        .where(Track.kind == "music")
    ).all()
    plays = 0
    for played_at, seconds, album_id, track_artist, album_artist in rows:
        plays += 1
        age = (now - played_at).total_seconds() / 86400
        engagement = 1.0 + min(1.0, (seconds or 0) / 180.0)  # a longer listen is a stronger vote
        weight = _decay(age) * engagement
        name = (track_artist or album_artist or "Unknown").strip()
        artist[name] += weight
        album[album_id] += weight

    # Likes and play counts are a weaker, timeless signal, so a library with no
    # recorded plays yet still produces sensible taste.
    owned = session.execute(
        select(Track.artist, Album.artist, Track.album_id, Track.play_count, Track.liked)
        .join(Album, Album.id == Track.album_id)
        .where(Track.kind == "music", Track.file_path != "")
    ).all()
    for track_artist, album_artist, album_id, play_count, is_liked in owned:
        bonus = (0.6 if is_liked else 0.0) + min(2.0, (play_count or 0) * 0.15)
        if not bonus:
            continue
        name = (track_artist or album_artist or "Unknown").strip()
        artist[name] += bonus
        album[album_id] += bonus * 0.5

    return Taste(artist=dict(artist), album=dict(album), plays=plays)


def _library(session: Session) -> list[Track]:
    return list(session.scalars(present.playable("music")).all())


def recommend_songs(
    session: Session, limit: int = 30, exclude_ids: set[int] | None = None, taste: Taste | None = None
) -> list[Track]:
    """Library songs the listener would enjoy now: high artist affinity, not worn out."""
    taste = taste or build_taste(session)
    exclude = set(exclude_ids or ())
    now = utcnow()

    scored: list[tuple[float, Track]] = []
    for t in _library(session):
        if t.id in exclude:
            continue
        name = _artist_of(t)
        score = taste.artist.get(name, 0.0) + taste.album.get(t.album_id, 0.0) * 0.4
        if t.liked:
            score += 0.5
        if t.last_played:
            age = (now - t.last_played).total_seconds() / 86400
            if age < RECENT_PENALTY_DAYS:
                score -= (RECENT_PENALTY_DAYS - age) * 0.8
        # A little newness so a cold library (no plays, no likes) still orders well,
        # and a little noise so the shelf is not identical every refresh.
        if (now - t.created_at).total_seconds() / 86400 < 30:
            score += 0.15
        score += random.random() * 0.3
        scored.append((score, t))

    scored.sort(key=lambda s: s[0], reverse=True)
    return [t for _, t in scored[:limit]]


def radio(session: Session, seed_track_id: int, limit: int = 40, taste: Taste | None = None) -> list[Track]:
    """Songs that go with a seed: same artist first, then the wider taste, then the album."""
    seed = session.get(Track, seed_track_id)
    if not seed:
        return recommend_songs(session, limit, taste=taste)
    taste = taste or build_taste(session)
    seed_artist = _artist_of(seed).lower()

    scored: list[tuple[float, Track]] = []
    for t in _library(session):
        if t.id == seed_track_id:
            continue
        name = _artist_of(t)
        score = taste.artist.get(name, 0.0) * 0.3
        if seed_artist and name.lower() == seed_artist:
            score += 3.0
        if t.album_id == seed.album_id:
            score += 1.0
        if t.liked:
            score += 0.3
        score += random.random()
        scored.append((score, t))

    scored.sort(key=lambda s: s[0], reverse=True)
    return [t for _, t in scored[:limit]]


def next_up(session: Session, seed_track_id: int | None, limit: int = 25) -> list[Track]:
    """What to play when the queue empties: radio off the current song, or plain picks."""
    taste = build_taste(session)
    exclude = {seed_track_id} if seed_track_id else None
    if seed_track_id:
        return radio(session, seed_track_id, limit, taste=taste)
    return recommend_songs(session, limit, exclude_ids=exclude, taste=taste)


def mixes(session: Session, max_mixes: int = 5, per_mix: int = 25) -> list[dict]:
    """"Because you listened to …" lists, one per favourite artist with enough songs."""
    taste = build_taste(session)
    by_artist: dict[str, list[Track]] = defaultdict(list)
    for t in _library(session):
        by_artist[_artist_of(t)].append(t)

    out: list[dict] = []
    for name in taste.top_artists(max_mixes * 3):
        if name.strip().lower() in ("", "unknown"):
            continue
        pool = by_artist.get(name) or []
        if len(pool) < 3:
            continue
        random.shuffle(pool)
        picked = pool[:per_mix]
        art: list[str] = []
        for t in picked:
            cover = present.cover_url(t.album)
            if cover and cover not in art:
                art.append(cover)
            if len(art) == 4:
                break
        out.append({
            "id": f"artist-{re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or 'mix'}",
            "title": name,
            "subtitle": f"Because you listened to {name}",
            "art": art,
            "tracks": picked,
        })
        if len(out) >= max_mixes:
            break
    return out


def _covers(tracks: list[Track], most: int = 4) -> list[str]:
    covers = dict.fromkeys(c for t in tracks if (c := present.cover_url(t.album)))
    return list(covers)[:most]


def _listed(names: list[str], most: int = 3) -> str:
    shown = names[:most]
    if len(names) > most:
        return f"{', '.join(shown)} and more"
    return shown[0] if len(shown) == 1 else f"{', '.join(shown[:-1])} and {shown[-1]}"


def daily(session: Session, day: date | None = None, most: int = 6, artists: int = 3, per_mix: int = 25) -> list[dict]:
    """A few artists together in each mix, no song in two of them. The same all day, different tomorrow."""
    dice = random.Random((day or date.today()).toordinal())
    taste = build_taste(session)
    pools: dict[str, dict[tuple[str, str], Track]] = defaultdict(dict)
    for t in _library(session):
        name = _artist_of(t)
        if name.lower() not in ("", "unknown"):
            pools[name].setdefault(_same(t), t)
    ranked = sorted((n for n in pools if len(pools[n]) >= 2), key=lambda n: (-taste.artist.get(n, 0.0), n))
    count = min(most, len(ranked) // 2)
    if not count:
        return []

    # Deal the artists out like cards, so that every mix is led by somebody you play a lot.
    hands: list[list[str]] = [ranked[i::count][:artists] for i in range(count)]
    out: list[dict] = []
    for hand in hands:
        stacks = [dice.sample(list(pools[n].values()), len(pools[n])) for n in hand]
        picked: list[Track] = []
        while len(picked) < per_mix and any(stacks):  # take turns, so that nobody fills it alone
            for stack in stacks:
                if stack and len(picked) < per_mix:
                    picked.append(stack.pop())
        if len(picked) >= 4:
            n = len(out) + 1
            out.append({"id": f"daily-{n}", "title": f"Daily mix {n}", "subtitle": _listed(hand),
                        "art": _covers(picked), "tracks": picked})
    return out


def stations(session: Session, most: int = 10) -> list[dict]:
    """Radio that starts from an artist you return to, and who else is likely to come up."""
    taste = build_taste(session)
    library = {t.id: t for t in _library(session)}
    by_artist: dict[str, list[Track]] = defaultdict(list)
    for t in library.values():
        by_artist[_artist_of(t)].append(t)

    together: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    plays = [(library[tid], at) for tid, at in session.execute(
        select(Play.track_id, Play.played_at).order_by(Play.played_at)).all() if tid in library]
    for (a, at), (b, bt) in pairwise(plays):
        one, two = _artist_of(a), _artist_of(b)
        if one != two and bt - at <= timedelta(minutes=SITTING_MINUTES):
            together[one][two] += 1
            together[two][one] += 1

    known = [n for n in taste.top_artists(len(taste.artist)) if n in by_artist and n.lower() not in ("", "unknown")]
    out: list[dict] = []
    for name in known[:most]:
        mine = by_artist[name]
        seed = max(mine, key=lambda t: (t.play_count or 0, bool(t.liked), -t.id))
        also = sorted((n for n in known if n != name), key=lambda n: (-together[name].get(n, 0.0), -taste.artist[n]))
        out.append({"artist": name, "seed": seed.id, "also": also[:3], "art": _covers(mine, 1)})
    return out


def _same(t: Track) -> tuple[str, str]:
    """Two copies of one song (a single and the album cut, say) count as one."""
    return catalog.song_key(t.title), catalog.name_key(catalog.first_artist(_artist_of(t)))


def because(session: Session, shelves: int = 4, per_shelf: int = 10, least: int = 3) -> list[dict]:
    """Songs you have been playing, each with the library songs that go with it.

    What you play in the same sitting counts most, whoever made it, then the same artist
    and album. One shelf an artist, and no song is offered twice.
    """
    now = utcnow()
    plays = session.execute(
        select(Play.track_id, Play.played_at).where(Play.played_at >= now - timedelta(days=BECAUSE_DAYS))
        .order_by(Play.played_at)
    ).all()
    library = {t.id: t for t in _library(session)}
    plays = [(tid, at) for tid, at in plays if tid in library]
    if not plays:
        return []

    weight: dict[int, float] = defaultdict(float)
    count: dict[int, int] = defaultdict(int)
    last: dict[int, datetime] = {}
    together: dict[int, dict[int, float]] = defaultdict(lambda: defaultdict(float))
    sitting = timedelta(minutes=SITTING_MINUTES)
    start = 0
    for i, (tid, at) in enumerate(plays):
        weight[tid] += 0.5 ** ((now - at).total_seconds() / 86400 / 7)  # this week matters most
        count[tid] += 1
        last[tid] = at
        while at - plays[start][1] > sitting:
            start += 1
        for other, _ in plays[start:i]:
            if other != tid:
                together[tid][other] += 1
                together[other][tid] += 1

    seeds: dict[str, int] = {}  # the song you play most by each artist
    for tid in sorted(weight, key=lambda k: (-weight[k], k)):
        artist = _artist_of(library[tid]).lower()
        if artist not in ("", "unknown"):
            seeds.setdefault(artist, tid)

    def goes_with(seed: Track, artist: str) -> list[Track]:
        scored = []
        for t in library.values():
            if _same(t) == _same(seed):
                continue
            score = min(6.0, together[seed.id].get(t.id, 0.0) * 1.5)
            if _artist_of(t).lower() == artist:
                score += 2.0
            if t.album_id == seed.album_id:
                score += 1.0
            if score:
                scored.append((score + (0.5 if t.liked else 0.0), t))
        scored.sort(key=lambda s: (-s[0], s[1].id))
        return [t for _, t in scored]

    picks = [(library[tid], goes_with(library[tid], artist)) for artist, tid in seeds.items()]
    picks = [(seed, found) for seed, found in picks if len(found) >= least][:shelves]
    used = {_same(seed) for seed, _ in picks}  # a song with its own shelf isn't inside another
    out: list[dict] = []
    for seed, found in picks:
        songs: list[Track] = []
        for t in found:
            if _same(t) not in used and len(songs) < per_shelf:
                used.add(_same(t))
                songs.append(t)
        if len(songs) >= least:
            out.append({"track": seed, "plays": count[seed.id], "last_played": last[seed.id], "songs": songs})
    return out


def _owned_keys(session: Session) -> set[str]:
    return set(session.scalars(select(Track.external_id).where(Track.external_id != "", Track.file_path != "")))


def discover(session: Session, limit: int = 24) -> list[dict]:
    """New songs you do not own, grouped by the artist you love. Best-effort over the network."""
    taste = build_taste(session)
    terms = [a for a in taste.top_artists(8) if a.strip().lower() not in ("", "unknown")][:5]
    if not terms:
        return []
    owned = _owned_keys(session)
    each = max(1, -(-limit // len(terms)))  # everybody gets a share of the page
    groups: list[dict] = []
    seen = {_same(t) for t in _library(session)}

    for term in terms:
        try:
            songs = catalog.search(term)["songs"]
        except catalog.CatalogError:
            continue
        picked: list[dict] = []
        for song in songs:
            if song.get("key") in owned:
                continue
            sig = (catalog.song_key(song.get("title", "")),
                   catalog.name_key(catalog.first_artist(song.get("artist", ""))))
            if not sig[0] or sig in seen:
                continue
            seen.add(sig)
            song["owned"] = False
            picked.append(song)
            if len(picked) >= each:
                break
        if picked:
            groups.append({"artist": term, "songs": picked})
    return groups
