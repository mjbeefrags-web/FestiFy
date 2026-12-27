/**
 * What looks out of the black hole: one eye that opens and looks round, becomes two, stares, and takes you.
 * Every step begins on a beat. Pure; psyche.ts draws it, festival.ts puts the two eyes on whoever is staring.
 */
export interface Gaze {
  /** 0..1 the one eye has opened. */ open: number; /** 0..1 how far it has become two. */ part: number; /** 0..1 how far the two have taken everything. */ into: number;
  /** -1..1 where it is looking, across; 0 is at you. */ look: number; /** 0 shut .. 1 wide open. */ lid: number;
}
const ease = (a: number, b: number, v: number) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
/** The moments of it, 0..1 of the way, each moved to the nearest beat (half a beat when it is short). */
function steps(beats: number) { const grid = beats < 8 ? 2 : 1, at = (f: number) => Math.round(f * beats * grid) / grid / beats; return { open: at(0.1), wide: at(0.3), part: at(0.45), two: at(0.6), into: at(0.88) }; }

/** `u` 0..1 from the hole opening to the drop, `beats` long. */
export function gaze(u: number, beats: number): Gaze {
  const s = steps(beats), b = u * beats, open = ease(s.open, s.wide, u), part = ease(s.part, s.two, u), k = Math.floor(b), to = (n: number) => (n % 2 ? 0.75 : -0.75) * (0.7 + 0.3 * Math.sin(n * 2.4));
  const glance = to(k - 1) + (to(k) - to(k - 1)) * ease(0, 0.18, b - k), wink = Math.abs(b - (s.two + (s.into - s.two) * 0.5) * beats) / 0.22;
  return { open, part, into: ease(s.into, 1, u), look: glance * Math.max(0, 1 - part / 0.9) || 0, lid: wink < 1 && part >= 1 ? ease(0.25, 1, wink) : open };
}
/** From here to the drop whoever is on stage has stopped, and stares. */
export const watched = (u: number, beats: number): boolean => u >= steps(beats).part && u < 1;
