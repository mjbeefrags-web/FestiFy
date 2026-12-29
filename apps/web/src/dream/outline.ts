/** The holes the worlds are entered through, as CSS: each a polygon with the same number of corners, so that one can open into the whole picture. */
import type { Shape } from "./types";

const N = 96, WIDE = 1.6;
const torn = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const between = (a: number, n: number, seed: number) => { const x = a / 6.28319 * n, i = Math.floor(x), f = x - i; return torn(i + seed) * (1 - f) + torn((i + 1) % n + seed) * f; };
type Inside = (x: number, y: number, r: number, a: number) => boolean;
const HOLES: Record<Shape, Inside> = {
  layers: (x, y) => Math.abs(x) < .62 && y < .95 && (y > -.1 || (x / .62) ** 2 + ((y + .1) / .85) ** 2 < 1),
  door: (x, y) => Math.abs(x) < .34 && Math.abs(y) < .94,
  fur: (_x, _y, r, a) => r < .62 + .34 * torn(Math.round(a * N / 6.28319) * 3),
  tide: (x, y) => y > -.34 + .15 * Math.sin(x * 4.4 + .6),
  bottle: (x, y) => y > -.95 && y < .95 && Math.abs(x) < (y < -.5 ? .13 : y < -.18 ? .13 + (y + .5) * .85 : .40),
  eyelid: (x, y) => Math.abs(y) < .8 * (1 - x * x),
  swarm: (_x, _y, r, a) => r < .72 + .22 * Math.abs(Math.sin(a * 4.5)),
  copier: (x, y) => x < .42 + y * .12,
  pane: (x, y) => { const c = Math.cos(.16), s = Math.sin(.16), u = (x * WIDE * c + y * s) / WIDE, v = y * c - x * WIDE * s; return Math.abs(u) < .58 && Math.abs(v) < .74; },
  squares: (x, y) => { const q = .25, i = (Math.floor(x * WIDE / q) + .5) * q, j = (Math.floor(y / q) + .5) * q; return Math.hypot(i, j) < .86; },
  ripple: (_x, _y, r) => r < .92,
  rays: (_x, _y, r, a) => r < .3 + .7 * Math.abs(Math.cos(a * 4)) ** 1.6,
  cracks: (_x, _y, r, a) => r < .5 + .6 * between(a, 11, 5),
  lattice: (x, y) => Math.abs(x) + Math.abs(y) < .97,
  cloth: (x, y) => y < .5 + .15 * Math.sin(x * 6.5 + 1),
  line: (_x, y) => Math.abs(y) < .24,
  sleeve: (x, y, _r, a) => Math.max(Math.abs(x) * WIDE, Math.abs(y)) < .84 + .10 * between(a, 40, 21),
};
const ray = (in_: Inside | null): string => {
  const out: string[] = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), edge = 1 / Math.max(Math.abs(c), Math.abs(s)); let k = edge;
    if (in_) for (k = 0; k < edge; k += .002) { const x = c * k, y = s * k, b = Math.atan2(y, x * WIDE); if (k && !in_(x, y, Math.hypot(x * WIDE, y), b < 0 ? b + 2 * Math.PI : b)) break; }
    k = Math.min(k, edge); const at = (v: number) => +Math.min(100, Math.max(0, 50 + v * k * 50)).toFixed(1); out.push(`${at(c)}% ${at(s)}%`);
  }
  return `polygon(${out.join(", ")})`;
};
export const FULL = ray(null);
const made = new Map<Shape, string>();
export function outline(shape: Shape): string { let p = made.get(shape); if (!p) made.set(shape, p = ray(HOLES[shape])); return p; }
