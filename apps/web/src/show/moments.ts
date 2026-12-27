/**
 * The few big moments of a song, and where they go. One trip, in the middle. One thing at a time, and nothing in the
 * quiet parts. What a song gets depends on what kind of song it is, and that is heard, not written down. Pure.
 */
import type { Spirit } from "../festival/gags";
import type { ShowPart } from "./album";
import { rng } from "./plan";

/** The first one, the one the pit is for, the one everybody sings, the one that ends it. */
export type Role = "opener" | "pit" | "slow" | "closer";
export const ROLE_NAME: Record<Role, string> = { opener: "Opener", pit: "Pit song", slow: "Slow one", closer: "Closer" };
/** Beats inside the visuals before you are put back down (festival/passage.ts). */
export const INSIDE = 16;
/** Never two of these at once. */
export const BIG: ReadonlySet<string> = new Set(["blackhole", "callpit", "takeover", "again", "yours", "popup", "island", "plunge"]);
/** What one of the big ones is allowed to interrupt. */
export const SMALL: ReadonlySet<string> = new Set(["invade", "slab", "fists", "edge", "dive", "plunge", "flop", "slip", "chase", "two", "leak"]);

type Drop = { t: number; strength: number };
/** Which of the two moods it gets: the one with the fists in it, or the one you go quiet for. `heat`: whose song it is, 0 a love song to 1 a riot. */
export function spiritOf(o: { energy: number; role: Role; heat: number }): Spirit {
  return o.energy < 7 || o.role === "slow" || (o.role === "closer" && o.energy < 7.5) || (o.heat <= 0.5 && o.energy < 8) ? "beauty" : "rage";
}
/** What kind of song it is, from how hard it is and where it hits. */
export function roleOf(o: { drops: readonly Drop[]; duration: number; energy: number; part?: ShowPart }): Role {
  if (o.part === "open") return "opener"; if (o.part === "close") return "closer";
  if (o.energy < 6.6) return "slow";
  const [a, b] = o.drops, z = o.drops.at(-1), at = (d: Drop) => d.t / o.duration;
  if (a && b && at(a) <= 0.12 && at(b) >= 0.45 && o.energy >= 7) return "opener"; // one hit straight away, then half a song of waiting for the next
  if (z && o.drops.length > 1 && at(z) >= 0.75 && at(z) < 0.97 && z.strength >= 0.9 && o.energy < 8.8) return "closer";
  return "pit";
}

/** The stretch something bigger than the trip already has, and how long the trip needs before it. */
export interface Taken { from: number; to: number; room: number }
/** Where the one trip lets go: the drop nearest the middle, or the first beat of the part nearest the middle, or the bar nearest the middle. */
export function middleOf(sections: readonly { start: number }[], drops: readonly { t: number }[], duration: number, downbeats: readonly number[], taken: Taken | null = null): { t: number; drop: boolean } | null {
  const near = (l: readonly number[], lo: number, hi: number) => l.filter((t) => t >= lo * duration && t <= hi * duration && (!taken || t + taken.room <= taken.from || t >= taken.to)).sort((a, b) => Math.abs(a - duration / 2) - Math.abs(b - duration / 2))[0];
  const d = near(drops.map((x) => x.t), 0.4, 2 / 3); if (d !== undefined) return { t: d, drop: true };
  const t = near(sections.map((x) => x.start), 0.36, 0.66) ?? near(downbeats, 0.36, 0.66) ?? near(downbeats, 0.15, 0.66);
  return t === undefined ? null : { t, drop: drops.some((x) => Math.abs(x.t - t) < 0.05) };
}

export interface Moment { kind: string; t: number; dur: number; level: number; why: string }
export interface PackSong {
  role: Role; energy: number; bpm: number; barLen: number; duration: number; seed: number;
  sections: readonly { start: number; end: number; label: string; bars: number; intensity: number }[]; drops: readonly Drop[];
  /** When the hole opens, and when it lets go. */ trip: { from: number; t: number } | null; /** The end of the fight, if there is one. */ taken: Taken | null; /** When the performer is up in the air. */ lifts: readonly { t: number; dur: number }[];
  barAt(t: number): number; timeOf(bar: number): number;
}

/** Where the show does something ridiculous all by itself: once, twice in a long song. In the parts with room for it, away from the big moments, and never while a slow one means it. */
export function jokes(sections: PackSong["sections"], pack: readonly Moment[], trip: { from: number; to: number } | null, spirit: Spirit, seed: number, g: { barAt(t: number): number; timeOf(bar: number): number }): number[] {
  const r = rng(seed), end = sections.at(-1)?.end ?? 0, room = 13, out: number[] = [];
  const free = (t: number) => t > 18 && t + room < end - 4 && pack.every((m) => m.kind === "threepits" || t + room <= m.t || t >= m.t + m.dur) && (!trip || t + room <= trip.from || t >= trip.to + 4);
  const spots = sections.filter((s) => s.label !== "build" && s.label !== "intro" && s.label !== "outro").flatMap((s) => Array.from({ length: Math.ceil(s.bars / 2) }, (_, i) => g.timeOf(g.barAt(s.start) + i * 2 + 1)).filter((t) => t < s.end - 6)).filter(free);
  for (let n = end > 230 && spirit === "rage" ? 2 : 1; n > 0 && spots.length; n--) { const can = spots.filter((t) => out.every((x) => Math.abs(x - t) > end * 0.3)); if (!can.length) break; out.push(can[Math.floor(r() * can.length)]); }
  return out.sort((a, b) => a - b);
}

