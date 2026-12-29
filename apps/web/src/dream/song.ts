/**
 * A song as a map, not as a stream: everything a world needs to know about any second of it, worked out beforehand from
 * the station's analysis. Nothing here remembers what it was asked last, so pausing, seeking and coming back all land on
 * exactly the same picture.
 */
import type { ShowScript } from "../festival/analysis/analyze";
import { STILL } from "./drive";
import type { Hear } from "./types";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** The middle of a window, not the end of one: the picture doesn't lag behind what it is following. */
function smooth(a: readonly number[], half: number): Float32Array<ArrayBuffer> {
  const n = a.length, sum = new Float64Array(n + 1), out = new Float32Array(n); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + a[i];
  for (let i = 0; i < n; i++) { const lo = Math.max(0, i - half), hi = Math.min(n, i + half + 1); out[i] = (sum[hi] - sum[lo]) / (hi - lo); }
  return out;
}
/** Between the song's own quiet and its own loud, so that a quiet record moves as much as a loud one. */
function level(a: Float32Array<ArrayBuffer>, lo = .06, hi = .96): Float32Array<ArrayBuffer> {
  const s = Float32Array.from(a).sort(), low = s[Math.floor(s.length * lo)] ?? 0, top = s[Math.floor((s.length - 1) * hi)] ?? 1, span = Math.max(24, top - low); return a.map((v) => clamp((v - low) / span));
}
/** The last entry at or before t, or -1. */
export function before(a: readonly number[], t: number): number { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= t) lo = m + 1; else hi = m; } return lo - 1; }

/** How fast you travel in silence, and how much more when it is loud. */
const DRIFT = .45, PUSH = 1.25;

export class SongMap {
  readonly duration: number; readonly bpm: number;
  private fps = 20; private energy = new Float32Array(1); private bass = new Float32Array(1); private high = new Float32Array(1); private voice = new Float32Array(1); private hit = new Float32Array(1); private loud = new Float32Array(1); private go = new Float64Array(2);

  constructor(readonly script: ShowScript | null, duration?: number, bpm?: number) {
    this.duration = script?.duration ?? (duration && Number.isFinite(duration) ? duration : 240); this.bpm = script?.bpm ?? bpm ?? 90;
    if (!script) return;
    const { fps, energy, bass, treble, vocal } = script.env, s = (sec: number) => Math.max(1, Math.round(sec * fps)); this.fps = fps;
    this.energy = level(smooth(energy, s(.7))); this.bass = level(smooth(bass, s(.16))); this.high = level(smooth(treble, s(.09))); this.voice = level(smooth(vocal, s(.3))); this.hit = level(smooth(bass, 1)); this.loud = level(smooth(energy, s(.09)));
    this.go = new Float64Array(energy.length + 1); for (let i = 0; i < energy.length; i++) this.go[i + 1] = this.go[i] + (DRIFT + PUSH * this.energy[i]) / fps;
  }

  private read(a: Float32Array, t: number): number {
    const x = t * this.fps, i = Math.floor(x); if (x < 0 || i >= a.length) return 0;
    const f = x - i; return a[i] * (1 - f) + a[Math.min(a.length - 1, i + 1)] * f;
  }

  /** 0 to 1: how near to silence the recording itself is. */
  quiet(t: number): number { if (!this.script || t < 1.5 || t > this.duration - 3) return 0; const x = clamp((.10 - this.read(this.loud, t)) / .07); return x * x * (3 - 2 * x); }

  at(t: number): Hear {
    const s = this.script;
    if (!s) {
      const b = t * this.bpm / 60, beat = Math.floor(b), phase = b - beat, inside = t >= 0 && t <= this.duration ? 1 : 0;
      return { t, known: false, energy: .5 * inside, bass: .4 * inside, high: .3 * inside, voice: .4 * inside, kick: .55 * Math.exp(-phase * 5) * inside, beat, beatPhase: phase, bar: Math.floor(beat / 4), barPhase: b / 4 - Math.floor(b / 4), go: t * (DRIFT + PUSH * .5), word: STILL };
    }
    const i = before(s.beats, t), from = s.beats[i], to = s.beats[i + 1], gap = 60 / this.bpm;
    const phase = i < 0 || from === undefined ? 0 : clamp((t - from) / ((to ?? from + gap) - from)), j = before(s.downbeats, t), a = s.downbeats[j], b = s.downbeats[j + 1] ?? (a ?? 0) + gap * 4;
    // the weight of a beat is whatever bass comes just after it
    const weight = i < 0 || t > this.duration ? 0 : clamp(Math.max(this.read(this.hit, from), this.read(this.hit, from + .06), this.read(this.hit, from + .12)));
    const n = this.go.length - 1, x = t * this.fps, k = Math.floor(x), go = x < 0 ? t * DRIFT : x >= n ? this.go[n] + (t - n / this.fps) * DRIFT : this.go[k] + (this.go[k + 1] - this.go[k]) * (x - k);
    return { t, known: true, energy: this.read(this.energy, t), bass: this.read(this.bass, t), high: this.read(this.high, t), voice: this.read(this.voice, t), kick: weight * Math.exp(-Math.max(0, t - (from ?? 0)) * 5.2), beat: i, beatPhase: phase, bar: j, barPhase: a === undefined ? 0 : clamp((t - a) / (b - a)), go, word: STILL };
  }
}
