/**
 * Everybody hits everybody: scraps in the crowd, the one who couldn't wait, the one who picked the wrong man, and the
 * version of all that for a beautiful song. Where each of them is so many seconds in, and when something lands. Pure.
 * The moves that start with b. were made for this in Blender (art/festival/moves.py).
 */
import { deckAt } from "./body";
import { GAG, type Runner } from "./gags";

const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, u: number) => a + (b - a) * u;
const who = (o: Partial<Runner>): Runner => ({ x: 0, y: 0, z: 0, face: 0, tip: 0, clip: "still", u: 0, size: 1, ...o });
/** The bottle, by its number in art/festival/people.py. */ const BOTTLE = 11;
export interface Bang { t: number; kind: "punch" | "smash" | "thud" | "swing"; /** Who it happens to. */ to: number }
/** Seconds the stars go round a head for. */ export const FALLOUT = 2.4;

// ------------------------------------------------------------------ two people in the crowd

export const SCRAPS = 3, scrapFor = 10.6;
/** Over at `a` (which way: 1 on his back, -1 on his face), and up again from `b`. */
const lies = (t: number, a: number, b: number): number => { const down = clamp((t - a) / 0.42); return t < b ? down * down : 1 - smooth((t - b) / 0.8); };
const HUG = 7.7, NEAR = 0.52, HELD = 0.33;
const BANGS: Bang[][] = [
  [{ t: 1.75, kind: "punch", to: 1 }, { t: 2.15, kind: "thud", to: 1 }, { t: 4.45, kind: "smash", to: 0 }, { t: 6.05, kind: "thud", to: 0 }], // a fist; a bottle, two seconds later; and he has to think about it
  [{ t: 1.75, kind: "swing", to: 0 }, { t: 3.85, kind: "thud", to: 0 }], // misses, and goes round with it
  [{ t: 1.75, kind: "punch", to: 0 }, { t: 1.75, kind: "punch", to: 1 }, { t: 2.2, kind: "thud", to: 0 }, { t: 2.2, kind: "thud", to: 1 }], // both, at the same time
];
export const pairBangs = (kind: number): readonly Bang[] => BANGS[kind % SCRAPS];

