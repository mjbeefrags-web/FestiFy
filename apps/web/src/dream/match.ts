/** Which songs belong to the dream. Files are called all sorts of things. */
import { RODEO } from "./rodeo";

interface Named { title: string; artist: string; album?: string | null }

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ’'`´]/g, "").replace(/\$/g, "s").replace(/[([{][^)\]}]*[)\]}]/g, " ").replace(/\b(feat|ft|featuring)\b.*$/, " ").replace(/[^a-z0-9]+/g, " ").trim();
const KEYS = new Map(RODEO.flatMap((d) => [d.title, ...(d.also ?? [])].map((name) => [plain(name), d.key] as const)));

/** The world this song has, or null: it isn't on the album. */
export function dreamKey(song: Named | null | undefined): string | null {
  if (!song || !/travi[s$] ?scott/i.test(song.artist + " " + song.title) || /days before/i.test(song.album ?? "")) return null;
  const parts = song.title.split(/\s[-–—|]\s/);
  for (const p of [song.title, ...parts]) { const k = KEYS.get(plain(p)); if (k) return k; }
  return null;
}

/** The album, out of everything somebody has: one copy of each song, in the album's own order. */
export function dreamOf<T extends Named>(songs: readonly T[]): T[] {
  const have = new Map<string, T>(), whole = (s: T) => (/^rodeo\b/i.test(s.album ?? "") && !/8d/i.test(s.album ?? "") ? 1 : 0);
  for (const s of songs) { const k = dreamKey(s), was = k && have.get(k); if (k && (!was || whole(s) > whole(was))) have.set(k, s); }
  return RODEO.flatMap((d) => have.get(d.key) ?? []);
}
/** The album from what you own, with the gaps filled from somewhere else. */
export function together<A extends Named, B extends Named>(mine: readonly A[], others: readonly B[]): (A | B)[] {
  const a = new Map(dreamOf(mine).map((s) => [dreamKey(s), s])), b = new Map(dreamOf(others).map((s) => [dreamKey(s), s]));
  return RODEO.flatMap<A | B>((d) => a.get(d.key) ?? b.get(d.key) ?? []);
}
export const trackOf = (key: string | null) => RODEO.find((d) => d.key === key) ?? null;
