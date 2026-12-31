/**
 * A visitor's own library on the public web app. The server there keeps nothing about anybody, so the pages'
 * questions about songs, likes and playlists are answered here, from what this browser has kept. Pure.
 */
import type { Album, AlbumDetail, Discover, Downloads, Home, Library, LibrarySearch, Liked, Playlist, PlaylistDetail, Recommend, Track } from "../api/client";

export interface NewSong { title: string; artist: string; /** Whose record it is, when that isn't simply the artist. Empty: nobody's in particular. */ albumArtist?: string; album: string; duration: number | null; number: number; year: number | null; /** It came with a cover. */ art: boolean }
interface Song extends NewSong { id: number; albumId: number; liked: boolean; plays: number; /** When, or 0 for never. */ played: number; added: number }
interface List { id: number; name: string; description: string; songs: number[]; changed: string }
export interface State { next: number; songs: Song[]; albums: { id: number; key: string }[]; lists: List[] }
export const empty = (): State => ({ next: 1, songs: [], albums: [], lists: [] });

export class Missing extends Error { constructor(what: string) { super(`${what} doesn't exist anymore.`); } }

const plain = (s: string) => s.normalize("NFKC").toLowerCase().trim();
const newest = (a: Song, b: Song) => b.added - a.added || b.id - a.id;
const seconds = (list: readonly { duration: number | null }[]) => list.reduce((n, t) => n + (t.duration ?? 0), 0);

export class Shelf {
  /** `urls` says where a song and a cover can be fetched from; `keep` is called after every change. */
  constructor(readonly state: State, private readonly urls: { song(id: number): string; art(id: number): string }, private readonly keep: () => void) {}

  add(songs: readonly NewSong[]): Track[] {
    const s = this.state, taken = new Set(s.songs.map(same)), fresh: Song[] = [];
    for (const n of songs) {
      if (taken.has(same(n))) continue;
      taken.add(same(n));
      const key = `${plain(n.albumArtist ?? n.artist)}|${plain(n.album)}`;
      let album = s.albums.find((a) => a.key === key);
      if (!album) s.albums.push(album = { id: s.next++, key });
      const song: Song = { ...n, id: s.next++, albumId: album.id, liked: false, plays: 0, played: 0, added: Date.now() };
      s.songs.push(song); fresh.push(song);
    }
    if (fresh.length) this.keep();
    return fresh.map((x) => this.track(x));
  }

  /** The answer to one of the app's questions; undefined if it is one for the server, null if there is nothing to say. */
  answer(method: string, path: string, body: Record<string, unknown> = {}): unknown {
    const url = new URL(path, "http://here"), [head, id, more, last] = url.pathname.slice(1).split("/"), ask = url.searchParams, s = this.state, how = `${method} ${head}`;
    if (method === "GET" && id === undefined) switch (head) {
      case "home": return this.home();
      case "library": return { albums: this.albums(), playlists: this.lists(), songs: [...s.songs].sort((a, b) => a.title.localeCompare(b.title)).map(this.track), liked_count: s.songs.filter((x) => x.liked).length } satisfies Library;
      case "liked": { const tracks = s.songs.filter((x) => x.liked).sort(newest).map(this.track); return { tracks, duration: seconds(tracks) } satisfies Liked; }
      case "tracks": return (ask.get("ids") ?? "").split(",").flatMap((n) => { const x = s.songs.find((y) => y.id === Number(n)); return x ? [this.track(x)] : []; });
      case "search": return this.search(ask.get("q") ?? "");
      case "playlists": return this.lists();
      case "downloads": return { jobs: [], active: 0 } satisfies Downloads;
      case "recommend": return { has_taste: false, songs: [], because: [], mixes: [], daily: [], stations: [] } satisfies Recommend;
    }
    if (how === "GET recommend") {
      if (id === "discover") return { because: [], songs: [] } satisfies Discover;
      const seed = Number(ask.get("seed")), from = s.songs.find((x) => x.id === seed);
      const near = (x: Song) => (from && plain(x.artist) === plain(from.artist) ? 2 : 0) + (x.liked ? 1 : 0) + Math.random();
      return { tracks: s.songs.filter((x) => x.id !== seed).map((x) => [near(x), x] as const).sort((a, b) => b[0] - a[0]).slice(0, Number(ask.get("limit")) || 25).map(([, x]) => this.track(x)) };
    }
    if (how === "GET albums") return this.album(Number(id));
    if (head === "tracks" && id !== undefined) return this.touch(method, Number(id), more, body);
    if (head === "playlists") return this.list(method, id === undefined ? null : Number(id), more, last, body);
    return undefined;
  }

  /** What is known of a song, for asking the server for its words. */
  song(id: number): Track { return this.track(this.find(id)); }

  private find(id: number): Song { const x = this.state.songs.find((y) => y.id === id); if (!x) throw new Missing("That song"); return x; }

