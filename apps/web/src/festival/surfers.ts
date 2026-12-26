/** Over the top of the crowd: hands under them, up, passed forward and turned as they go, dropped a little, pushed back up, and let down on their feet at the barrier. Pure. */
import type { Guest } from "./body";

const TALL = 0.95 * 1.1, HANDS = 1.95, LIFT = 1.5, RIDE = 10.5, DOWN = 1.1, RUN = 2.2;
/** Seconds from the first pair of hands to running off along the barrier. */
export const surfFor = LIFT + RIDE + DOWN + RUN;
/** What they do up there, in order. The last one is on their front. */
export const RIDES = [["c.surf", "c.surfup", "c.surf", "c.roll", "c.surfup"], ["c.surfup", "c.surf", "c.roll", "c.surf"], ["c.belly", "c.roll", "c.belly"]] as const;
const clamp = (u: number) => Math.max(0, Math.min(1, u)), smooth = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const noise = (n: number) => { const x = Math.sin(n * 91.7) * 24634.634; return x - Math.floor(x); };

export function surfer(seed: number, t: number): Guest | null {
  if (t < 0 || t >= surfFor) return null;
  const s = seed % 2 ? 1 : -1, r = (k: number) => noise(seed * 3.7 + k), way = Math.abs(Math.round(seed)) % 3, clips = RIDES[way], lie = way === 2 ? -1 : 1, spin = r(1) > 0.5 ? 1 : -1, sway = 0.7 + r(3) * 0.5;
  const at = (w: number) => ({ x: s * (14.2 - 5 * w) + Math.sin(w * 7 + r(2) * 6) * sway, z: 38 - 25.4 * w }), turned = (w: number) => Math.PI + spin * (0.35 * Math.sin(w * 11) + 3.6 * smooth(w)), feet = (hips: number, tip: number) => hips - TALL * (1 - Math.abs(tip));
  if (t < LIFT) { const u = t / LIFT, tip = smooth((u - 0.2) / 0.8), hips = TALL + (HANDS - TALL) * smooth(u) + 0.22 * Math.sin(Math.PI * u) * u; return { ...at(0), y: feet(hips, tip), face: turned(0), tip: tip ? lie * tip : 0, clip: tip > 0.35 ? clips[0] : "c.cheer", u: 0, size: smooth(t * 5) }; }
  t -= LIFT; if (t < RIDE) {
    const w = t / RIDE, soft = Math.min(smooth(t), smooth(RIDE - t)), hole = 0.3 + r(4) * 0.35, dip = Math.exp(-(((w - hole) / 0.035) ** 2)), up = Math.exp(-(((w - hole - 0.10) / 0.035) ** 2)); // nobody there for a second, and then everybody
    return { ...at(w), y: HANDS + soft * (0.06 * Math.sin(t * 3.1 + seed) + 0.04 * Math.sin(t * 5.3) - 0.32 * dip + 0.2 * up), face: turned(w), tip: lie, clip: clips[Math.min(clips.length - 1, Math.floor(w * clips.length))], u: 0, size: 1 };
  }
  t -= RIDE; const end = at(1), out = s * (Math.PI / 2), from = turned(1), swing = Math.atan2(Math.sin(out - from), Math.cos(out - from)), z = end.z - 1.4;
  if (t < DOWN) { const u = t / DOWN, tip = 1 - smooth(u / 0.85); return { x: end.x, y: feet(HANDS + (TALL - HANDS) * smooth(u), tip), z: end.z + (z - end.z) * smooth(u), face: from + swing * smooth(u), tip: tip ? lie * tip : 0, clip: tip > 0.6 ? clips[clips.length - 1] : "c.cheer", u: 0, size: 1 }; }
  t -= DOWN; return { x: end.x + s * 4.3 * t * smooth(t * 2.5), y: 0, z, face: from + swing, tip: 0, clip: "run", u: 0, size: smooth((RUN - t) * 4) };
}
