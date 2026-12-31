/**
 * The web app with no server behind it: a plain website. What the server would look up (chillstation/services/catalog.py
 * and lyrics.py), the visitor's browser asks for itself, from the two services that let any page do so: Apple and LRCLIB.
 */
import type { ArtistPage, CatalogAlbumDetail, CatalogSearch, Lyrics, SystemInfo } from "../api/client";

type Song = CatalogSearch["songs"][number];
type Album = CatalogSearch["albums"][number];
interface Item { wrapperType?: string; kind?: string; collectionType?: string; artistId?: number; artistName?: string; trackId?: number; trackName?: string; trackNumber?: number; trackCount?: number; trackTimeMillis?: number; trackExplicitness?: string; collectionId?: number; collectionName?: string; collectionArtistName?: string; artworkUrl100?: string; releaseDate?: string; previewUrl?: string }

/** Nothing by that name, as against no answer at all. */
class Missing extends Error { status = 404; }

const APP = "need the Festi app. Search for the name instead.";
/** Words that mark a re-recording or an edit rather than the song itself. */
const VARIANTS = ["remix", "acoustic", "instrumental", "karaoke", "cover", "live", "version", "sped up", "slowed", "8d", "tribute", "lullaby", "piano", "edit", "mix"];

const remembered = new Map<string, Promise<unknown>>();
export const forget = (): void => remembered.clear();
/** The same question twice is one request: Apple stops answering a browser that asks too often. */
function once<T>(key: string, find: () => Promise<T>): Promise<T> {
  let p = remembered.get(key) as Promise<T> | undefined;
  if (!p) { remembered.set(key, p = find()); p.catch(() => remembered.delete(key)); if (remembered.size > 200) remembered.delete(remembered.keys().next().value!); }
  return p;
}

const plain = (s: string) => s.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, " ").replace(/\b(feat|ft)\.?\b.*/, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const nameKey = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const year = (d?: string) => Number(/^\d{4}/.exec(d ?? "")?.[0]) || null;
const art = (u: string | undefined, size: number) => (u ?? "").replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`);

const toSong = (i: Item): Song => ({
  key: `itunes:${i.trackId}`, source: "apple", title: i.trackName ?? "", artist: i.artistName ?? "", album: i.collectionName ?? "", album_artist: i.collectionArtistName || i.artistName || "",
  album_id: i.collectionId ? `itunes:${i.collectionId}` : "", artwork: art(i.artworkUrl100, 600), artwork_small: art(i.artworkUrl100, 120), duration: (i.trackTimeMillis ?? 0) / 1000 || null,
  track_number: i.trackNumber ?? 0, year: year(i.releaseDate), preview: i.previewUrl ?? "", explicit: i.trackExplicitness === "explicit", popularity: 0, owned: false,
});
const toAlbum = (i: Item): Album => ({
  key: `itunes:${i.collectionId}`, source: "apple", title: i.collectionName ?? "", artist: i.artistName ?? "", artwork: art(i.artworkUrl100, 600), artwork_small: art(i.artworkUrl100, 300), track_count: i.trackCount ?? 0, year: year(i.releaseDate),
});

/** Leave out media=music: it makes Apple send an iPhone to its Music app instead of answering. */
function apple(what: "search" | "lookup", about: Record<string, string | number>): Promise<Item[]> {
  const url = `https://itunes.apple.com/${what}?${new URLSearchParams(Object.entries(about).map(([k, v]) => [k, String(v)]))}`;
  return once(url, async () => {
    const res = await fetch(url).catch(() => null);
    if (!res?.ok) throw new Error("The music catalog didn't answer. Wait a minute and try again.");
    return ((await res.json()) as { results?: Item[] }).results ?? [];
  });
}
const songsIn = (items: Item[]) => items.filter((i) => i.kind === "song").map(toSong);

async function search(term: string): Promise<CatalogSearch> {
  const [songs, albums] = await Promise.all([apple("search", { term, entity: "song", limit: 40 }), apple("search", { term, entity: "album", limit: 10 }).catch(() => [])]);
  const seen = new Set<string>(), wanted = plain(term), low = term.toLowerCase();
  const score = (s: Song, at: number) => {
    const title = plain(s.title), by = plain(s.artist);
    return -at - (VARIANTS.some((w) => !low.includes(w) && new RegExp(`\\b${w}\\b`).test(s.title.toLowerCase())) ? 12 : 0) + (title && (wanted.includes(title) || title.includes(wanted)) ? 4 : 0) + (by && wanted.includes(by) ? 6 : 0);
  };
  const once = songsIn(songs).filter((s) => { const k = `${nameKey(s.title)}|${plain(s.artist.split(/[,&]/)[0])}`; return !seen.has(k) && Boolean(seen.add(k)); });
  return { songs: once.map((s, i) => ({ s, n: score(s, i) })).sort((a, b) => b.n - a.n).slice(0, 30).map((x) => x.s), albums: albums.filter((i) => i.collectionType === "Album").map(toAlbum) } as CatalogSearch;
}

async function album(key: string): Promise<CatalogAlbumDetail> {
  const id = /^itunes:(\d+)$/.exec(key)?.[1], [head, ...rest] = id ? await apple("lookup", { id, entity: "song", limit: 200 }) : [];
  if (!head?.collectionId) throw new Missing("That album isn't in the catalog.");
  const tracks = songsIn(rest);
  return { ...toAlbum(head), tracks, duration: tracks.reduce((n, t) => n + (t.duration ?? 0), 0) } as CatalogAlbumDetail;
}

