/**
 * Tripping out: something on the stage opens, you go through it into the visuals, and you are back on the first beat of a bar.
 * Five ways in, four places in there. Pure; psyche.ts draws it. (The black hole before a drop is its own thing: hole.ts, passage.ts.)
 */
import type { Section } from "./types";

/** Through somebody's eyes, through the big screen, through the smoke, everything running down the picture, or the picture breaking on the beat. */
export const DOORS = ["eyes", "screen", "smoke", "melt", "shatter"] as const;
/** A tunnel lined with the screens, a turning kaleidoscope, the stage falling into itself for ever, oil on water. */
export const WORLDS = ["tunnel", "mandala", "echo", "liquid"] as const;
export type Door = (typeof DOORS)[number];
export type World = (typeof WORLDS)[number];
export interface Trip { door: Door; world: World; /** From the first crack to being back. */ beats: number }

/** What starts on this bar, if anything. `n` counts the parts of the song, `heat` is how wild whoever is on is, 0..1. */
export function tripFor(section: Section, bar: number, bars: number, n: number, heat: number): Trip | null {
  const k = Math.abs(Math.round(n)), go = (beats: number, second = 0): Trip => ({ door: DOORS[(k * 2 + second) % DOORS.length], world: WORLDS[(k * 3 + second) % WORLDS.length], beats });
  if (section === "verse") return bars >= 8 && bar === bars - 4 ? go(16) : null; // comes back on the first beat of whatever is next
  if (section === "break") return bars >= 6 && bar === 2 ? go(16) : null;
  if (heat < 0.3) return null;
  if (section === "intro") return bars >= 8 && bar === 4 ? go(12) : null;
  if (section === "chorus") return bars >= 12 ? (bar === 8 ? go(12) : null) : bars >= 8 && bar === 4 ? go(8) : null;
  if (section === "build") return bars >= 8 && bar === bars - 6 ? go(12) : null; // the last three bars of it are for building
  if (section === "drop" && bars < 12) return bars >= 8 && bar === bars - 2 ? go(8) : null;
  if (section === "drop") return bars >= 12 && bar === 10 ? go(8) : bars >= 22 && bar === 18 ? go(12, 1) : null;
  return null;
}

export interface Journey { /** 0..1 how much of the picture is the other place. */ mask: number; /** Beats travelled. */ deep: number; /** 1..0 how strange everything still looks once you are back. */ after: number; on: boolean }
const HAZE = 8, clamp = (v: number) => Math.max(0, Math.min(1, v));
/** `b` beats after it began. It opens with a push on every beat, and is pulled shut so that the last of it goes as the bar turns over. */
export function journey(b: number, beats: number): Journey {
  if (b < 0 || b >= beats + HAZE) return { mask: 0, deep: Math.max(0, Math.min(b, beats)), after: 0, on: false };
  if (b >= beats) return { mask: 0, deep: beats, after: 1 - (b - beats) / HAZE, on: true };
  const long = beats >= 12, open = long ? 4 : 2, shut = long ? 2 : 1.5, f = b - Math.floor(b), way = b >= open ? 1 : (Math.floor(b) + 1 - (1 - f) ** 3) / open;
  return { mask: Math.min(way, 1 - clamp((b - (beats - shut)) / shut) ** 2), deep: b, after: 0, on: true };
}
