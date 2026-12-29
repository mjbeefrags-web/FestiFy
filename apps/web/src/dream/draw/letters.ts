/** The alphabet, as distances: how far every point is from the edge of a letter, so that one small picture gives sharp letters at any size, with rims and glows and tubes. Cut from the app's own typeface, in three widths, only for the letters a song needs. */
import * as THREE from "three";
import { soon } from "./stage";

/** Thin, plain and wide. The widths are what CSS calls them: 50, 100 and 150 per cent. */
export const CUTS = ["ultra-condensed", "normal", "extra-expanded"] as const;
export interface Glyph { /** Across, in heights of the type. */ wide: number; /** Its little picture: left, bottom, right, top round the pen, and where it is in the big one. */ box: [number, number, number, number]; uv: [number, number, number, number] }
const EM = 84, PAD = 12, W = 2048, TALL = Math.ceil(EM * 1.12) + PAD * 2, BASE = PAD + Math.ceil(EM * .86), FAR = 1e9;

/** Felzenszwalb and Huttenlocher's distance transform, one line. */
function line(f: Float32Array, n: number, d: Float32Array, v: Int16Array, z: Float32Array): void {
  let k = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR;
  for (let q = 1; q < n; q++) { let s = 0; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; }
  for (let q = 0, i = 0; q < n; q++) { while (z[i + 1] < q) i++; const r = v[i]; d[q] = (q - r) * (q - r) + f[r]; }
}
function spread(g: Float32Array, w: number, h: number): void {
  const n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), v = new Int16Array(n), z = new Float32Array(n + 1);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; line(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; line(f, w, d, v, z); for (let x = 0; x < w; x++) g[y * w + x] = d[x]; }
}

export class Letters {
  readonly texture: THREE.DataTexture; private glyphs: Map<string, Glyph>[]; private pairs = new Map<string, number>(); private constructor(texture: THREE.DataTexture, glyphs: Map<string, Glyph>[], private measure: (cut: number, s: string) => number) { this.texture = texture; this.glyphs = glyphs; }
  static async of(text: string, stop: () => boolean = () => false): Promise<Letters | null> {
    const chars = [...new Set(text + "*'")].filter((c) => c.trim()), font = (i: number) => `${[640, 820, 900][i]} ${CUTS[i]} ${EM}px Anybody, Figtree, sans-serif`; await Promise.all(CUTS.map((_, i) => document.fonts.load(font(i), chars.join("")).catch(() => []))); if (stop()) return null;
    const pen = document.createElement("canvas"), rows: { cut: number; c: string; x: number; w: number; wide: number }[][] = [[]]; pen.width = W; pen.height = TALL; const g = pen.getContext("2d", { willReadFrequently: true })!; let x = 0;
    for (let i = 0; i < CUTS.length; i++) { g.font = font(i); for (const c of chars) { const wide = g.measureText(c).width, w = Math.ceil(wide) + PAD * 2; if (x + w > W) { rows.push([]); x = 0; } rows.at(-1)!.push({ cut: i, c, x, w, wide }); x += w; } }
    const H = Math.max(256, 2 ** Math.ceil(Math.log2(rows.length * TALL))), out = new Uint8Array(W * H), glyphs = CUTS.map(() => new Map<string, Glyph>());
    for (const [n, row] of rows.entries()) {
      await soon(); if (stop()) return null; g.clearRect(0, 0, W, TALL); g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; for (const r of row) { g.font = font(r.cut); g.fillText(r.c, r.x + PAD, BASE); }
      const px = g.getImageData(0, 0, W, TALL).data, a = new Float32Array(W * TALL), b = new Float32Array(W * TALL); for (let i = 0; i < a.length; i++) { const v = px[i * 4 + 3] / 255; a[i] = v <= 0 ? FAR : Math.max(0, .5 - v) ** 2; b[i] = v >= 1 ? FAR : Math.max(0, v - .5) ** 2; } spread(a, W, TALL); await soon(); spread(b, W, TALL);
      for (let y = 0; y < TALL; y++) for (let k = 0; k < W; k++) { const i = y * W + k, d = Math.sqrt(b[i]) - Math.sqrt(a[i]); out[(n * TALL + TALL - 1 - y) * W + k] = Math.max(0, Math.min(255, Math.round(127.5 + d / PAD * 127.5))); }
      for (const r of row) glyphs[r.cut].set(r.c, { wide: r.wide / EM, box: [-PAD / EM, (BASE - TALL) / EM, (r.w - PAD) / EM, BASE / EM], uv: [r.x / W, n * TALL / H, (r.x + r.w) / W, (n + 1) * TALL / H] });
    }
    const t = new THREE.DataTexture(out, W, H, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return new Letters(t, glyphs, (cut, s) => { g.font = font(cut); return g.measureText(s).width / EM; });
  }
  glyph(cut: number, c: string): Glyph | undefined { return this.glyphs[cut].get(c); }
  /** How much nearer two letters stand than their widths say. */
  kern(cut: number, a: string, b: string): number { const k = cut + a + b; let v = this.pairs.get(k); if (v === undefined) { v = this.measure(cut, a + b) - (this.glyph(cut, a)?.wide ?? 0) - (this.glyph(cut, b)?.wide ?? 0); this.pairs.set(k, v); } return v; }
  dispose(): void { this.texture.dispose(); }
}
