/** Festi's own places, as pictures: the rooms the app stands in, and the doors into the real ones. No three.js in here. */
import { stillOf } from "../dream/stills";
import type { Colour } from "./vivid";

export interface Place { key: string; title: string; line: string; kind: "pit" | "dream"; src: string; /** The strong colour in the picture, measured once so nothing has to download to know it. */ colour: Colour }

const shots = import.meta.glob<string>("./pit/*.webp", { eager: true, query: "?url", import: "default" });
const pit = (key: string, title: string, line: string, colour: Colour): Place => ({ key, title, line, kind: "pit", src: shots[`./pit/${key}.webp`] ?? "", colour });
const dream = (key: string, title: string, line: string, colour: Colour): Place => ({ key, title, line, kind: "dream", src: stillOf(key), colour });

export const PLACES: readonly Place[] = [
  dream("maria-im-drunk", "Maria I'm Drunk", "Under a neon sea", [0.86, 0.04, 0.26]),
  pit("slam", "The pit", "Where everybody lands", [0.22, 0.04, 0.86]),
  dream("antidote", "Antidote", "A corridor that won't end", [0.04, 0.86, 0.21]),
  dream("3500", "3500", "A skull over red grass", [0.86, 0.04, 0.07]),
  dream("impossible", "Impossible", "A heart in the cloister", [0.46, 0.04, 0.86]),
  pit("jump", "The jump", "Everyone, at once", [0.86, 0.04, 0.7]),
  dream("nightcrawler", "Nightcrawler", "The shop at 4 am", [0.86, 0.18, 0.04]),
  dream("flying-high", "Flying High", "Into the eclipse", [0.86, 0.26, 0.04]),
  dream("90210", "90210", "The tree that burns at night", [0.86, 0.13, 0.04]),
  pit("hole", "The black hole", "It takes the stage with it", [0.86, 0.16, 0.04]),
  dream("wasted", "Wasted", "Pick up the phone", [0.86, 0.19, 0.04]),
  pit("wall", "Hands up", "The whole field of them", [0.86, 0.04, 0.48]),
  dream("ok-alright", "Ok Alright", "Something is watching", [0.86, 0.26, 0.04]),
  dream("never-catch-me", "Never Catch Me", "No brakes", [0.86, 0.14, 0.04]),
  pit("crew", "The crew", "They were here before you", [0.86, 0.04, 0.79]),
  dream("oh-my-dis-side", "Oh My Dis Side", "Falling between towers", [0.86, 0.17, 0.04]),
  dream("apple-pie", "Apple Pie", "Dinner on the moon", [0.86, 0.18, 0.04]),
  dream("pray-4-love", "Pray 4 Love", "Candles for miles", [0.86, 0.15, 0.04]),
  dream("i-can-tell", "I Can Tell", "The vase comes apart", [0.86, 0.22, 0.04]),
  pit("band", "The band", "Loud from up here", [0.86, 0.45, 0.04]),
];
export const placeOf = (key: string): Place => PLACES.find((p) => p.key === key) ?? PLACES[0];

/** The place that goes with this colour, out of the ones you haven't just been in. */
export function suits(colour: Colour, recent: readonly string[]): Place {
  const fresh = PLACES.filter((p) => !recent.includes(p.key)), from = fresh.length ? fresh : PLACES;
  const gap = (p: Place) => Math.hypot(...p.colour.map((v, i) => v - colour[i]));
  return from.reduce((a, b) => (gap(b) < gap(a) ? b : a));
}
