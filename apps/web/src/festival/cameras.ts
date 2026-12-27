/** Thirty places to shoot a live show from. Each is a function of how long the shot has been up, so a cut is just a name. Pure. */
import { BEHIND, LETS_GO, tankAt } from "./hurl";
import type { Duel } from "../show/duel";
import type { ShotId } from "../show/plan";
import { PIT } from "./body";
import { LANDS, TREE } from "./marks";
import { EDGE, heading, jumpAt, type JumpId, landsAt, type Leap, plunge, plungeLands, WAYS } from "./jumps";

export interface CamCtx { since: number; beat: number; phase: number; energy: number; hero: { x: number; y: number; z: number; face?: number }; seed: number; gentle: boolean; /** Phone held upright. */ tall: boolean; /** Where one of the crews is dancing. */ crew?: { x: number; z: number }; /** The middle of them all, when they are dancing as one. */ line?: { x: number; z: number } | null }
type V3 = [number, number, number];
export interface View { pos: V3; look: V3; fov: number; roll: number; /** Metres of handheld wobble. */ shake: number; /** 0..1 barrel bend, for wide glass. */ fish: number; /** Stands among the crowd, so they make room. */ among: boolean }

const ease = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** The same angle is never quite the same twice: a few degrees round, a little nearer or further. */
export function view(shot: ShotId, c: CamCtx): View {
  const v = angle(shot, c); if (v.among) return v;
  const r = (k: number) => { const x = Math.sin(c.seed * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const a = r(1) * 0.14, far = 1 + r(2) * 0.1, dx = v.pos[0] - v.look[0], dz = v.pos[2] - v.look[2], C = Math.cos(a) * far, S = Math.sin(a) * far;
  return { ...v, pos: [v.look[0] + dx * C + dz * S, v.pos[1], v.look[2] - dx * S + dz * C] };
}

function angle(shot: ShotId, c: CamCtx): View {
  const t = c.since, h = c.hero, s = c.gentle ? 0.35 : 1, flip = c.seed % 2 ? 1 : -1;
  const eye: V3 = [h.x, h.y + 1.7, h.z];
  const v = (pos: V3, look: V3, fov: number, o: Partial<View> = {}): View => ({ pos, look, fov: fov + (c.tall && fov > 30 ? 13 : 0), fish: 0, among: false, ...o, roll: c.gentle ? 0 : o.roll ?? 0, shake: c.gentle ? 0 : o.shake ?? 0 });
  switch (shot) {
    case "foh": return v([4 * flip, 9, 63 - Math.min(t, 20) * 0.5 * s], [0, 14, 0], 50);
    case "long": return v([9 * flip + Math.sin(t * 0.3) * 0.4, 7.5, 58], [eye[0], eye[1] - 0.3, eye[2]], h.z > 30 ? 26 : 8.5, { shake: 0.012 });
    case "pit": return v([11, 1.75, 24 - Math.min(t, 16) * 0.12 * s], [0, 10, 0], 72, { shake: 0.05, among: true });
    case "rail": if (h.z > 30) return v([7.5 * flip, 2.6, h.z + 4.4], [eye[0], eye[1] - 0.2, eye[2]], 56, { shake: 0.02, roll: -0.05 * flip }); // round the island the crowd is on every side: over their heads
      return v([5.4 * flip, 1.55 + Math.min(2.4, Math.max(0, h.y - 2.6)), Math.max(12, h.z + 5.5 + Math.max(0, h.y - 2.6) * 1.4)], [eye[0], eye[1] - 0.2, eye[2]], 52, { shake: 0.02, roll: -0.05 * flip, among: true });
    case "crowd": return v([14 * flip - t * 0.08 * s, 2.4, 33 - Math.min(t, 16) * 0.2 * s], [0, 12, 0], 60, { shake: 0.05, among: true });
    case "wide": return v([-12 * flip + t * 0.4 * s, 17, 96], [0, 15, 0], 46);
    case "side": return v([16.5 * flip, 5, 4.6 + Math.sin(t * 0.4) * 0.6 * s], [-7 * flip, 3.4, h.z > 20 ? 20 : 9], 62, { shake: 0.02 });
    case "stage": { const a = 0.55 * flip + Math.sin(t * 0.45) * 0.5 * s; return v([h.x + Math.sin(a) * 3.1, h.y + 1.35 + Math.sin(t * 0.8) * 0.15, h.z + Math.cos(a) * 3.1], [eye[0], eye[1] + 0.05, eye[2]], 62, { shake: 0.05, roll: Math.sin(t * 0.6) * 0.06 }); }
    case "behind": return v([h.x + 1.5 * flip, h.y + 2.7, h.z - 5.2 + Math.min(t, 8) * 0.1 * s], [0, 2.2, h.z + 32], 66, { shake: 0.02 });
    case "jib": { const u = ease(t / 7); return v([(-13 + 13 * u * s) * flip, 3.2 + 11 * u * s, 18 - u * 3], [eye[0], eye[1] + 1.5, eye[2]], 54, { roll: 0.05 * flip * (1 - u) }); }
    case "cable": return v([2.4 * flip, 15 - Math.min(t, 9) * 0.75 * s, 67 - Math.min(t, 9) * 4.6 * s], [0, 9, 0], 58);
    case "drone": { const a = (0.5 + t * 0.05 * s) * flip; return v([Math.sin(a) * 68, 27 + Math.sin(t * 0.2) * 3 * s, Math.cos(a) * 68 + 6], [0, 11, 14], 48); }
    case "heli": return v([Math.sin(t * 0.12) * 5 * s, 66 - Math.min(t, 10) * 0.8 * s, 31], [0, 0, 28], 50, { roll: (0.3 + t * 0.045) * flip });
    case "fisheye": return v([h.x + 0.9 * flip, h.y + 0.55, h.z + 1.9], [h.x, h.y + 1.9, h.z - 0.6], 104, { fish: 0.85, shake: 0.03, roll: 0.1 * flip });
    case "phone": return v([-9.5 * flip, 2.35 + Math.sin(t * 1.1) * 0.05, 31], [0, 8, 0], 44, { shake: 0.12, roll: Math.sin(t * 0.7) * 0.07, among: true });
    case "dancer": if (h.z > 30) return v([5.9 * flip, 2.9, h.z + 3.4 + Math.sin(t * 0.5) * 0.5 * s], [-2.5 * flip, 2.6, h.z - 2], 66, { shake: 0.05, roll: Math.sin(t * 0.7) * 0.04 });
      return v([5.6 * flip, 3.7, 1.2 + Math.sin(t * 0.5) * 0.5 * s], [-3 * flip, 3.3, 5.6], 72, { shake: 0.05, roll: Math.sin(t * 0.7) * 0.04 });
    case "orbit": { const a = t * 0.32 * s * flip + 0.8; return v([h.x + Math.sin(a) * 6.4, h.y + 2.5, h.z + Math.cos(a) * 6.4], [eye[0], eye[1] - 0.2, eye[2]], 54); }
    case "faces": return v([(7.5 - Math.min(t, 10) * 0.12 * s) * flip, 2.4, 9.9], [(6 - Math.min(t, 10) * 0.12 * s) * flip, 1.5, 15.5], 46, { shake: 0.04 });
    case "close": { const a = (h.face ?? 0) + 0.5 * flip + Math.sin(t * 0.5) * 0.12 * s; return v([h.x + Math.sin(a) * 1.75, h.y + 1.85, h.z + Math.cos(a) * 1.75], [eye[0], eye[1] + 0.1, eye[2]], 42, { shake: 0.035, roll: 0.05 * flip }); }
    case "truss": return v([-12.5 * flip, 20.2, 5.4], [h.x + 2 * flip, h.y, h.z + 5], 52, { roll: 0.12 * flip });
    // --- up with the performer: slow, close, a little below them, so they fly
    case "soar": { const u = ease(t / 11), a = (0.55 - t * 0.045 * s) * flip, r = 9.5 - 4 * u * s; return v([h.x + Math.sin(a) * r, Math.max(2.5, h.y + 0.5 + 1.5 * u), h.z + Math.cos(a) * r], [eye[0], eye[1] + 0.15 - 0.2 * u, eye[2]], 46, { shake: 0.008, roll: 0.03 * flip * (1 - u) }); }
    // --- drones
    case "flyover": { const u = Math.min(t, 11), z = 72 - u * 4.7 * s; return v([(9 - u * 0.7 * s) * flip, 5.6 + ease((t - 5) / 6) * 7 * s, z], [0, 5 + ease(t / 9) * 4, z - 34], 64, { roll: Math.sin(t * 0.5) * 0.06 }); }
    case "reveal": { const u = ease(t / 12) * s, z0 = Math.max(10, h.z + 6); return v([3.5 * flip * (1 - u), 4 + u * 21, z0 + u * 46], [eye[0] * (1 - u), eye[1] + u * 5, eye[2] * (1 - u)], 52); }
    case "skim": { const x = (-23 + Math.min(t, 11) * 3.9 * s) * flip; return v([x, 3.15 + Math.sin(t * 0.7) * 0.25, 21 + Math.sin(t * 0.35) * 2.5 * s], [x * 0.35, 5, 0], 70, { roll: -0.07 * flip }); }
    case "swoop": { const u = ease(t / 5.5), to: V3 = [h.x + 3.2 * flip, h.y + 1.7, h.z + 5.4]; return v([15 * flip + (to[0] - 15 * flip) * u, 19 + (to[1] - 19) * u, h.z + 21 + (to[2] - h.z - 21) * u], eye, 58, { roll: 0.16 * flip * (1 - u) }); }
    // --- the crowd
    case "mosh": { const a = t * 0.22 * s * flip + c.seed; return v([PIT.x + Math.cos(a) * 4.4, 2.75 + Math.sin(t * 0.9) * 0.15, PIT.z - 5 + Math.sin(a) * 4.4], [PIT.x - Math.cos(a) * 1.5, 1.15, PIT.z - 5 - Math.sin(a) * 1.5], 74, { shake: 0.07, roll: Math.sin(t * 0.8) * 0.06 }); }
    case "flares": return v([(15.5 - Math.min(t, 12) * 0.22 * s) * flip, 3.1, 35], [3.5 * flip, 3, 13], 36, { shake: 0.03 });
    case "toys": return v([(9.5 - Math.min(t, 12) * 0.25 * s) * flip, 3, 10.4], [(8.5 - Math.min(t, 12) * 0.25 * s) * flip, 1.95, 20], 54, { shake: 0.035 });
    case "surfcam": return v([(13 + Math.sin(t * 0.6) * 1.2 * s) * flip, 2.5 + Math.sin(t * 1.7) * 0.1, 42 - Math.min(t, 11) * 2.1 * s], [0, 9, 0], 82, { shake: 0.06, roll: Math.sin(t * 0.8) * 0.13 });
    // --- one of the crews, near enough to see what they are doing that the others aren't
    case "crew": if (c.line) { const l = c.line, x = (-3.4 + Math.min(t, 12) * 0.62 * s) * flip; return v([l.x + x, 3.0 + 0.3 * Math.sin(t * 0.5) * s, l.z + 6.4], [l.x + x * 0.25, 3.35, l.z], 58, { shake: 0.03 }); } // all six, along the front of them
    { const q = c.crew ?? { x: -7, z: 2.4 }, o = q.x > 3 ? -1 : q.x < -3 ? 1 : flip, a = (0.26 + t * 0.03 * s) * o; return v([q.x + Math.sin(a) * 7, 3.8, q.z + Math.cos(a) * 7], [q.x, 3.35, q.z], 50, { shake: 0.035 }); }
  }
}

/** About where his hands are when he lets go. */
const HANDS = { x: 0, y: 25, z: -24 };

/** The last drop, four beats each: whoever grows, whoever raps, whoever is down there. */
/** Is this one of the bars whose blow is cut in three? */
export const CUT = (beat: number) => { const n = Math.floor(beat / 4 + 1e-6) % 8; return n === 1 || n === 4; };
const TOUR = ["raps", "roots", "stare", "party", "raps", "trunk", "party", "raps", "under", "party", "branches", "raps", "flowers", "party", "raps", "all"] as const;
/** The fight and how it ends: from low in the crowd so that both of them are in it, close on him as he goes, wide for the tree. null: the show's own cameras. */
export function duelShot(d: Duel, beat: number, hero: { x: number; y: number; z: number; face: number }, gentle: boolean): (View & { id: string }) | null {
  const v = (id: string, pos: V3, look: V3, fov: number, shake = 0.02, roll = 0) => ({ id, pos, look, fov, roll: gentle ? 0 : roll, shake: gentle ? 0 : shake, fish: 0, among: false }), k = Math.floor(beat / 8 + 1e-6), u = beat / 8 - k, side = k % 2 ? 1 : -1, s = gentle ? 0.3 : 1;
  if (d.phase === "trance") return v("trance", [hero.x + 1.5 - d.eyes * 0.5 * s, hero.y + 1.5, hero.z + 4.6 - d.eyes * 1.7 * s], [hero.x - 0.1, hero.y + 1.75, hero.z], 44, 0.015, 0.09);
  if (d.phase === "clap" && side > 0) return v("clap, from his feet", [hero.x + 2.6, 2.9, hero.z + 6.4 - u * 0.8 * s], [hero.x - 1.6, 7.6, -8], 84, 0.03, -0.04);
  if (d.phase === "clap") return v("clap", [2.6, 2.9, 25 - u * 2 * s], [0, 12.5, -8], 72, 0.02);
  if (d.phase === "down") { const q = d.down, m = (a: number, b: number) => a + (b - a) * q; return v("he comes down", [m(3.5, 5.6), m(3.4, 4.6), m(21, 11.5)], [m(0, 1.4), m(17, 3.9), m(-24, 3)], m(70, 46), 0.03 + 0.03 * q); }
  if (d.phase === "raps") {                                                                                            // him with the microphone, a part of the tree, the party, and round again: always the part that is growing just then
    const w = d.since / 4 - Math.floor(d.since / 4), n = Math.min(TOUR.length - 1, Math.floor((Math.floor(d.since / 4 + 1e-6) * 4 / Math.max(1, d.since)) * d.through * TOUR.length + 1e-3)), X = TREE.x, Z = TREE.z, go = w * s * (TOUR[n] === "raps" || TOUR[n] === "stare" || TOUR[n] === "all" ? 1 : 0.14), what = TOUR[n], on = (id: string, a: number, r: number, y: number, look: V3, fov: number) => v(id, [X + Math.sin(a) * r, y, Z + Math.cos(a) * r], look, fov, 0.02);
    if (what === "party") return null;
    if (what === "roots") return on("the roots", -1.05 + go * 0.55, 5.0 - go * 0.6, 2.75, [X - 0.9 + go * 0.8, 2.5, Z + 0.4], 50);
    if (what === "stare") return v("the two of them", [LANDS.x + 1.5, 4.3, LANDS.z + 2.6 + go * 0.4], [hero.x - 0.1, 3.75, hero.z], 40, 0.02);
    if (what === "trunk") return on("up the trunk", 0.9 - go * 1.3, 4.6, 3.4 + go * 3.4, [X, 4.4 + go * 3.4, Z], 56);
    if (what === "branches") return on("the branches", -0.7 + go * 0.8, 7.6, 9.6 + go * 1.4, [X + 0.6, 9.2, Z], 58);
    if (what === "under") return on("the branches from under them", 0.5 + go * 0.5, 3.4, 3.4, [X + 0.4, 9.5, Z - 0.6], 74);
    if (what === "flowers") return on("in among the flowers", 1.0 - go * 0.7, 4.7, 11.4 - go * 0.9, [X + 1.4, 10.4, Z + 0.8], 44);
    if (what === "all") return v("all of it", [9 - go * 5, 5.5 + go * 3.5, 15 + go * 9], [0.4, 7.6, -1], 58, 0.02);
    const e = n / TOUR.length; return v(`the big one raps ${n}`, [LANDS.x - 1.5 + e * 3.2 + go * 0.5, 3.0 + e * 0.6, LANDS.z + 4.0 - go * 0.5], [LANDS.x - 0.3, 3.9 + (n % 3) * 0.35, LANDS.z - 0.6], 44 + (n % 3) * 9, 0.05);
  }
  if (d.phase === "merged" && d.up > 0) return v("one", [6.4 - d.since * 0.3 * s, 4.4, 12.5], [0.4, 4.4, 1], 50, 0.03);
  if (d.phase === "fight" && !d.hero) {                                                                                // what he does between rounds: every one of these is worth stopping for
    if (d.giant === "g.stare") return v("he looks at you", [4.5 * side, 9.5, 2 - u * 5 * s], [0, 27 + u * 4.6 * s, -32], 44 - u * 24 * s, 0.012);
    if (d.giant === "g.whip") return v("his head", [-9 * side, 9.5, -2], [0, 28, -33], 44, 0.05, 0.05 * side);
    if (d.giant === "g.hurl") { // tearing it off, over his head, and then from underneath as it goes over you
      if (u * 8 < LETS_GO - 0.35) return v("the tank", [-3, 6.5, 6], [8, 20, -27], 66, 0.03);
      const p = u * 8, t = tankAt(Math.max(p, LETS_GO), HANDS, HANDS), at: V3 = t.size ? [t.x, t.y, t.z] : [BEHIND.x, 3 + (p - 6.4) * 1.5, BEHIND.z]; return v("over your head", [-8.5, 3.1, 33], at, 74, t.size ? 0.05 : 0.14);
    }
    if (d.giant === "g.breathe") return v("he breathes", [12, 6, 24 - u * 3 * s], [0, 14, -20], 66, 0.02);
  }
  // Twice in eight bars a blow gets the three cuts it has in the film: far off with the camera nailed down, the hit itself, then his face, looking at you as if nothing happened. The other side every time.
  if (d.phase === "fight" && d.hero && !gentle && CUT(beat)) {
    const n = Math.floor(beat / 4 + 1e-6), at = beat - n * 4, R = ((n % 8) === 1) === (Math.floor(n / 8) % 2 === 0) ? 1 : -1, his = d.giant === "g.reel";
    if (at < 2) return v(`here it comes ${R}`, [9 * R, 4.2, 30], [0, 12.5, -16], 58, 0);
    if (at < 2.75) return his ? v("the hit, up there", [8 * R, 15, -10], [0, 20, -32], 62, 0.08, 0.06 * R) : v("the hit", [hero.x + 2.6 * R, hero.y + 0.5, hero.z + 3.4], [hero.x - 0.2 * R, hero.y + 1.7, hero.z - 1.5], 64, 0.12, 0.07 * R);
    return v("his face", [5 * R, 25.5, -13], [0, 27.4, -33], 40, 0.01);
  }
  const four = ((k % 4) + 4) % 4; if (d.phase !== "fight" || four === 3) return null;
  if (four === 1 && (!d.hero || u >= 0.5)) return null;
  if (four === 0 || !d.hero) return v("him over all of it", [7 * side - u * 2 * side * s, 3.4, 27 - u * 1.5 * s], [0, 15.5, -20], 72, 0.03, 0.03 * side);
  if (four === 1 && (d.giant === "g.smash" || d.giant === "g.kick" || d.giant === "g.stamp")) { const o = d.giant === "g.stamp" ? 1 : -1; return v(`through the wall ${o}`, [o * 1.5, 9.5, -5.5], [o * 15.5, 16.5, -32], 74, 0.05, 0.05 * o); }
  if (four === 1) return v("fight", [hero.x + 3.4 * side, 3.1, hero.z + 9.5 - u * 1.2 * s], [hero.x * 0.4, 11.5, -9], 78, 0.05, 0.05 * side);
  return v("over his shoulder", [hero.x + 1.7 * side, hero.y + 1.5, hero.z + 4.3], [0, 15, -28], 74, 0.05, -0.05 * side);
}

/** Straight into somebody's eyes, and closer: `u` 0..1. The same picture whoever it is, a person or a mountain. */
export function stareShot(a: V3, b: V3, u: number, gentle: boolean): View & { id: string } {
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dx = b[0] - a[0], dz = b[2] - a[2], apart = Math.hypot(dx, dz) || 0.1, nx = -dz / apart, nz = dx / apart, far = Math.max(1.15, Math.min(20, apart * 6)), high = apart / (0.22 + 0.33 * (gentle ? 0.5 : ease(u)));
  return { id: "into his eyes", pos: [mid[0] + nx * far, mid[1] - apart * 0.35, mid[2] + nz * far], look: mid, fov: Math.min(50, (Math.atan(high / 2 / far) * 360) / Math.PI), roll: 0, shake: gentle ? 0 : Math.min(0.012, apart * 0.02), fish: 0, among: false };
}

/** Things worth dropping the running order for. */
export interface Moment { /** What the performer has stopped to do. */ acting: string | null; /** Seconds into a stage invasion, or -1. */ invasion: number; /** Somebody on their way off the stage, and how many seconds in. */ leap: { who: Leap; t: number } | null; /** The performer is on the floor with everybody, and for how long. */ pitted?: { x: number; z: number; t: number } | null; /** The performer is: how, which side, how many seconds in. */ plunge: { way: JumpId; side: number; t: number } | null; hero: { x: number; y: number; z: number; face: number }; /** Somebody going over the top of the crowd, and how many seconds in. */ surf?: { x: number; y: number; z: number; t: number } | null; gentle: boolean }

/** Where the camera goes for something nobody planned. null: leave it to the show. */
export function moment(m: Moment): (View & { /** Changes when the picture cuts. */ id: string }) | null {
  const v = (id: string, pos: V3, look: V3, fov: number, shake = 0.02) => ({ id, pos, look, fov, roll: 0, shake: m.gentle ? 0 : shake, fish: 0, among: false }), h = m.hero;
  if (m.plunge) { // out in front of them for the jump, then over them while they are carried; the way back is the show's again
    const { way, side, t } = m.plunge, down = plungeLands(way), g = plunge(t, way, side);
    if (g && t < down + 0.9) return v("plunge", [side * 10.4, 2.8, 14.6], [g.x, g.y + (g.tip ? 0.1 : 1.2), g.z], 46, 0.03);
    if (g && t < down + 6.2) { const a = (t - down) * 0.16 * (m.gentle ? 0 : 1) * side; return v("carried", [h.x - Math.sin(a + 0.4) * 5.2 * side, 5.4, h.z + Math.cos(a + 0.4) * 5.2], [h.x, h.y + 0.2, h.z], 40, 0.03); }
  }
  if (m.pitted) { const { x, z, t } = m.pitted, a = 0.5 + t * (m.gentle ? 0.04 : 0.17); return v("in the pit", [x + Math.sin(a) * 3.3, 2.7 + Math.sin(t * 0.8) * 0.2, z + Math.cos(a) * 3.3], [x, 1.45, z], 62, 0.06); } // among them, over their heads
  if (m.acting === "a.edge") { const o = h.x < 0 ? -1 : 1; return v("a.edge", [h.x + o * 5.6, 2.9, h.z + 2.9], [h.x - o * 0.6, 2.2, h.z + 2.1], 50, 0.04); } // side on: them on one side, every hand in the front row on the other
  if (m.acting === "a.wall") return v("a.wall", [-9.7, 4.5, 4.6], [-13.9, 3.85, 1.25], 44, 0.04);
  if (m.acting === "a.whip") { const a = h.face - 0.55; return v("a.whip", [h.x + Math.sin(a) * 3.0, h.y + 1.35, h.z + Math.cos(a) * 3.0], [h.x, h.y + 1.86, h.z], 30, 0.03); } // from the photographers' pit, waist up
  if (m.acting) { // a couple of steps in front of them, a little to one side
    const a = h.face + 0.42, r = m.acting === "a.fists" ? 4.2 : 3.1, low = m.acting === "x.needle";
    return v(m.acting, [h.x + Math.sin(a) * r, h.y + (low ? 1.5 : 1.95), h.z + Math.cos(a) * r], [h.x, h.y + (low ? 1.05 : 1.6), h.z], 46, 0.03);
  }
  if (m.leap) { // the end of the run, the whole flight and the catch, from out over the crowd where they are coming down
    const { who, t } = m.leap, g = jumpAt(who, t), land = landsAt(who), e = EDGE[who.from], d = heading(who.from), o = who.from === "sideL" || who.from === "lipL" ? -1 : 1, far = WAYS[who.way].far - 0.6;
    if (g && t > land - WAYS[who.way].air - 1.5 && t < land + 2) return v("leap", [e.x + d[0] * far + d[1] * o * 5, 2.75, e.z + d[1] * far - d[0] * o * 5], [g.x, g.y + (g.tip ? 0.1 : 1.05), g.z], 42, 0.03);
  }
  if (m.surf && m.surf.t > 0.4 && m.surf.t < 5.6) { const { x, y, z, t } = m.surf, o = x > 0 ? 1 : -1, a = (m.gentle ? 0 : t * 0.13) - 0.15, r = 2.7 - 0.05 * t; return v("over the top", [x + o * Math.cos(a) * r, 2.75 + t * 0.05, z + Math.sin(a) * r + 0.7], [x - o * 0.3, Math.max(1.3, y) + 0.55, z - 0.7], 60, 0.05); } // at the height of the hands, coming round behind them until it is them and the whole stage
  if (m.invasion >= 0.6 && m.invasion < 6.5) return v("over the barrier", [1.2, 4.3, 14.2], [9.5, 2.3, 6.6], 60, 0.04);
  if (m.invasion >= 13.5 && m.invasion < 18) return v("back in", [-1.4, 3.9, 18.5], [-7.6, 3, 8.5], 58, 0.04);
  return null;
}
