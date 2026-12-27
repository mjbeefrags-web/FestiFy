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

/** The least time between two drawn frames, in ms: 60 a second on a phone, to keep it cool, 120 on a computer. */
export const frameGap = (phone: boolean): number => 1000 / (phone ? 60 : 120) - 2;
