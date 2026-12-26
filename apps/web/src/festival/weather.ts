/** What is in the air for an artist: a few particles at a time, all over the field, for as long as their song plays. Two artists: two kinds of weather, taking turns. */
import type { Weather } from "../show/figures";
import type { Spawn } from "./particles";

type Make = (r: () => number, beat: number) => Partial<Spawn> & Pick<Spawn, "r" | "g" | "b" | "life" | "size">;
const wide = (r: () => number) => ({ x: (r() - 0.5) * 58, z: -4 + r() * 56 });
const KIND: Record<Weather, { /** How many a second. */ rate: number; make: Make }> = {
  embers: { rate: 46, make: (r) => ({ ...wide(r), y: 0.4 + r() * 3, vx: (r() - 0.5) * 1.4, vy: 1.4 + r() * 2.2, vz: (r() - 0.5) * 1.2, r: 1.1, g: 0.32 + r() * 0.2, b: 0.05, life: 3 + r() * 3, size: 0.05 + r() * 0.07, gravity: 0.12, drag: 0.25, flicker: true }) },
  smoke: { rate: 5, make: (r) => ({ ...wide(r), y: 0.4 + r(), vx: 0.5, vy: 0.35 + r() * 0.3, vz: 0, r: 0.022, g: 0.022, b: 0.026, life: 6, size: 1.2, gravity: 0.02, drag: 0.4, grow: 1.3 }) },
  rain: { rate: 190, make: (r) => ({ ...wide(r), y: 22 + r() * 8, vx: -1.2, vy: -20 - r() * 5, vz: 0.6, r: 0.16, g: 0.22, b: 0.42, life: 1.4, size: 0.055, gravity: -4, drag: 0 }) },
  ash: { rate: 30, make: (r) => ({ ...wide(r), y: 14 + r() * 8, vx: (r() - 0.5) * 0.8, vy: -0.9 - r() * 0.7, vz: (r() - 0.5) * 0.8, r: 0.35, g: 0.36, b: 0.42, life: 9, size: 0.06 + r() * 0.05, gravity: 0, drag: 0.1 }) },
  gold: { rate: 34, make: (r) => ({ ...wide(r), y: 16 + r() * 8, vx: (r() - 0.5) * 0.9, vy: -1.4 - r(), vz: (r() - 0.5) * 0.9, r: 1, g: 0.66, b: 0.16, life: 8, size: 0.06 + r() * 0.05, gravity: 0, drag: 0.1, flicker: true }) },
  petals: { rate: 30, make: (r) => ({ ...wide(r), y: 14 + r() * 8, vx: 0.8 + r() * 0.8, vy: -1 - r() * 0.7, vz: (r() - 0.5) * 1.4, r: 0.85, g: 0.24 + r() * 0.2, b: 0.42, life: 9, size: 0.11 + r() * 0.07, gravity: 0, drag: 0.08 }) },
  fireflies: { rate: 16, make: (r) => ({ ...wide(r), y: 1.5 + r() * 6, vx: (r() - 0.5) * 1.2, vy: (r() - 0.4) * 0.8, vz: (r() - 0.5) * 1.2, r: 0.8, g: 0.95, b: 0.35, life: 4 + r() * 3, size: 0.09, gravity: 0, drag: 0.1, flicker: true }) },
  acid: { rate: 24, make: (r) => ({ ...wide(r), y: 15 + r() * 8, vx: 0, vy: -1.5 - r() * 3, vz: 0, r: 0.35, g: 1, b: 0.06, life: 5, size: 0.10 + r() * 0.08, gravity: -1, drag: 0.4 }) },
  sand: { rate: 50, make: (r) => ({ ...wide(r), y: 0.5 + r() * 9, vx: 4 + r() * 3, vy: (r() - 0.4) * 0.8, vz: (r() - 0.5) * 1.2, r: 0.55, g: 0.38, b: 0.18, life: 4, size: 0.045 + r() * 0.04, gravity: 0.02, drag: 0.1 }) },
  snow: { rate: 80, make: (r) => ({ ...wide(r), y: 16 + r() * 8, vx: (r() - 0.5) * 1.6, vy: -1.6 - r(), vz: (r() - 0.5) * 1.2, r: 0.7, g: 0.76, b: 0.85, life: 9, size: 0.06 + r() * 0.05, gravity: 0, drag: 0.05 }) },
  sparks: { rate: 30, make: (r, beat) => ({ x: (r() < 0.5 ? -1 : 1) * (9 + r() * 12), z: -2 + r() * 4, y: 12 + r() * 8, vx: (r() - 0.5) * 5, vy: 1 + r() * 3 * (1 - (beat % 1)), vz: 1 + r() * 4, r: 1.1, g: 0.62, b: 0.28, life: 1.4 + r(), size: 0.06, gravity: -6, drag: 0.3, flicker: true }) },
};

export class Air {
  private owed = 0;
  /** How loud it is (0..1) decides how much of it there is. */
  update(dt: number, kinds: readonly Weather[], beat: number, loud: number, spawn: (p: Spawn) => void): void {
    if (!kinds.length) return; const k = KIND[kinds[Math.floor(beat / 32) % kinds.length] ?? kinds[0]]; this.owed = Math.min(40, this.owed + dt * k.rate * (0.35 + loud * 0.9));
    for (; this.owed >= 1; this.owed--) spawn({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ...k.make(Math.random, beat) });
  }
}
