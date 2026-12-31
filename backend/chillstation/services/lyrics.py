"""Synced lyrics from LRCLIB (lrclib.net), a free and open lyrics database."""
from __future__ import annotations

import re

import requests

from ..models import Track
from . import catalog


class LyricsUnavailable(Exception):
    pass


#: "(feat. Somebody)", which the search takes for part of the name.
GUESTS = re.compile(r"\s*[\[(](?:feat|ft|with)\b[^\])]*[\])]", re.I)
#: Seconds a recording may differ from the one the lines were timed to.
CLOSE = 6


def _nearest(hits: list[dict], duration: int) -> dict:
    """The version timed to a recording of about this length, or any version's words without their times."""
    def off(hit: dict) -> float:
        return abs((hit.get("duration") or 0) - duration) if duration else 0.0
    timed = [h for h in hits if h.get("syncedLyrics") and off(h) <= CLOSE]
    if timed:
        return min(timed, key=off)
    return {**min(hits, key=off), "syncedLyrics": None} if hits else {}


@catalog.ttl_cache(86400, maxsize=512)
def _fetch(title: str, artist: str, album: str, duration: int) -> dict:
    params = {"track_name": title, "artist_name": artist}
    if album:
        params["album_name"] = album
    if duration:
        params["duration"] = duration
    try:
        response = requests.get("https://lrclib.net/api/get", params=params, headers=catalog.UA, timeout=8)
        data = response.json() if response.ok else {}
        if not data.get("syncedLyrics") and not data.get("instrumental"):
            response = requests.get("https://lrclib.net/api/search",
                                    params={"track_name": GUESTS.sub("", title), "artist_name": artist},
                                    headers=catalog.UA, timeout=8)
            data = _nearest(response.json() if response.ok else [], duration) or data
    except (requests.RequestException, ValueError) as exc:
        raise LyricsUnavailable("The lyrics service didn't respond.") from exc
    return {
        "synced": data.get("syncedLyrics") or "",
        "plain": data.get("plainLyrics") or "",
        "instrumental": bool(data.get("instrumental")),
    }


def for_track(track: Track) -> dict:
    return for_song(track.title, track.display_artist, track.album.title if track.album else "", track.duration)


def for_song(title: str, artist: str, album: str, duration: float | None) -> dict:
    if album.endswith(("(Single)", "downloads", "Uploads")):
        album = ""
    album = album.removesuffix(" (8D)")
    return _fetch(title, artist, album, round(duration or 0))
