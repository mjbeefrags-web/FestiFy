/** The big one throws a water tank over everybody. Where it is, `p` beats into his eight. Pure; the arms are g.hurl in art/festival/moves.py. */
export interface Spot3 { x: number; y: number; z: number }
export interface Tank extends Spot3 { /** Radians it has gone over. */ spin: number; flying: boolean; /** 1, or 0 once it is in pieces. */ size: number }
/** The beat it leaves his hands, and the beat it comes down behind the crowd. */
export const LETS_GO = 4, LANDS_AT = 6.4;
export const BEHIND: Spot3 = { x: -5, y: 1.5, z: 72 };
const HIGH = 9, ease = (a: number, z: number, p: number) => { const u = Math.max(0, Math.min(1, (p - a) / (z - a))); return u * u * (3 - 2 * u); };

export function tankAt(p: number, home: Spot3, hands: Spot3): Tank {
  if (p >= LANDS_AT) return { ...BEHIND, spin: 0, flying: false, size: 0 };
  if (p < LETS_GO) { const k = ease(0.7, 1.7, p), m = (a: number, b: number) => a + (b - a) * k; return { x: m(home.x, hands.x), y: m(home.y, hands.y), z: m(home.z, hands.z), spin: -0.4 * ease(2.8, 3.5, p) * (1 - ease(3.6, LETS_GO, p)), flying: false, size: 1 }; }
  const u = (p - LETS_GO) / (LANDS_AT - LETS_GO), m = (a: number, b: number) => a + (b - a) * u;
  return { x: m(hands.x, BEHIND.x), y: m(hands.y, BEHIND.y) + 4 * HIGH * u * (1 - u), z: m(hands.z, BEHIND.z), spin: u * 9.5, flying: true, size: 1 };
}
