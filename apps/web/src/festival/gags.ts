/**
 * The jokes. What is in the chaos bag, how long each one lasts, and where everybody in it is at any moment.
 * Seconds, not beats: a fall takes as long as a fall takes. Pure; mischief.ts and festival.ts act it out.
 */
import { rng } from "../show/plan";
import { deckAt, type Guest } from "./body";
import { flight, WAYS } from "./jumps";

export const CHAOS = ["heads", "duck", "moon", "flip", "ufo", "sneeze", "balls", "slip", "chase", "left", "blizzard", "effects", "brawl", "leak", "two", "whale", "lanterns", "waltz"] as const;
export type ChaosId = (typeof CHAOS)[number];
export const isChaos = (k: string): k is ChaosId => (CHAOS as readonly string[]).includes(k);
/** What it says on the screen when it starts, and how long it goes on. */
export const GAG: Record<ChaosId, { say: string; seconds: number }> = {
  heads: { say: "Big head mode", seconds: 12 },
  duck: { say: "Duck", seconds: 14 },
  moon: { say: "Gravity has left", seconds: 14 },
  flip: { say: "This way up", seconds: 9 },
  ufo: { say: "They came for the bass", seconds: 11 },
  sneeze: { say: "Bless you", seconds: 9 },
  balls: { say: "Hit them", seconds: 15 },
  slip: { say: "Wet floor", seconds: 4.6 },
  chase: { say: "Security!", seconds: 14.5 },
  left: { say: "Lift leaving without passengers", seconds: 10 },
  blizzard: { say: "Who ordered this much paper", seconds: 8 },
  effects: { say: "Side effects may include", seconds: 14 },
  brawl: { say: "Everybody hates everybody", seconds: 12.4 },
  leak: { say: "He couldn't wait", seconds: 16.4 },
  two: { say: "Wrong one", seconds: 11.4 },
  whale: { say: "Oh", seconds: 17 },
  lanterns: { say: "Make a wish", seconds: 17 },
  waltz: { say: "Security has feelings", seconds: 14.5 },
};
/** What a song is for. A hard one gets everything that hurts; a beautiful one gets the things you go quiet for, and a duck. */
export type Spirit = "rage" | "beauty";
const TENDER: readonly ChaosId[] = ["whale", "lanterns", "waltz"], BOTH: readonly ChaosId[] = ["moon", "duck", "balls", "ufo"];
const BAGS: Record<Spirit, readonly ChaosId[]> = { rage: CHAOS.filter((x) => !TENDER.includes(x)), beauty: [...TENDER, ...BOTH] };
export const bagFor = (s: Spirit): readonly ChaosId[] => BAGS[s];

/** Draws them all before any comes back, and never the same one twice running. */
export class Bag {
  private left: ChaosId[] = []; private from: readonly ChaosId[] = CHAOS; private last: ChaosId | null = null; private r: () => number;
  constructor(seed: number) { this.r = rng(seed * 31 + 17); }
  /** `no`: what there is no room for just now. Those stay in the bag. */
  draw(no: ReadonlySet<ChaosId> = new Set(), bag: readonly ChaosId[] = CHAOS): ChaosId {
    if (bag !== this.from) { this.from = bag; this.left = [...bag]; }
    const fits = (l: ChaosId[]) => l.filter((x) => !no.has(x) && x !== this.last); let can = fits(this.left); if (!can.length) { this.left = [...bag]; can = fits(this.left); }
    const got = can[Math.floor(this.r() * can.length)] ?? "duck"; this.left = this.left.filter((x) => x !== got); this.last = got; return got;
  }
}

const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };

