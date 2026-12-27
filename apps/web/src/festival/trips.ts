/**
 * Tripping out: something on the stage opens, you go through it into the visuals, and you are back on the first beat of a bar.
 * Five ways in, four places in there. Only when somebody asks for it. Pure; psyche.ts draws it. (The black hole before a drop is its own thing: hole.ts, passage.ts.)
 */
/** Through somebody's eyes, through the big screen, through the smoke, everything running down the picture, or the picture breaking on the beat. */
export const DOORS = ["eyes", "screen", "smoke", "melt", "shatter"] as const;
/** A tunnel lined with the screens, a turning kaleidoscope, the stage falling into itself for ever, oil on water. */
export const WORLDS = ["tunnel", "mandala", "echo", "liquid"] as const;
export type Door = (typeof DOORS)[number];
export type World = (typeof WORLDS)[number];
export interface Trip { door: Door; world: World; /** From the first crack to being back. */ beats: number }

export interface Journey { /** 0..1 how much of the picture is the other place. */ mask: number; /** Beats travelled. */ deep: number; /** 1..0 how strange everything still looks once you are back. */ after: number; on: boolean }
const HAZE = 8, clamp = (v: number) => Math.max(0, Math.min(1, v));
/** `b` beats after it began. It opens with a push on every beat, and is pulled shut so that the last of it goes as the bar turns over. */
export function journey(b: number, beats: number): Journey {
  if (b < 0 || b >= beats + HAZE) return { mask: 0, deep: Math.max(0, Math.min(b, beats)), after: 0, on: false };
  if (b >= beats) return { mask: 0, deep: beats, after: 1 - (b - beats) / HAZE, on: true };
  const long = beats >= 12, open = long ? 4 : 2, shut = long ? 2 : 1.5, f = b - Math.floor(b), way = b >= open ? 1 : (Math.floor(b) + 1 - (1 - f) ** 3) / open;
  return { mask: Math.min(way, 1 - clamp((b - (beats - shut)) / shut) ** 2), deep: b, after: 0, on: true };
}
