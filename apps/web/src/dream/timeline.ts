/** A song's written timeline: which moment of the story this is, and how much of everything there is in it. No clock, no memory. */
import type { ShowScript } from "../festival/analysis/analyze";
import type { DreamCue } from "./types";

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (6 * x - 15) + 10));
interface Key { t: number; over: number; from: number; to: number }
const value = (k: Key, t: number) => k.from + (k.to - k.from) * (k.over > 0 ? ease((t - k.t) / k.over) : t >= k.t ? 1 : 0);

export class Timeline {
  private lines: Record<string, Key[]> = {};
  constructor(readonly cues: readonly DreamCue[]) {
    for (const c of cues) for (const [k, to] of Object.entries(c.set)) {
      const line = (this.lines[k] ??= []), last = line.at(-1);
      line.push({ t: c.t, over: last ? c.over ?? 2 : 0, from: last ? value(last, c.t) : to, to });
    }
  }
  /** How much of everything, at this second. Pass the same object in again to save making one a frame. */
  at(t: number, out: Record<string, number> = {}): Record<string, number> {
    for (const name in this.lines) { const line = this.lines[name]; let i = line.length - 1; while (i > 0 && line[i].t > t) i--; out[name] = i === 0 ? line[0].to : value(line[i], t); }
    return out;
  }
  private cue(t: number): DreamCue { let i = this.cues.length - 1; while (i > 0 && this.cues[i].t > t) i--; return this.cues[i]; }
  name(t: number): string { return this.cue(t).name; }
  /** Seconds since the moment it is in began. */
  since(t: number): number { return t - this.cue(t).t; }
}

/** How far a cue will move to meet the recording. */
const REACH = 5;
/** Files differ by a second or two at the start. A cue written for a drop goes and finds it. */
export function snap(cues: readonly DreamCue[], script: ShowScript | null): DreamCue[] {
  if (!script) return [...cues];
  const at = { drop: script.drops.map((d) => d.t), section: script.sections.map((s) => s.start) };
  const moved = cues.map((c) => {
    if (!c.on) return c;
    const near = at[c.on].reduce<number | null>((best, t) => (Math.abs(t - c.t) <= REACH && (best === null || Math.abs(t - c.t) < Math.abs(best - c.t)) ? t : best), null);
    return near === null ? c : { ...c, t: near };
  });
  return moved.sort((a, b) => a.t - b.t);
}

/** The whole story in a recording of another length: a thirty-second preview, a slowed one. A second or two is just silence at the ends. */
export function fit(cues: readonly DreamCue[], written: number, actual: number): DreamCue[] {
  const k = actual / written; return !Number.isFinite(k) || k <= 0 || Math.abs(k - 1) < .1 ? [...cues] : cues.map((c) => ({ ...c, t: c.t * k, over: (c.over ?? 2) * k }));
}
