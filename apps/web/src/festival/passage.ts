/**
 * Through the black hole: it takes you, you are inside the music for four bars, and it puts you down in the crowd
 * with your head somewhere else and everybody jumping. `t` is seconds since it closed over you. Pure.
 */
export interface Passage { /** 0..1 inside the visuals. */ world: number; /** Beats travelled in there. */ deep: number; /** 0..1 how strange everything still looks. */ high: number; /** 0..1 your own hand, up at your mouth. */ hand: number; /** You are back, standing among them. */ back: boolean }
/** Beats inside, and beats until it has worn off. */
export const INSIDE = 16, HAZE = 48;
const ease = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); }, held = (b: number, a: number, z: number) => ease((b - a) / 2) * (1 - ease((b - z) / 2));

export function passage(t: number, beat: number): Passage {
  const b = t / beat; if (t < 0 || b >= INSIDE + HAZE) return { world: 0, deep: 0, high: 0, hand: 0, back: false };
  if (b < INSIDE) return { world: 1, deep: b, high: 1, hand: 0, back: false };
  const o = b - INSIDE; return { world: 1 - ease(o / 1.5), deep: b, high: 1 - ease((o - 6) / (HAZE - 6)), hand: Math.max(held(o, 2, 9), held(o, 22, 29)), back: true };
}
