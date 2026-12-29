/**
 * What the voice does to the world. Every word is a push: it lands, it may be held, it may be one of a run of quick
 * ones. A world never asks what was said, only how. The few that mean something are written down as moves: at this
 * second, this much of this. All of it is worked out beforehand, so a seek lands on it.
 */
import type { Phrase, Word } from "./words";

export interface Push {
  /** 1 as a word lands, gone in a third of a second. Stronger for a word said louder. */ hit: number; /** Seconds since it landed. */ age: number;
  /** 0 to 1 while a long word is being held. */ held: number; /** 0 to 1 in a run of quick ones, a little more with each. */ rush: number;
  /** 0 to 1 when the music itself stops. */ hush: number; /** How many words so far. */ n: number; /** Which way this one pushes: -1 to 1. */ side: number; loud: number;
}
export const STILL: Push = { hit: 0, age: 99, held: 0, rush: 0, hush: 0, n: 0, side: 0, loud: 0 };

const HOLD = .62, QUICK = .24, HZ = 50, clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)), ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
/** Always the same for the same word, and never twice running on the same side. */
const sideOf = (i: number) => (i % 2 ? 1 : -1) * (.55 + .45 * Math.abs(Math.sin(i * 12.9898)));

interface Said { t: number; for: number; loud: number; run: number; /** When the run it is in is over. */ over: number }
export class Drive {
  private said: Said[]; private clock: Float64Array; private quiet: (t: number) => number;
  /** `quiet`: 0 to 1, how silent the recording is at a second. */
  constructor(phrases: readonly Phrase[], duration: number, quiet: (t: number) => number = () => 0) {
    const all: Word[] = phrases.flatMap((p) => [...p.words, ...p.aside]).sort((a, b) => a.t - b.t); this.quiet = quiet; let run = 0;
    this.said = all.map((w, i) => { const gap = i ? w.t - all[i - 1].t : 9; run = gap < QUICK ? run + 1 : 0; return { t: w.t, for: w.for, loud: w.loud, run, over: 0 }; });
    for (let i = this.said.length - 1, end = 0; i >= 0; i--) { const w = this.said[i], next = this.said[i + 1]; if (!next || next.run === 0) end = w.t; w.over = end; }
    const n = Math.max(1, Math.ceil(duration * HZ)); this.clock = new Float64Array(n + 1); for (let i = 0; i < n; i++) this.clock[i + 1] = this.clock[i] + (1 - .96 * quiet((i + .5) / HZ)) / HZ;
  }
  /** Seconds, for things that drift by themselves: it stops when the music does. */
  flow(t: number): number { const x = t * HZ, n = this.clock.length - 1, i = Math.floor(x); return x <= 0 ? t : x >= n ? this.clock[n] + (t - n / HZ) : this.clock[i] + (this.clock[i + 1] - this.clock[i]) * (x - i); }
  /** The words' seconds. */
  get times(): number[] { return this.said.map((w) => w.t); }
  at(t: number): Push {
    const a = this.said; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t <= t) lo = m + 1; else hi = m; } const hush = this.quiet(t); if (!lo) return { ...STILL, hush };
    const w = a[lo - 1], age = t - w.t, before = a[lo - 2], rise = Math.min(1, age / .02), kick = (x: Said) => (.45 + .55 * x.loud) * Math.exp(-(t - x.t) * 9.5);
    const long = w.for > HOLD ? ease((age - .22) / .45) * (1 - ease((age - w.for) / .35)) * clamp(.55 + .3 * (w.for - HOLD) + .3 * w.loud) : 0;
    let rush = clamp(w.run / 7) * (1 - ease((t - w.over) / .6)); if (!w.run && before?.run) rush = Math.max(rush, clamp(before.run / 7) * (1 - ease((t - before.over) / .6)));
    return { hit: Math.max(kick(w) * rise, before ? kick(before) * (1 - rise) : 0), age, held: long, rush, hush, n: lo, side: sideOf(lo), loud: w.loud };
  }
}

/** One word that means something: from `t` (a second of the story, near enough), so much more of these things. */
export interface Move { t: number; set: Record<string, number>; /** Seconds to come, to stay and to go. */ in?: number; hold?: number; out?: number; /** Stay where it is written, and don't look for a word. */ still?: boolean }
const REACH = .7;
export class Moves {
  private list: (Move & { in: number; end: number; out: number })[];
  /** `words`: seconds of the story that words land on. */
  constructor(moves: readonly Move[], words: readonly number[]) {
    this.list = moves.map((m) => { const near = m.still ? null : words.reduce<number | null>((b, t) => (Math.abs(t - m.t) <= REACH && (b === null || Math.abs(t - m.t) < Math.abs(b - m.t)) ? t : b), null), t = near ?? m.t, rise = m.in ?? .06; return { ...m, t, in: rise, end: t + rise + (m.hold ?? .12), out: m.out ?? .7 }; });
  }
  at(s: number, p: Record<string, number>): void { for (const m of this.list) { if (s < m.t || s > m.end + m.out) continue; const k = ease((s - m.t) / m.in) * (1 - ease((s - m.end) / m.out)); for (const n in m.set) p[n] = (p[n] ?? 0) + m.set[n] * k; } }
}
