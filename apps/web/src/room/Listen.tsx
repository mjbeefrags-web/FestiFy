/** What hangs on the wall: everything you own, or the part of it you picked. */
import { useCallback, useMemo, useState } from "react";
import { api, type Album, type Track } from "../api/client";
import { useHome, useLibrary } from "../api/hooks";
import { openMenu, toast } from "../components/ui";
import { dreamKey, dreamOf } from "../dream/match";
import { albumMenu, albumTracks, ensurePlaylists, playTracks, trackMenu } from "../lib/actions";
import { usePlayer } from "../player/store";
import { toggle } from "../player/engine";
import { useDoor, warmDoor } from "./enter";
import { type Hanging, Wall } from "./Hangings";
import { type Place, PLACES, placeOf } from "./places";

const failed = (e: Error) => { toast(e.message, "error"); };
const isPlaying = (key: string) => { const c = usePlayer.getState().current; return !!c && (key === `a${c.albumId}` || key === `s${c.id}`); };

const ofAlbum = (a: Album): Hanging => ({
  key: `a${a.id}`, art: a.art, title: a.title, sub: a.artist, says: `Play ${a.title} by ${a.artist || "unknown artist"}`,
  press: () => { if (isPlaying(`a${a.id}`)) toggle(); else void albumTracks(a.id).then((t) => playTracks(t, 0, { label: a.title, url: `/album/${a.id}`, shuffle: false })).catch(failed); },
  menu: (at) => openMenu(albumMenu(a), at),
});
const ofSong = (t: Track, i: number, list: Track[], label: string, url: string): Hanging => ({
  key: `s${t.id}`, art: t.art, title: t.title, sub: t.artist, says: `Play ${t.title} by ${t.artist}`,
  press: () => { if (isPlaying(`s${t.id}`)) toggle(); else playTracks(list, i, { label, url, shuffle: false }); },
  menu: (at) => { void ensurePlaylists().then(() => openMenu(trackMenu(t), at)); },
});

type Pick = "all" | "lately" | "liked" | number;

export function ListenWall() {
  const { data } = useLibrary(), { data: home } = useHome(), through = useDoor();
  const [pick, setPick] = useState<Pick>("all"), [list, setList] = useState<{ id: number; tracks: Track[] } | null>(null);
  const now = usePlayer((s) => (s.current ? `${s.current.key}` : "")), songId = usePlayer((s) => s.current?.id), albumId = usePlayer((s) => s.current?.albumId);
  const isOn = useCallback((key: string) => (songId !== undefined && key === `s${songId}`) || (albumId !== undefined && key === `a${albumId}`), [songId, albumId]);

  const doors = useMemo(() => {
    const way = (place: Place, title = place.title): Hanging => ({ key: `d${place.key}${title}`, art: place.src, title, sub: place.line, says: `Step into ${title}. ${place.line}`, door: place.kind === "pit" ? "tent" : "moon", press: (from) => through(place, from), warm: () => warmDoor(place) });
    const mine = new Set(dreamOf(data?.songs ?? []).map(dreamKey)), worlds = PLACES.filter((p) => p.kind === "dream" && mine.has(p.key)).map((p) => way(p));
    const ways = [way(placeOf("slam"), "Festival"), way(placeOf("maria-im-drunk"), "Dreams")];
    if (data && !data.albums.length) return [...ways, ...PLACES.filter((p) => p.key !== "slam" && p.key !== "maria-im-drunk").map((p) => way(p))]; // a bare wall shows every place there is
    return worlds.length ? worlds.flatMap((w, i) => (i % 3 === 0 ? [ways[(i / 3) % 2], w] : [w])) : ways;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `through` only holds the way to change pages
  }, [data]);

  const items = useMemo((): Hanging[] => {
    if (pick === "lately") return (home?.recent ?? []).map((t, i, all) => ofSong(t, i, all, "Lately", "/"));
    if (pick === "liked") return (data?.songs ?? []).filter((s) => s.liked).map((t, i, all) => ofSong(t, i, all, "Liked songs", "/liked"));
    if (typeof pick === "number" && list?.id === pick) return list.tracks.map((t, i, all) => ofSong(t, i, all, data?.playlists.find((p) => p.id === pick)?.name ?? "Playlist", `/playlist/${pick}`));
    return (data?.albums ?? []).map(ofAlbum);
  }, [data, home, pick, list]);

  const playlists = (data?.playlists ?? []).filter((p) => p.track_count > 0).slice(0, 6);
  const choose = (p: Pick) => { if (typeof p === "number") void api.playlist(p).then((l) => { setList({ id: p, tracks: l.tracks }); setPick(p); }).catch(failed); else setPick(p); };
  const choices: { id: Pick; label: string }[] = [
    { id: "all", label: "Everything" },
    ...(home?.recent.length ? [{ id: "lately" as const, label: "Lately" }] : []),
    ...(data?.liked_count ? [{ id: "liked" as const, label: "Liked" }] : []),
    ...playlists.map((p) => ({ id: p.id, label: p.name })),
  ];
  const hung = items.length ? items : doors; // nothing of your own yet: the doors are the wall
  return (
    <section className="listenWall" aria-label="Your wall">
      <Wall items={hung} doors={items.length ? doors : []} isOn={isOn} now={now} label={items.length ? "Your covers" : "Festi's own places"} />
      {choices.length > 1 && (
        <div className="chips wallPicks" role="group" aria-label="What hangs on the wall">
          {choices.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={pick === c.id} onClick={() => choose(c.id)}>{c.label}</button>)}
        </div>
      )}
    </section>
  );
}
