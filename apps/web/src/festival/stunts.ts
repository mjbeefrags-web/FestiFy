/** What a performer does besides singing: climbs the DJ's desk, runs into the pit, works the front row, throws things to them, loses their head. Pure. */
import type { Section } from "./types";

export type Stunt = "desk" | "pit" | "lip" | "toss" | "shake";
/** What starts on this bar, if anything. `n` counts the parts of the song, so that no two drops go the same way; `heat` is how wild they are, 0..1. */
export function stunt(section: Section, bar: number, n: number, heat: number): Stunt | null {
  const k = Math.abs(Math.round(n)), wild = heat >= 0.6, warm = heat >= 0.3, pick = <T,>(l: readonly T[]) => l[k % l.length];
  if (section === "drop") { if (bar === 2) return wild ? pick(["desk", "pit", "lip"] as const) : warm ? "lip" : null; if (bar === 14) return warm ? pick(["toss", "shake"] as const) : null; if (bar === 24) return wild ? "toss" : null; }
  if (section === "chorus") { if (bar === 3) return warm ? pick(["toss", "lip"] as const) : null; if (bar === 11) return wild ? pick(["shake", "desk"] as const) : null; }
  if (section === "verse" && bar === 5) return warm ? pick(["lip", "shake"] as const) : null;
  if (section === "outro" && bar === 1) return warm ? "shake" : null; // the way it ends
  return null;
}
/** Did what they are throwing leave their hand between these two moments? The arm comes over on every other beat. */
export const released = (was: number, beat: number): boolean => beat > was && beat - was < 1 && Math.floor((beat - 1) / 2) > Math.floor((was - 1) / 2);
