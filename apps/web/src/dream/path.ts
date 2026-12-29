/** Where you are, at any second of a song: a route through one place, written down as where to be and what to look at. No memory, so a seek lands on it. */
type V3 = [number, number, number];
export interface Stop { t: number; at: V3; to: V3; fov?: number; roll?: number; /** Don't travel here: be here. */ cut?: boolean }
export interface Pose { at: V3; to: V3; fov: number; roll: number }

const N = 8, flat = (s: Stop) => [...s.at, ...s.to, s.fov ?? 60, s.roll ?? 0];
export class Path {
  private rows: number[][]; private slopes: { in: number[]; out: number[] }[];
  constructor(readonly stops: readonly Stop[]) {
    this.rows = stops.map(flat); const slope = (a: number, b: number) => this.rows[a].map((x, k) => (this.rows[b][k] - x) / Math.max(1e-3, stops[b].t - stops[a].t));
    this.slopes = stops.map((s, i) => {
      const back = i > 0 && !s.cut ? slope(i - 1, i) : null, on = i + 1 < stops.length && !stops[i + 1].cut ? slope(i, i + 1) : null; if (!back || !on) { const one = back ?? on; const still = one ? one.map((x) => x * .5) : new Array<number>(N).fill(0); return { in: still, out: still }; }
      // turn round gently where it turns round, and never swing wide of where it was told to go
      const both = back.map((a, k) => { const b = on[k]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); return { in: both, out: both };
    });
  }
  at(t: number): Pose {
    const s = this.stops; let i = s.length - 1; while (i > 0 && s[i].t > t) i--; const a = this.rows[i], b = this.rows[i + 1]; let r = a;
    if (b && t > s[i].t && !s[i + 1].cut) { const h = s[i + 1].t - s[i].t, x = (t - s[i].t) / h, x2 = x * x, x3 = x2 * x, m = this.slopes[i].out, n = this.slopes[i + 1].in; r = a.map((v, k) => (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * h * m[k] + (3 * x2 - 2 * x3) * b[k] + (x3 - x2) * h * n[k]); }
    return { at: [r[0], r[1], r[2]], to: [r[3], r[4], r[5]], fov: r[6], roll: r[7] };
  }
}

/** A recording isn't always the one the story was written to. Given pairs of [written, heard], says which written second a heard one is. */
export function warpOf(pairs: readonly (readonly [number, number])[]): (t: number) => number {
  if (!pairs.length) return (t) => t; const p = [...pairs].sort((a, b) => a[1] - b[1]);
  return (t) => { let i = p.length - 1; while (i > 0 && p[i][1] > t) i--; const [w, h] = p[i]; if (t < h || i === p.length - 1) return w + (t - h); const [w2, h2] = p[i + 1]; return w + (t - h) * (w2 - w) / Math.max(1e-3, h2 - h); };
}