/** The big things a rage show is remembered for, each where the song has room for it. */
export function ragePack(o: PackSong): Moment[] {
  const out: Moment[] = [], beat = 60 / o.bpm, busy: [number, number][] = [], landing = o.trip ? o.trip.t + INSIDE * beat : 0, first = o.drops[0]?.t ?? 0;
  const free = (a: number, b: number) => busy.every(([x, y]) => b <= x + 0.02 || a >= y - 0.02), hold = (a: number, b: number) => { busy.push([a, b]); };
  const put = (kind: string, t: number, end: number, why: string, level = 1) => { out.push({ kind, t, dur: end - t, level, why }); hold(t, end); };
  if (o.trip) hold(o.trip.from, landing); if (o.taken) hold(o.taken.from, o.taken.to);
  const before = (t: number) => o.sections.find((s) => s.label === "build" && Math.abs(s.end - t) < o.barLen * 0.6), of = (t: number) => o.sections.find((s) => t >= s.start - 0.05 && t < s.end - 0.05);

  if (o.role === "opener" && first > 3 && first < 40 && free(0, first)) put("popup", 0, first, "Nobody on the stage. Dark. Then the first drop, and they come up out of the floor.");
  else if (o.role !== "opener" && first > 19 && rng(o.seed * 13 + 5)() < 0.25 && free(0, Math.min(36, first - 9.5))) put("island", 0, Math.min(36, first - 9.5), "It starts out on the island, in the middle of everybody, before anybody has seen the stage.");

  // --- the hardest one that isn't the trip: the crowd gets the bar before it, and it can be had again
  const others = o.drops.filter((d) => (!o.trip || Math.abs(d.t - o.trip.t) > 1) && free(d.t - o.barLen, d.t + o.barLen * 4)), late = others.filter((d) => !o.trip || d.t > landing), hard = (late.length ? late : others.slice(1)).reduce<Drop | null>((a, d) => (!a || d.strength >= a.strength ? d : a), null);
  if (hard) {
    const from = o.timeOf(o.barAt(hard.t) - 1), bars = Math.min(8, Math.max(3, (of(hard.t)?.bars ?? 8) - 2)), ask = o.timeOf(o.barAt(hard.t) + (o.barLen > 2.6 ? Math.min(4, bars) : bars)), until = Math.min(ask + 8, o.duration - 2);
    if (o.role !== "slow" && hard.t - from > 1 && free(from, hard.t)) put("takeover", from, hard.t, "One bar where the song belongs to the crowd: it drops away, the words fill the sky, every hand is up. Then it comes back.");
    if (until - ask > 3 && free(ask, until)) put("again", ask, until, "The hardest one tonight. If you want it again, say so.");
  }

  // --- calling the pit: a build long enough to make room in, the one before the trip if it has one
  if (o.role !== "slow") {
    const mid = o.trip && before(o.trip.t);
    if (o.trip && mid && o.trip.from - mid.start > 2.5) { out.push({ kind: "callpit", t: mid.start, dur: landing - mid.start, level: 1, why: "A hand points into the crowd and it opens where it points, with you on the edge. It stays open until you are back. Then everybody runs in." }); hold(mid.start, landing); }
    else for (const d of [...o.drops].sort((a, b) => b.strength - a.strength)) { const run = before(d.t), end = out.some((m) => m.kind === "takeover" && Math.abs(m.t + m.dur - d.t) < 0.1) ? d.t - o.barLen : d.t; if (d === hard || !run || end - run.start < 4 || !free(run.start, end)) continue; put("callpit", run.start, end, "A hand points into the crowd and it opens where it points, with you on the edge. On the drop everybody runs in."); break; }
  }

  // --- you, up there, once
  if (o.role !== "slow") {
    const bars = 2 * Math.ceil(9 / o.barLen / 2);
    const loud = o.sections.filter((s) => ["drop", "chorus", "verse"].includes(s.label) && s.intensity > 0.4), after = loud.filter((s) => s.end > landing), order = [...after, ...loud.filter((s) => !after.includes(s))];
    find: for (const s of order) for (let b = 2; b + bars <= s.bars + 1; b++) {
      const t = o.timeOf(o.barAt(s.start) + b), end = o.timeOf(o.barAt(s.start) + b + bars); if (end - t < 8 || end > o.duration - 6 || t < first || !free(t - o.barLen, end + 1) || o.lifts.some((l) => t < l.t + l.dur + 1 && end > l.t - 1)) continue;
      put("yours", t, end, "A hand comes down over the barrier, and it is for you. The whole field from up here. Then you jump."); break find;
    }
  }

  if (o.role === "pit" && o.energy >= 8.4 && o.trip) { const last = [...o.sections].reverse().find((s) => s.label === "drop" || s.label === "chorus"); if (last && last.end > landing + 4) out.push({ kind: "threepits", t: landing, dur: last.end - landing, level: 1, why: "One pit isn't enough for this one. Three." }); }
  return out;
}