/** The two of them, so long into it. `turn`: which way the line between them runs. */
export function scrap(t: number, kind: number, at: { x: number; z: number; turn: number }): [Runner | null, Runner | null] {
  if (t < 0 || t >= scrapFor) return [null, null]; const k = kind % SCRAPS, size = Math.min(smooth(t / 0.35), smooth((scrapFor - t) / 0.4)), together = smooth((t - HUG + 0.5) / 0.6);
  const s = Math.sin(at.turn), c = Math.cos(at.turn), put = (along: number, o: Partial<Runner>, spin = 0): Runner => { const side = along < 0 ? 0 : Math.PI; return who({ x: at.x + s * along, z: at.z + c * along, face: at.turn + side + spin, size, ...o }); };
  const near = mix(NEAR, HELD, together), swing = (from: number) => clamp((t - from) / 1.5); let A: Runner, B: Runner; // a swing takes a second and a half and lands half way through
  if (t > HUG) { const rock = 1; return [put(-near, { clip: "b.hug", u: rock }), put(near, { clip: "b.hug" })]; }
  if (t < 1) return [put(-near - 0.12, { clip: "c.point" }), put(near + 0.12, { clip: "c.chop" })]; // about something that matters a great deal
  if (k === 0) {
    const b = lies(t, 1.75, 2.9), a = lies(t, 5.65, 6.7), hit = 4.45;
    A = put(-near, a > 0.02 ? { tip: -a, y: 0.2 * a } : { clip: t < 2.5 ? "b.hay" : t < hit ? "b.flex" : "b.dizzy", u: swing(1) });
    B = put(near, b > 0.02 ? { tip: b, y: 0.2 * b, clip: b < 1 && t < 2.4 ? "b.flung" : "still" } : t < 3.7 ? { clip: "c.idle" } : t < 5.2 ? { clip: "b.smash", u: swing(3.7) } : { clip: t < 6.7 ? "b.flex" : "c.idle" });
    if (t > 3.2 && t < hit) B.hold = BOTTLE;
  } else if (k === 1) {
    const a = lies(t, 3.45, 5.6), round = smooth((t - 1.8) / 1.0) * Math.PI * 4;
    A = put(-near, a > 0.02 ? { tip: -a, y: 0.2 * a } : { clip: t < 2.1 ? "b.hay" : "b.dizzy", u: swing(1) }, round); B = put(near, { clip: t > 1.3 && t < 2.6 ? "c.low" : t < 5.6 ? "b.flex" : "c.idle" });
  } else {
    const d = lies(t, 1.8, 5.2), o = (): Partial<Runner> => (d > 0.02 ? { tip: d, y: 0.2 * d, clip: d < 1 && t < 2.4 ? "b.flung" : "still" } : { clip: t < 2 ? "b.hay" : "c.nod", u: swing(1) }); A = put(-near, o()); B = put(near, o());
  }
  return [A, B];
}
/** A brawl: four pairs in a ring, each a moment after the last, not all of them having the same argument. */
const RING = Array.from({ length: 4 }, (_, i) => ({ late: i * 0.55, kind: [0, 2, 1, 0][i], x: 11 + Math.cos(i * 1.571 + 0.5) * 2.1, z: 25 - 4.2 + Math.sin(i * 1.571 + 0.5) * 2.1, turn: i * 1.571 + 0.5 + (i % 2 ? 0.25 : -0.2) }));
export const BRAWL = { x: 11, z: 20.8 } as const;
export function brawlers(t: number): (Runner | null)[] { return RING.flatMap((q) => scrap(t - q.late, q.kind, q)); }
export const brawlBangs: readonly Bang[] = RING.flatMap((q, i) => pairBangs(q.kind).map((b) => ({ ...b, t: b.t + q.late, to: b.to + i * 2 }))).sort((a, b) => a.t - b.t);

// ------------------------------------------------------------------ on the stage

/** Round the stage in a figure of eight, `a` radians along it. */
const lap = (a: number): { x: number; z: number; face: number } => ({ x: 8 * Math.sin(a), z: 2.2 + 2.6 * Math.sin(2 * a), face: Math.atan2(8 * Math.cos(a), 5.2 * Math.cos(2 * a)) });
const on = (o: Partial<Runner>): Runner => { const r = who(o); return { ...r, y: r.y + deckAt(r.z) }; };
/** From one place to another, at a run, between two times. */
const go = (t: number, a: number, b: number, from: readonly [number, number], to: readonly [number, number], o: Partial<Runner> = {}): Runner => { const u = clamp((t - a) / (b - a)); return on({ x: mix(from[0], to[0], u), z: mix(from[1], to[1], u), face: Math.atan2(to[0] - from[0], to[1] - from[1]), clip: "run", ...o }); };
const LEFT = -14.5, RIGHT = 14.5, BACK = lap(Math.PI), AWAY = [Math.sin(BACK.face), Math.cos(BACK.face)] as const;

