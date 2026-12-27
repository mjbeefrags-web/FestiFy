/* Songs that aren't in your library: played in full from the station, which keeps the next ones ready. */
import { api, type CatalogSong } from "../api/client";
import { upcoming, usePlayer, type Playable, type PlayerState } from "../player/store";

const base = (song: CatalogSong): Omit<Playable, "src" | "duration"> => ({
  id: null, key: `c:${song.key}`, title: song.title, artist: song.artist, album: song.album, albumId: null,
  art: song.artwork_small || song.artwork, liked: false, is8d: false,
});

/** The whole song. The station finds it, and sends it while it is still arriving. */
export function streamOf(song: CatalogSong): Playable {
  const about = new URLSearchParams({ title: song.title.slice(0, 200), artist: song.artist.slice(0, 200), key: song.key });
  if (song.duration) about.set("duration", String(song.duration));
  return { ...base(song), src: `/api/v1/stream?${about}`, duration: song.duration ?? null, song };
}

/** The 30 seconds a service gives away. */
export const previewOf = (song: CatalogSong): Playable => ({ ...base(song), src: song.preview, duration: 30, preview: true });

/** What pressing play gives you. `full` is false on a station that only browses. */
export const playableOf = (song: CatalogSong, full: boolean): Playable | null =>
  full ? streamOf(song) : song.preview ? previewOf(song) : null;

/** The songs among the next `n` that the station would have to fetch, soonest first. */
export const comingUp = (s: PlayerState, n: number): CatalogSong[] =>
  [...s.upNext, ...upcoming(s).map((u) => u.track)].slice(0, n).flatMap((t) => (t.song ? [t.song] : []));

/** A queue as it is remembered: your own songs by number, the others by what they are. */
export const keepable = (list: Playable[]): (number | CatalogSong)[] =>
  list.flatMap<number | CatalogSong>((t) => (t.song ? [t.song] : t.id && !t.preview ? [t.id] : []));

// ------------------------------------------------------------------ having the next ones ready

const AHEAD = 3;
let asked = "", timer = 0, pointed: CatalogSong | null = null;

function ask(wait: number): void {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const songs = [...(pointed ? [pointed] : []), ...comingUp(usePlayer.getState(), AHEAD)], names = songs.map((s) => s.key + s.title).join("|");
    if (names === asked) return;
    asked = names;
    if (songs.length) void api.ahead(songs).catch(() => { asked = ""; }); // only a head start: playing asks again
  }, wait);
}

/** Call when the queue may have changed. */
export const keepAhead = (): void => ask(800);

/** Somebody is pointing at a song they could play: finding it takes a few seconds, so begin now. */
export const pointAt = (song: CatalogSong): void => { pointed = song; ask(180); };
export const pointAway = (): void => { pointed = null; ask(180); };