async function link(typed: string): Promise<CatalogSearch> {
  const url = new URL(typed), host = url.hostname.toLowerCase(), on = (site: string) => host === site || host.endsWith(`.${site}`);
  if (on("youtube.com") || on("youtu.be")) return { songs: [], albums: [], link: { type: "youtube", url: typed, name: "", artist: "", artwork: "", album_key: "" } } as CatalogSearch;
  if (on("spotify.com")) throw new Error(`Spotify links ${APP}`);
  if (on("deezer.com")) throw new Error(`Deezer links ${APP}`);
  if (!on("music.apple.com") && !on("itunes.apple.com")) throw new Error("That link isn't from Apple Music. Search for the name instead.");
  const last = /(\d+)\/?$/.exec(url.pathname)?.[1], one = url.searchParams.get("i") ?? (url.pathname.includes("/song/") ? last : null);
  if (one) {
    const songs = songsIn(await apple("lookup", { id: one })); if (!songs.length) throw new Missing("That song isn't in the catalog.");
    return { songs, albums: [], link: { type: "track", url: "", name: "", artist: "", artwork: "", album_key: "" } } as CatalogSearch;
  }
  if (!url.pathname.includes("/album/") || !last) throw new Error("Paste an Apple Music song or album link.");
  const a = await album(`itunes:${last}`);
  return { songs: a.tracks, albums: [], link: { type: "album", url: "", name: a.title, artist: a.artist, artwork: a.artwork, album_key: a.key } } as CatalogSearch;
}

async function artist(name: string): Promise<ArtistPage> {
  for (const attempt of new Set([name, name.split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bwith\b|\bx\b|;|\/)\s*/i)[0].trim()])) {
    const who = attempt && (await apple("search", { term: attempt, entity: "musicArtist", limit: 10 })).find((a) => nameKey(a.artistName ?? "") === nameKey(attempt));
    if (!who) continue;
    const [top, records] = await Promise.all([apple("lookup", { id: who.artistId!, entity: "song", limit: 25 }).catch(() => []), apple("lookup", { id: who.artistId!, entity: "album", limit: 60 }).catch(() => [])]);
    const seen = new Set<string>(), songs = songsIn(top).filter((s) => { const k = plain(s.title) || s.title; return !seen.has(k) && Boolean(seen.add(k)); }).slice(0, 10);
    const albums = records.filter((i) => i.collectionType === "Album" && !/ - (single|ep)$/i.test(i.collectionName ?? "")).map(toAlbum).sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    return { name: who.artistName, picture: albums[0]?.artwork ?? songs[0]?.artwork ?? "", fans: 0, sources: songs.length ? ["apple"] : [], songs: songs.map((s, i) => ({ ...s, ranks: { apple: i + 1 }, track: null })), albums, library: [] } as unknown as ArtistPage;
  }
  throw new Missing("That artist isn't in the catalog.");
}

interface Words { duration?: number; syncedLyrics?: string | null; plainLyrics?: string | null; instrumental?: boolean }
const lyrics = (title: string, by: string, record: string, seconds: number) => once(`words ${title}|${by}|${seconds}`, async (): Promise<Lyrics> => {
  const ask = async <T,>(what: string, about: Record<string, string>): Promise<T | null> => {
    const res = await fetch(`https://lrclib.net/api/${what}?${new URLSearchParams(about)}`).catch(() => { throw new Error("The lyrics service didn't respond."); });
    return res.ok ? ((await res.json()) as T) : null;
  };
  let found = await ask<Words>("get", { track_name: title, artist_name: by, ...(record && record !== "Your songs" && { album_name: record }), ...(seconds && { duration: String(seconds) }) }) ?? {};
  if (!found.syncedLyrics && !found.instrumental) {
    const hits = await ask<Words[]>("search", { track_name: title.replace(/\s*[[(](?:feat|ft|with)\b[^\])]*[\])]/gi, ""), artist_name: by }) ?? [];
    // The version timed to a recording of about this length, or any version's words without their times.
    const off = (h: Words) => (seconds ? Math.abs((h.duration ?? 0) - seconds) : 0), near = [...hits].sort((a, b) => off(a) - off(b)), timed = near.find((h) => h.syncedLyrics && off(h) <= 6);
    found = timed ?? (near[0] ? { ...near[0], syncedLyrics: null } : found);
  }
  return { synced: found.syncedLyrics ?? "", plain: found.plainLyrics ?? "", instrumental: Boolean(found.instrumental) };
});

const system = { version: __FESTI_VERSION__, mode: "server", access: "guest", auth: "none", password_login: false, lan_urls: [], listening_on_lan: false, media_dir: null, ffmpeg: false, starter: false, feedback: false, downloads: false, github_repo: "mjbeefrags-web/FestiFy" } satisfies SystemInfo;

/** The server's part of the app's questions. */
export async function askAlone(path: string): Promise<unknown> {
  const { pathname, searchParams } = new URL(path, "http://festi"), about = (k: string) => (searchParams.get(k) ?? "").trim();
  if (pathname === "/system") return system;
  if (pathname === "/catalog/search") return /^https?:\/\//.test(about("q")) ? link(about("q")) : search(about("q"));
  if (pathname === "/catalog/artist") return artist(about("name"));
  if (pathname.startsWith("/catalog/albums/")) return album(decodeURIComponent(pathname.slice(16)));
  if (pathname === "/lyrics") return lyrics(about("title"), about("artist"), about("album"), Number(about("duration")) || 0);
  throw new Missing("That needs the Festi app.");
}