/** 0..1 how swollen: up in half a second and a little too far, and let down at the end like a balloon. */
export function swell(t: number, dur: number): number { if (t <= 0 || t >= dur) return 0; return (1 - Math.exp(-7 * t) * Math.cos(11 * t)) * smooth((dur - t) / 0.7); }
/** The picture's roll, radians: over, a while like that, and on round to where it was. */
export const turnedOver = (t: number, dur: number): number => Math.PI * (smooth(t / 1.5) + smooth((t - dur + 1.5) / 1.5));
/** 0..1 how far over somebody is, so long after they were pushed. */
export const toppled = (t: number): number => (t <= 0 ? 0 : smooth(t / 0.4) * (1 - smooth((t - 1.5) / 1.4)));

/** Both feet out from under him, flat on his back, a look at the sky, and up. */
export function slip(t: number): { tip: number; /** Metres off the floor. */ y: number; clip: string } {
  const down = clamp((t - 0.25) / 0.45), up = smooth((t - 2.9) / 0.9), tip = t < 2.9 ? down * down : 1 - up;
  return { tip, y: Math.max(0, 0.9 * 4 * down * (1 - down)) + 0.2 * tip, clip: t < 0.75 ? "a.fling" : t < 2.9 ? "still" : "a.stand" };
}

export interface Runner { x: number; y: number; z: number; face: number; tip: number; clip: string; u: number; size: number; /** What is in their hand, if the move doesn't say. */ hold?: number }
const W = 0.72, BEHIND = 1.1, IN = 1, ROUND = IN + (Math.PI * 2) / W, STAND = 1.9;
/** Round and round the stage, in a figure of eight. */
function lap(t: number): { x: number; z: number; face: number } {
  const at = (q: number) => { if (q < IN) return { x: -14 + 6 * q, z: 2.2 }; const a = -Math.PI / 2 + W * (q - IN); return { x: 8 * Math.sin(a), z: 2.2 + 2.6 * Math.sin(2 * a) }; }, p = at(t), n = at(t + 0.05); return { ...p, face: Math.atan2(n.x - p.x, n.z - p.z) };
}
export const chaseFor = GAG.chase.seconds;
/** A fan on the stage and somebody whose job it is to stop that. The guard goes down on the last corner; the fan takes a bow and jumps. */
export function chase(t: number): { fan: Runner | null; guard: Runner | null } {
  const who = (o: Partial<Runner>): Runner => ({ x: 0, y: deckAt(0), z: 0, face: 0, tip: 0, clip: "run", u: 0, size: 1, ...o }), lip = { x: -6.5, y: deckAt(6.3), z: 6.3 }, end = lap(ROUND), go = 0.75, leap = ROUND + go + STAND; let fan: Runner | null = null, guard: Runner | null = null;
  if (t < 0 || t > chaseFor) return { fan, guard };
  if (t < ROUND) fan = who(lap(t));
  else if (t < ROUND + go) { const u = (t - ROUND) / go; fan = who({ x: end.x + (lip.x - end.x) * u, z: end.z + (lip.z - end.z) * u, face: Math.atan2(lip.x - end.x, lip.z - end.z) }); }
  else if (t < leap) fan = who({ ...lip, clip: "c.cheer" });
  else if (t < leap + WAYS.belly.air) fan = flight("belly", lip, [-0.1, 0.995], (t - leap) / WAYS.belly.air, 1.02);
  else { const land = flight("belly", lip, [-0.1, 0.995], 1, 1.02), u = clamp((t - leap - WAYS.belly.air) / 1.6); fan = who({ ...land, y: 1.95, z: land.z + u * 3, tip: -1, clip: "c.belly", size: smooth((1 - u) * 4) }); if (u >= 1) fan = null; }
  const q = t - BEHIND, trip = ROUND - 1.3; if (q >= 0 && q < trip) guard = who(lap(q)); else if (q >= trip) { const s = slip(q - trip), at = lap(trip); guard = who({ ...at, y: deckAt(at.z) + s.y, tip: s.tip, clip: s.clip === "a.fling" ? "run" : "still", face: at.face }); }
  return { fan, guard };
}