  private track = (x: Song): Track => ({
    id: x.id, title: x.title, artist: x.artist, album: x.album, album_id: x.albumId, duration: x.duration, liked: x.liked, is_8d: false, track_number: x.number,
    play_count: x.plays, source: "visitor", source_url: "", src: this.urls.song(x.id), art: this.cover(x.albumId), kind: "music", resume_at: 0,
  });
  private cover(album: number): string { const x = this.state.songs.find((y) => y.albumId === album && y.art); return x ? this.urls.art(x.id) : ""; }

  private albums(): Album[] {
    return this.state.albums.flatMap(({ id }) => {
      const songs = this.state.songs.filter((x) => x.albumId === id), first = songs[0];
      return first ? [{ id, title: first.album, artist: first.albumArtist ?? first.artist, year: first.year, art: this.cover(id), track_count: songs.length, duration: seconds(songs), kind: "music" }] : [];
    }).sort((a, b) => a.title.localeCompare(b.title));
  }
  private album(id: number): AlbumDetail {
    const all = this.albums(), it = all.find((a) => a.id === id); if (!it) throw new Missing("That album");
    const tracks = this.state.songs.filter((x) => x.albumId === id).sort((a, b) => (a.number || 999) - (b.number || 999) || a.id - b.id).map(this.track);
    return { ...it, tracks, more: all.filter((a) => a.id !== id && a.artist && plain(a.artist) === plain(it.artist)) };
  }

  private home(): Home {
    const songs = this.state.songs, first = (list: Song[], n: number) => list.slice(0, n).map(this.track);
    return {
      track_count: songs.length, liked_count: songs.filter((x) => x.liked).length, recent: first(songs.filter((x) => x.played).sort((a, b) => b.played - a.played), 8),
      fresh: first([...songs].sort(newest), 6), on_repeat: first(songs.filter((x) => x.plays).sort((a, b) => b.plays - a.plays), 6), albums: this.albums().slice(0, 18), playlists: this.lists().slice(0, 8), starter: null,
    };
  }

  private search(q: string): LibrarySearch {
    const words = plain(q).split(/\s+/).filter(Boolean), has = (...f: string[]) => { const all = plain(f.join(" ")); return words.every((w) => all.includes(w)); };
    return { songs: this.state.songs.filter((x) => has(x.title, x.artist, x.album)).slice(0, 50).map(this.track), albums: this.albums().filter((a) => has(a.title, a.artist)), playlists: this.lists().filter((p) => has(p.name)) };
  }

  private touch(method: string, id: number, what: string | undefined, body: Record<string, unknown>): Track | null {
    const x = this.find(id);
    if (what === "like") x.liked = body.liked === true;
    else if (what === "played") { x.plays++; x.played = Date.now(); }
    else if (method === "DELETE") { this.state.songs.splice(this.state.songs.indexOf(x), 1); for (const l of this.state.lists) l.songs = l.songs.filter((n) => n !== id); this.keep(); return null; }
    this.keep(); return this.track(x);
  }

  private open(l: List): PlaylistDetail {
    const songs = l.songs.flatMap((id) => this.state.songs.find((x) => x.id === id) ?? []), tracks = songs.map(this.track);
    return { id: l.id, name: l.name, description: l.description, track_count: tracks.length, duration: seconds(tracks), covers: [...new Set(tracks.map((t) => t.art).filter(Boolean))].slice(0, 4), updated_at: l.changed, tracks };
  }
  private lists(): Playlist[] { return [...this.state.lists].sort((a, b) => b.changed.localeCompare(a.changed) || b.id - a.id).map((l) => { const { tracks: _, ...p } = this.open(l); return p; }); }

  private list(method: string, id: number | null, what: string | undefined, song: string | undefined, body: Record<string, unknown>): PlaylistDetail | null {
    const s = this.state, ids = (body.track_ids as number[] | undefined) ?? [], now = new Date().toISOString();
    if (id === null) {
      const l: List = { id: s.next++, name: String(body.name ?? "Playlist"), description: String(body.description ?? ""), songs: [...new Set(ids)], changed: now };
      s.lists.push(l); this.keep(); return this.open(l);
    }
    const l = s.lists.find((x) => x.id === id); if (!l) throw new Missing("That playlist");
    if (method === "GET") return this.open(l);
    if (what === "tracks" && method === "POST") l.songs = [...new Set([...l.songs, ...ids])];
    else if (what === "tracks") l.songs = l.songs.filter((n) => n !== Number(song));
    else if (what === "order") l.songs = [...ids.filter((n) => l.songs.includes(n)), ...l.songs.filter((n) => !ids.includes(n))];
    else if (method === "PATCH") { if (body.name) l.name = String(body.name); if (body.description !== undefined) l.description = String(body.description); }
    else if (method === "DELETE") { s.lists.splice(s.lists.indexOf(l), 1); this.keep(); return null; }
    l.changed = now; this.keep(); return this.open(l);
  }
}

const same = (x: NewSong): string => [x.title, x.artist, x.album].map(plain).join("|");
