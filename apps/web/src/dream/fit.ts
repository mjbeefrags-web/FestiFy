/**
 * Which measured line is which line of the service's lyrics, and whose clock to believe.
 *
 * The same recording has more than one set of lyrics out there, and some of them are timed badly: one of 90210's runs over
 * two seconds late by the end. So the lines are laid along the measured ones in order, by how many words they have and
 * roughly when they come, and then the measured second counts. Only when every line is off by the same amount is it the
 * recording that is different (a longer silence at the start), and then everything moves along by that much.
 */
import type { Times } from "./words";

export interface Fitted { /** The second this line starts. */ time: number; /** Its words, or null when nobody measured them. */ words: { t: number; for: number; loud: number }[] | null }

/** The furthest a line may be from its measurement, what leaving out a difference of a word or so is worth, and from when a steady difference is the recording's. */
const FAR = 4.5, NEAR = .3, CUT = .8, STEADY = .3;
const share = (a: number[], part: number): number => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * part))] : 0; };

export function fit(lines: readonly { time: number }[], counts: readonly number[], times: Times | null | undefined): Fitted[] {
  const rows = times ?? [], n = lines.length, m = rows.length, size = rows.map((r) => (r.length - 1) / 3);
  const worth = (i: number, k: number): number => {
    const off = Math.abs(lines[i].time - rows[k][0]), a = counts[i], b = size[k]; if (off > FAR || !a || !b) return 0;
    const same = a === b ? 1 : Math.min(a, b) > 3 && Math.abs(a - b) <= Math.max(a, b) * .25 ? NEAR : 0; return same && same * (1.05 - off / FAR * .5);
  };
  // the best way to lay one along the other without ever crossing
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let k = m - 1; k >= 0; k--) { const w = worth(i, k); best[i][k] = Math.max(best[i + 1][k], best[i][k + 1], w ? w + best[i + 1][k + 1] : 0); }
  const of = new Array<number>(n).fill(-1); for (let i = 0, k = 0; i < n && k < m;) { const w = worth(i, k); if (w && best[i][k] === w + best[i + 1][k + 1]) of[i++] = k++; else if (best[i][k] === best[i + 1][k]) i++; else k++; }

  const off = of.flatMap((k, i) => k >= 0 && size[k] === counts[i] ? [lines[i].time - rows[k][0]] : []), typical = share(off, .5), spread = share(off.map((x) => Math.abs(x - typical)), .85);
  const cut = off.length >= 6 && Math.abs(typical) >= CUT && spread <= STEADY ? typical : 0;
  return lines.map((line, i) => {
    const k = of[i];
    if (k < 0) { // as late as the lines on either side of it
      let a = i - 1, b = i + 1; while (a >= 0 && of[a] < 0) a--; while (b < n && of[b] < 0) b++;
      const late = [a, b].filter((x) => x >= 0 && x < n).map((x) => lines[x].time - rows[of[x]][0] - cut); return { time: line.time - (late.length ? late.reduce((p, x) => p + x, 0) / late.length : 0), words: null };
    }
    const r = rows[k], from = r[0] + cut, z = size[k], c = counts[i];
    // a word more or less than was measured: the same stretch of singing, shared out again
    const at = (x: number, d: number) => { const j = Math.min(z - 1, Math.floor(x)), e = Math.min(z - 1, j + 1); return r[1 + j * 3 + d] + (r[1 + e * 3 + d] - r[1 + j * 3 + d]) * (x - j); };
    return { time: from, words: Array.from({ length: c }, (_, w) => { const x = c === z ? w : w * (z - 1) / Math.max(1, c - 1); return { t: from + at(x, 0), for: at(x, 1) * Math.min(1, z / c), loud: at(x, 2) / 100 }; }) };
  });
}
