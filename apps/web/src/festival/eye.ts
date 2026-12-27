/**
 * Watching has to be worth it at every moment. This looks at the picture that has just been shown, very small, and says two
 * things: how much to open the lens, and whether there is nothing to see. And it knows which views are of a place and not of
 * anybody, so they are never held for long. Pure, no three.js.
 */
import type { ShotId } from "../show/plan";

export interface Picture { /** 0..1, as the eye takes it. */ mean: number; /** How much one patch differs from the next: 0 is a wall. */ detail: number }

/** From patches of light (linear, 0..1), `w` across. */
export function measure(at: (i: number) => number, w: number, h: number): Picture {
  const L = Array.from({ length: w * h }, (_, i) => Math.max(0, at(i)) ** (1 / 2.2)); let sum = 0, diff = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; sum += L[i]; if (x + 1 < w) diff += Math.abs(L[i] - L[i + 1]); if (y + 1 < h) diff += Math.abs(L[i] - L[i + w]); }
  return { mean: sum / (w * h), detail: diff / (2 * w * h - w - h) };
}

/** A picture this bright needs no help. */ const ENOUGH = 0.13, MOST = 2.4, PATIENCE = 0.7;
export class Eye {
  private lift = 1; private dull = 0;
  /** A new shot: give it a chance. */
  cut(): void { this.dull = 0; }
  see(p: Picture, dt: number): { /** Times more light. */ lift: number; /** There is nothing to look at, and there hasn't been for a while. */ bored: boolean } {
    const raw = p.mean / this.lift ** (1 / 2.2), want = Math.max(1, Math.min(MOST, (ENOUGH / Math.max(0.01, raw)) ** 2.2)); // what it would be if the lens had never been touched
    this.lift += (want - this.lift) * (1 - Math.exp(-dt / (want > this.lift ? 2.7 : 0.25))); if (Math.abs(this.lift - 1) < 0.004) this.lift = 1;
    this.dull = p.detail < 0.014 || p.mean < 0.03 ? this.dull + dt : 0;
    return { lift: this.lift, bored: this.dull > PATIENCE };
  }
}

/** Views of the whole place. */
export const STILLS: readonly ShotId[] = ["foh", "wide", "cable", "drone", "heli", "truss", "flyover", "reveal", "skim", "side", "behind", "crowd"];
/** Views of somebody. */
export const SUBJECTS: readonly ShotId[] = ["stage", "crew", "mosh", "close", "toys", "orbit", "faces", "rail"];
/** Seconds before a view of a place has been seen. */
export const HOLD_WIDE = 4;
/** Who to turn to once a view has been held long enough. null: stay. */
export function turnTo(shot: ShotId, since: number, n: number, o: { /** Nobody is on the stage. */ hidden?: boolean; /** There is a pit open. */ pit?: boolean }): ShotId | null {
  if (since < HOLD_WIDE || !STILLS.includes(shot)) return null; const can = SUBJECTS.filter((s) => (s !== "mosh" || o.pit) && (!o.hidden || ["crew", "faces", "toys", "mosh"].includes(s)));
  return can[((n % can.length) + can.length) % can.length];
}
