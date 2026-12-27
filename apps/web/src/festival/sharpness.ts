/** How sharp the festival is drawn: softer when frames run slow, sharper again once they recover. */
const FLOOR = 0.6, STEP = 0.85;
const SLOW = 1 / 40, FAST = 1 / 55; // seconds a frame takes
const SOFTEN_AFTER = 90, SHARPEN_AFTER = 480; // frames in a row, near enough

export class Sharpness {
  ratio: number;
  /** Never sharper than this. It comes down when a sharpness we went back to turned out too much. */
  private top: number;
  private slow = 0;
  private fast = 0;
  private retried = false;

  constructor(top: number) { this.ratio = this.top = top; }

  /** One frame that took `dt` seconds. True when the ratio changed. */
  tick(dt: number): boolean {
    this.slow = dt > SLOW ? this.slow + 1 : Math.max(0, this.slow - 1);
    this.fast = dt < FAST ? this.fast + 1 : Math.max(0, this.fast - 4);
    if (this.slow > SOFTEN_AFTER && this.ratio > FLOOR) {
      this.ratio = Math.max(FLOOR, this.ratio * STEP);
      if (this.retried) this.top = this.ratio;
      this.slow = this.fast = 0;
      return true;
    }
    if (this.fast > SHARPEN_AFTER && this.ratio < this.top) {
      this.ratio = Math.min(this.top, this.ratio / STEP);
      this.retried = true;
      this.fast = 0;
      return true;
    }
    return false;
  }
}

/**
 * The least time between two drawn frames, in ms: 60 a second on a phone, to keep it cool, and on a computer every
 * frame its screen shows, up to 165. Screens only take whole steps, so a limit a hair below what one can do halves it:
 * the 120 there used to be here made a 164 Hz screen show 82.
 */
export const frameGap = (phone: boolean): number => phone ? 1000 / 60 - 2 : 1000 / 165 - 1.5;

/** Seconds. Between 144 and 164 frames a second. */
const STEP_GAP = 1 / 120 - 0.002;
/**
 * A few things move one step a frame, whatever the clock says: what a trail leaves behind, the grain, a spark's flicker.
 * On a fast screen they would run at double speed. This says which frames they move on, so that they look the same.
 */
export class Pace {
  private since = 1;
  tick(dt: number): boolean { this.since += dt; if (this.since < STEP_GAP) return false; this.since = 0; return true; }
}