const L = { w: 0.85, notice: 3.7, jump: 4.6, run: 5.0, after: 5.55, start: 0.19 }, CAUGHT = L.after + (Math.PI + L.start) / L.w, PILE = [0, 0.5, 0.95].map((d) => CAUGHT + d), SAT = CAUGHT + 2.0, TOW = SAT + 1.6, HERO_BACK = SAT + 0.4;
export const leakBangs: readonly Bang[] = PILE.map((t) => ({ t, kind: "thud" as const, to: 0 }));
/** A fan with a full bladder; the performer's shoes; twice round nothing at all; and three of security, one on top of the other. */
export function leak(t: number): { hero: Runner | null; fan: Runner | null; guards: (Runner | null)[]; arc: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } } | null } {
  const out = { hero: null as Runner | null, fan: null as Runner | null, guards: [null, null, null] as (Runner | null)[], arc: null as { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } } | null }; if (t < 0 || t >= GAG.leak.seconds) return out;
  const spot = lap(-L.start), mark = lap(0), toHim = Math.atan2(mark.x - spot.x, mark.z - spot.z), stop = Math.PI + 1.05, along = L.w * (t - L.run) + 0.06;
  // --- him
  if (t < HERO_BACK) {
    if (t < L.notice) out.hero = on({ x: mark.x, z: mark.z, face: 0.25, clip: "a.preach" }); // hasn't noticed
    else if (t < L.jump) { const u = smooth((t - L.notice - 0.3) / 0.5); out.hero = on({ x: mark.x, z: mark.z, face: 0.25 + (toHim + Math.PI - 0.25 - Math.PI * 2) * u, clip: "a.gaze" }); } // looks down; looks round
    else if (t < L.run) { const u = (t - L.jump) / (L.run - L.jump), p = lap(0.06 * u); out.hero = on({ x: p.x, z: p.z, y: 4 * 0.7 * u * (1 - u), face: toHim - Math.PI, clip: "b.flung" }); }
    else if (along < stop) out.hero = on({ ...lap(along), clip: "b.panic" });
    else { const p = lap(stop); out.hero = on({ x: p.x, z: p.z, face: Math.atan2(BACK.x - p.x, BACK.z - p.z), clip: t < SAT - 0.4 ? "a.gaze" : "b.flex" }); }
  }
  // --- the fan
  const at = (a: number) => lap(Math.min(Math.PI, L.w * (a - L.after) - L.start)), slid = 2.4 * (1 - (1 - clamp((t - CAUGHT) / 0.9)) ** 2), towed = Math.max(0, t - TOW) * 4.4, down = { x: BACK.x + AWAY[0] * (slid + towed * 1), z: BACK.z + AWAY[1] * slid }, end = LEFT - 1.8;
  if (t < 1.9) out.fan = go(t, 0, 1.9, [LEFT, 1.6], [spot.x, spot.z]); else if (t < L.after) out.fan = on({ x: spot.x, z: spot.z, face: toHim, clip: "b.leak" }); else if (t < CAUGHT) out.fan = on({ ...at(t), clip: "run" });
  else if (down.x > end) { const tip = clamp((t - CAUGHT) / 0.28); out.fan = on({ x: down.x, z: down.z, y: 0.16 * tip, tip: -tip, face: BACK.face }); }
  if (out.fan && t > 2.25 && t < CAUGHT && (t < L.after || Math.floor(t * 2.4) % 3 !== 0)) { const f = out.fan, h = out.hero, far = t < L.after ? 1.0 : 0.62, s = Math.sin(f.face), c = Math.cos(f.face), reach = t < L.after && h ? Math.hypot(h.x - f.x, h.z - f.z) - 0.25 : 1.9 * far, open = smooth((t - 2.25) / 0.5); out.arc = { from: { x: f.x + s * 0.24, y: f.y + 1.05, z: f.z + c * 0.24 }, to: { x: f.x + s * Math.max(0.4, reach * open), y: f.y, z: f.z + c * Math.max(0.4, reach * open) } }; }
  // --- the ones whose job it is
  PILE.forEach((land, i) => {
    const dive = 0.42, leap = land - dive, from = [RIGHT, 3.4 - i * 1.1] as const, off = { x: BACK.x - AWAY[0] * 3.3, z: BACK.z - AWAY[1] * 3.3 }, here = { x: BACK.x + AWAY[0] * (slid - 0.15 + i * 0.1), z: BACK.z + AWAY[1] * (slid - 0.15 + i * 0.1) }, high = 0.44 + i * 0.36, dist = Math.hypot(off.x - from[0], off.z - from[1]), start = leap - dist / 9, turn = BACK.face + (i - 1) * 0.35;
    if (t < start) return; let g: Runner | null = null;
    if (t < leap) g = go(t, start, leap, from, [off.x, off.z]); else if (t < land) { const u = (t - leap) / dive; g = on({ x: mix(off.x, here.x, u), z: mix(off.z, here.z, u), y: high * u + 4 * 0.75 * u * (1 - u), tip: -smooth(u * 2.4), face: BACK.face, clip: "b.super" }); }
    else if (t < SAT) g = on({ x: here.x, z: here.z, y: high, tip: -1, face: turn, clip: "b.super" });
    else {
      const u = smooth((t - SAT) / 0.55), head = i === 0 ? 2.5 : i === 1 ? 0.9 : -0.9, x = down.x + AWAY[0] * head, z = down.z + AWAY[1] * head; // one at each end, and one who has found somewhere to sit
      g = on({ x: mix(here.x, x, u), z: mix(here.z, z, u), y: mix(high, i === 1 ? 0.12 : 0, u) + 4 * 0.3 * u * (1 - u), tip: -(1 - u), face: i === 0 ? turn + (BACK.face + Math.PI - turn) * u : mix(turn, BACK.face + (i === 1 ? 0.5 : 0), u), clip: i === 0 ? (t > TOW - 0.2 ? "b.tow" : "still") : i === 1 ? "b.sit" : t > TOW ? "run" : "b.flex" });
    }
    if (down.x <= end) g = null; out.guards[i] = g;
  });
  return out;
}

