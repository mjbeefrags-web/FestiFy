/** How a line of a song is set: pure sums, no three.js. Rows of words, each row cut to the width of the block, the way a poster is. */
import type { Phrase, Word } from "./words";

export interface Placed { c: string; cut: number; /** Middle of the letter's foot, in units of the block, which is 1 wide. */ x: number; y: number; /** Height of the type. */ s: number; word: number; /** Which letter of the word, of how many. */ k: number; n: number; t: number; long: number; for: number; loud: number; /** How far behind the rest, and turned how much, in units of the block. */ z?: number; a?: number }
export interface Block { letters: Placed[]; tall: number; words: number }
export interface Ruler { wide(cut: number, c: string): number; kern(cut: number, a: string, b: string): number }
/** `helix`: a thread of words winding away from you, to be flown down the middle of. `arc`: bent round a circle. `rush`: each word behind the last, coming at you one after another. */
export type Layout = "poster" | "line" | "stack" | "beat" | "helix" | "arc" | "rush";

const SPACE = .24, LEAD = .92;
const wideOf = (r: Ruler, cut: number, w: string): number => { let x = 0; for (let i = 0; i < w.length; i++) x += r.wide(cut, w[i]) + (i ? r.kern(cut, w[i - 1], w[i]) : 0); return x; };
/** Words into `n` rows, as even as they go. */
export function rowsOf(lengths: readonly number[], n: number): number[][] {
  const out: number[][] = [[]], total = lengths.reduce((a, b) => a + b, 0); let left = total, have = 0;
  lengths.forEach((l, i) => { const rowsLeft = n - out.length + 1, aim = (left + have) / rowsLeft; if (have > 0 && rowsLeft > 1 && have + l / 2 > aim) { out.push([]); have = 0; } out.at(-1)!.push(i); have += l; left -= l; });
  return out;
}

/** Words on a curve: one turn and as much more as they need, sinking away as they go, or once over the top of you. */
function round(words: readonly Word[], how: "helix" | "arc", r: Ruler): Block {
  const letters: Placed[] = [], cut = 1, long = words.reduce((n, w) => n + wideOf(r, cut, w.text), 0) + SPACE * 1.6 * words.length, R = .42, s = how === "arc" ? Math.min(.15, R * 4.4 / long) : Math.min(.13, R * 11 / long); let x = 0; const all = long * s, from = how === "arc" ? Math.PI / 2 + all / R / 2 : Math.PI * .95;
  words.forEach((w, i) => { for (let k = 0; k < w.text.length; k++) { const a = r.wide(cut, w.text[k]) * s, at = from - (x + a / 2) / R; if (k) x += r.kern(cut, w.text[k - 1], w.text[k]) * s; letters.push({ c: w.text[k], cut, x: Math.cos(at) * R, y: Math.sin(at) * R - (how === "arc" ? R * .55 : 0), s, word: i, k, n: w.text.length, t: w.t, long: w.long, for: w.for, loud: w.loud, a: at - Math.PI / 2, z: how === "helix" ? (from - at) * .16 : 0 }); x += a; } x += SPACE * 1.6 * s; });
  return { letters, tall: how === "arc" ? R * 1.5 : R * 2.2, words: words.length };
}

/** `aspect`: how wide a block may be for its height. */
export function set(words: readonly Word[], how: Layout, r: Ruler, aspect: number): Block {
  const letters: Placed[] = []; if (!words.length) return { letters, tall: 0, words: 0 }; if (how === "helix" || how === "arc") return round(words, how, r); const count = words.reduce((n, w) => n + w.text.length + 1, 0);
  const rows = how === "line" ? [words.map((_, i) => i)] : how === "stack" ? words.map((_, i) => [i]) : how === "beat" || how === "rush" ? words.map((_, i) => [i]) : rowsOf(words.map((w) => w.text.length + 1), Math.min(words.length, Math.max(1, Math.round(Math.sqrt(count / (3.4 * Math.max(.7, aspect)))))));
  const most = .62 / rows.length + .10; let top = 0; const heights: number[] = [];
  for (const row of how === "beat" ? rows : rows) {
    // the cut whose letters come out nearest to the height the row wants
    const want = how === "line" ? .11 : Math.min(.36, .8 / Math.max(.8, aspect) / rows.length); let cut = 1, s = 0, best = Infinity;
    for (let c = 0; c < 3; c++) { const w = row.reduce((n, i) => n + wideOf(r, c, words[i].text), 0) + SPACE * (row.length - 1), h = 1 / w, off = Math.abs(Math.log(h / want)); if (off < best) { best = off; cut = c; s = h; } } s = Math.min(s, Math.max(most, .16));
    const w = (row.reduce((n, i) => n + wideOf(r, cut, words[i].text), 0) + SPACE * (row.length - 1)) * s; let x = -w / 2; if (how === "beat" || how === "rush") top = 0; else top -= s * LEAD;
    for (const i of row) { const text = words[i].text; for (let k = 0; k < text.length; k++) { const a = r.wide(cut, text[k]); if (k) x += r.kern(cut, text[k - 1], text[k]) * s; letters.push({ c: text[k], cut, x: x + a * s / 2, y: how === "beat" || how === "rush" ? -s * .36 : top, s, word: i, k, n: text.length, t: words[i].t, long: words[i].long, for: words[i].for, loud: words[i].loud, ...(how === "rush" ? { z: i * .55 } : {}) }); x += a * s; } x += SPACE * s; }
    heights.push(s);
  }
  if (how === "beat" || how === "rush") return { letters, tall: Math.max(...heights), words: words.length };
  const tall = -top, shift = tall / 2 + heights.at(-1)! * .04; for (const l of letters) l.y += shift; return { letters, tall, words: words.length };
}
/** The last thing to happen in a phrase, before it goes. */
export const lastOf = (p: Phrase): number => Math.max(p.words.at(-1)?.t ?? p.t, p.aside.at(-1)?.t ?? p.t);
