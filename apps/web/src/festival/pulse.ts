/** Inside the visuals everything moves with the drums. What the beat does to them, from the beat alone, so it is exact and the same every time. Pure. */
export const FOLDS = [8, 6, 12, 5, 10, 7] as const;
export interface Pulse { /** Rings gone past: one a beat, most of it at once. */ travel: number; /** Notches turned: four one way, four back. */ turn: number; /** How many times the picture is folded round. A new one every bar. */ fold: number; /** 1..0 after the second and fourth beat, where the clap is. */ clap: number }
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** It goes on the beat, and coasts until the next. */
export function travel(b: number): number { const n = Math.floor(b), left = 1 - (b - n); return n + 1 - left * left * left; }
export function pulse(b: number): Pulse {
  const beat = Math.floor(b), p = mod(b, 8);
  return { travel: travel(b), turn: p < 4 ? travel(p) : 8 - travel(p), fold: FOLDS[mod(Math.floor(b / 4), FOLDS.length)], clap: mod(beat, 2) === 1 ? Math.exp(-(b - beat) * 6) : 0 };
}