const D = { w: 0.95, run: 1.3, after: 2.0, start: 0.28, swing: 1.9 }, TURNS = D.run + Math.PI / D.w, REACH = 0.115, MEET = D.after + (Math.PI + D.start - REACH) / D.w, FIRST = MEET + 0.1, SWING = FIRST - 0.28 * D.swing, SECOND = SWING + 0.55 * D.swing, LAND = SECOND + 0.55, DONE = SWING + D.swing, COME = LAND + 0.2, TAKE = COME + 1.75, OUT = 4.6;
export const twoBangs: readonly Bang[] = [{ t: FIRST, kind: "punch", to: 0 }, { t: SECOND, kind: "punch", to: 0 }, { t: LAND, kind: "thud", to: 0 }];
/** Chases him half way round the stage. He stops. He turns round. Two, and he is back on the next line. */
export function two(t: number): { hero: Runner | null; fan: Runner | null; guard: Runner | null } {
  const out = { hero: null as Runner | null, fan: null as Runner | null, guard: null as Runner | null }; if (t < 0 || t >= GAG.two.seconds) return out; const mark = lap(0), meets = lap(Math.PI - REACH);
  if (t < D.run) out.hero = on({ x: mark.x, z: mark.z, face: 0.2 - 1.6 * smooth((t - 0.8) / 0.4), clip: t < 0.8 ? "a.preach" : "a.stand" }); else if (t < TURNS) out.hero = on({ ...lap(D.w * (t - D.run)), clip: "a.run" });
  else if (t < DONE) out.hero = on({ x: BACK.x, z: BACK.z, face: BACK.face + Math.PI * smooth((t - TURNS) / 0.3), clip: t < SWING ? "a.stand" : "b.onetwo", u: clamp((t - SWING) / D.swing) });
  const slide = 1 - (1 - clamp((t - LAND) / 0.5)) ** 2, fly = clamp((t - SECOND) / (LAND - SECOND)), back = 2.6 * fly + 0.7 * slide, x0 = meets.x - AWAY[0] * back, z0 = meets.z - AWAY[1] * back, tow = Math.max(0, t - TAKE) * OUT, x = x0 + tow;
  if (t < D.after) out.fan = go(t, 0.1, D.after, [LEFT, 1.2], [lap(-D.start).x, lap(-D.start).z], { clip: "b.panic" }); else if (t < MEET) out.fan = on({ ...lap(D.w * (t - D.after) - D.start), clip: "b.panic" });
  else if (t < SECOND) out.fan = on({ x: meets.x, z: meets.z, face: BACK.face, clip: t < FIRST ? "still" : "b.dizzy" }); else if (x < RIGHT) out.fan = on({ x, z: z0, y: 4 * 0.85 * fly * (1 - fly) + 0.2 * fly, tip: smooth(fly), face: BACK.face, clip: fly < 1 ? "b.flung" : "still" });
  const hx = x0 - AWAY[0] * 2.5, hz = z0 - AWAY[1] * 2.5; if (t > COME) { if (t < TAKE - 0.15) out.guard = go(t, COME, TAKE - 0.15, [RIGHT, 0.6], [hx, hz]); else if (x < RIGHT) out.guard = on({ x: hx + tow, z: hz, face: BACK.face, clip: "b.tow" }); }
  return out;
}

