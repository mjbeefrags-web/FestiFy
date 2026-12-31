/** The one strong colour a picture gives off, 0 to 1. The room is lit with it and the place behind it is picked by it. */
import { coverAt } from "../lib/cover";

export type Colour = [number, number, number];
/** What a black and white cover gives off. */
export const MOONLIGHT: Colour = [0.6, 0.65, 0.78];
const HUES = 18;

/** From the picture's pixels (RGBA). Strong colours outvote large grey areas. Pure. */
export function vivid(data: Uint8ClampedArray): Colour {
  const bag = Array.from({ length: HUES }, () => [0, 0, 0, 0]);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, top = Math.max(r, g, b), sat = top - Math.min(r, g, b);
    if (sat < 0.1) continue;
    const hue = top === r ? ((g - b) / sat + 6) % 6 : top === g ? (b - r) / sat + 2 : (r - g) / sat + 4;
    const k = bag[Math.floor(hue * (HUES / 6)) % HUES], w = sat * sat * (top + 0.2);
    k[0] += r * w; k[1] += g * w; k[2] += b * w; k[3] += w;
  }
  const best = bag.reduce((a, b) => (b[3] > a[3] ? b : a));
  if (best[3] <= 0.4) return MOONLIGHT;
  const v = [best[0] / best[3], best[1] / best[3], best[2] / best[3]], top = Math.max(...v), low = Math.min(...v);
  return v.map((c) => Math.min(1, ((c - low) / (top - low + 0.001)) * 0.82 + 0.04)) as Colour;
}

const seen = new Map<string, Promise<Colour | null>>();
/** Of a cover. Null when the picture can't be read (another site's, without permission). */
export function colourOf(src: string): Promise<Colour | null> {
  const known = seen.get(src);
  if (known) return known;
  const p = new Promise<Colour | null>((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => done(null);
    img.onload = () => {
      try {
        const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
        c.width = c.height = 32;
        if (!g) return done(null);
        g.drawImage(img, 0, 0, 32, 32);
        done(vivid(g.getImageData(0, 0, 32, 32).data));
      } catch { done(null); }
    };
    img.src = coverAt(src, 96);
  });
  seen.set(src, p);
  return p;
}

export const css = (c: Colour, alpha = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${alpha})`;