/** Over the back of the field, one of them goes up in the light, and is not what they were looking for. */
export function saucer(t: number): { x: number; y: number; z: number; /** 0..1 how bright the light under it is. */ beam: number; taken: Runner | null } {
  const spot = { x: 9, y: 15.5, z: 25 }, come = 1 - (1 - clamp(t / 2.2)) ** 3, go = clamp((t - 9) / 1.8) ** 3, x = 55 + (spot.x - 55) * come - 90 * go, y = 44 + (spot.y - 44) * come + 40 * go, z = -28 + (spot.z + 28) * come + 30 * go;
  const beam = smooth((t - 2.3) / 0.4) * (1 - smooth((t - 6.9) / 0.2)), up = smooth((t - 3) / 2.6), fall = t < 6.9 ? 0 : (t - 6.9) ** 2 * 4.9, high = 0.2 + 11 * up + Math.sin(t * 3) * 0.25 * up - fall;
  return { x, y: y + Math.sin(t * 2.3) * 0.35, z, beam, taken: t < 3 || t >= 9.6 ? null : { x: spot.x, y: Math.max(1.95, t < 3.4 ? 0.2 + high : high), z: spot.z, face: t * 1.9, tip: high < 1.95 && t > 7 ? 1 : 0, clip: high < 1.95 && t > 7 ? "c.surf" : "c.mosh", u: 0, size: smooth((9.6 - t) * 3) } };
}

/** It comes over the back of the field on everybody's hands, and then it goes down. */
export function duckAt(t: number): { x: number; y: number; z: number; face: number; size: number } {
  const T = GAG.duck.seconds, u = clamp(t / T); return { x: 11 + Math.sin(t * 0.6) * 1.8, y: 2.1 + Math.abs(Math.sin(t * Math.PI)) * 0.25, z: 68 - 50 * u, face: Math.PI + Math.sin(t * 0.9) * 0.35, size: Math.min(1, smooth(t / 0.8), smooth((T - t) / 1.1)) };
}

const RUN = 1, LIE = 2.3, RAISE = 0.9, AWAY = 2.6;
export const flopFor = RUN + WAYS.belly.air + LIE + RAISE + AWAY;
/** A stage dive, and everybody has the same idea: not me. He lies there. Then they feel bad and pick him up. */
export function flop(t: number, seed: number): Guest | null {
  const side = seed % 2 ? 1 : -1, lip = { x: side * 6.5, y: deckAt(6.3), z: 6.3 }, air = WAYS.belly.air, dir: [number, number] = [side * 0.1, 0.995], face = Math.atan2(...dir);
  if (t < 0 || t >= flopFor) return null; if (t < RUN) return { ...lip, z: lip.z - 6.4 * (1 - t / RUN), face, tip: 0, clip: "run", u: 0, size: 1 };
  t -= RUN; const land = flight("belly", lip, dir, 1, 1.02); if (t < air) { const g = flight("belly", lip, dir, t / air, 1.02); return { ...g, y: g.y - (land.y - 0.05) * (t / air) ** 3 }; }
  t -= air; const lie = { ...land, tip: -1, clip: t < LIE ? "still" : "c.belly", u: 0 }; if (t < LIE) return { ...lie, y: 0.22 };
  t -= LIE; if (t < RAISE) return { ...lie, y: 0.22 + 1.73 * smooth(t / RAISE) };
  t -= RAISE; const u = t / AWAY; return { ...lie, x: land.x + side * 4 * u, y: 1.95, z: land.z + 6 * u, face: face + side * u, size: smooth((1 - u) * 5) };
}
/** Where they step back from, for as long as he is on the floor: metres, 0 when they don't. */
export function flopRoom(t: number): number { const on = RUN + WAYS.belly.air; return t < RUN + 0.3 || t > on + LIE + 0.3 ? 0 : 2.3 * smooth((t - RUN - 0.3) / 0.5) * (1 - smooth((t - on - LIE + 0.4) / 0.7)); }
export const flopLands = RUN + WAYS.belly.air;