/** The beautiful version: security catches the fan, and that turns out to be the best part of the night. */
export function waltz(t: number): { fan: Runner | null; guard: Runner | null } {
  const T = GAG.waltz.seconds, IN = 2.0, GO = T - 2.2; if (t < 0 || t >= T) return { fan: null, guard: null }; const mid = (q: number) => ({ x: 4.6 * Math.sin((q - IN) * 0.42), z: 4.0 + 1.2 * Math.sin((q - IN) * 0.84) });
  const one = (s: number): Runner => {
    const spin = (q: number) => Math.PI / 2 + (q - IN) * 1.15, spot = (q: number) => { const m = mid(q), a = spin(q); return { x: m.x + s * Math.sin(a) * 0.37, z: m.z + s * Math.cos(a) * 0.37, face: a + (s > 0 ? Math.PI : 0) }; };
    if (t < IN) { const p = spot(IN); return go(t, 0, IN, [s * 14.5, 3], [p.x, p.z]); }
    if (t < GO) { const up = smooth((t - IN - 1.2) / 2) * (1 - smooth((t - GO + 1.6) / 1.5)); return on({ ...spot(t), y: up * (1.1 + 0.2 * Math.sin(t * 1.3)), clip: "b.hug" }); } // off the ground, because of course
    const p = spot(GO); return go(t, GO, T, [p.x, p.z], [14.5, 4.4 + s * 0.45]); // hand in hand, more or less
  };
  return { fan: one(-1), guard: one(1) };
}

// ------------------------------------------------------------------ in the sky

/** Out from behind the right of the field, low over everybody, round in front of the stage, and up and away. */
export function whaleAt(t: number): { x: number; y: number; z: number; face: number; pitch: number; roll: number } | null {
  const T = GAG.whale.seconds; if (t < 0 || t >= T) return null; const at = (q: number) => { const u = q / T; return { x: 62 - 128 * u, y: 15 + 26 * (2 * u - 1) ** 4 - 1.5 * Math.sin(u * Math.PI * 3), z: 28 - 17 * Math.sin(u * Math.PI) }; }, p = at(t), n = at(t + 0.05), dx = n.x - p.x, dy = n.y - p.y, dz = n.z - p.z;
  return { ...p, face: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) * 0.8, roll: 0.16 * Math.sin(t * 0.7) };
}
const part = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Out of somebody's hands, one after another, and up. null: still in them, or gone. */
export function lanternAt(t: number, i: number): { x: number; y: number; z: number; size: number } | null {
  const T = GAG.lanterns.seconds, s = t - part(i, 1) ** 1.4 * 6.5; if (s < 0 || t >= T) return null; const w = 0.4 + part(i, 5) * 0.5;
  return { x: 6 + (part(i, 2) - 0.5) * 58 + Math.sin(s * w + i) * 0.9 + s * 0.25, y: 2.3 + s * (1.05 + part(i, 4) * 0.95) + s * s * 0.03, z: 11 + part(i, 3) * 44 - s * 0.5, size: 1.25 * Math.min(smooth(s / 0.6), smooth((T - t) / 1.4)) };
}
