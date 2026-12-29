/**
 * The falls between the worlds. Before a song ends the next world's things drift in (`near`), then the hole appears and
 * grows to half the picture (`open`). When the player changes song the new world takes over from exactly there and closes
 * behind you. All of it is counted in seconds of song, so a pause holds you in mid-air.
 */
export const WAKE = "wake";
/** Seconds before the end. */
const HERALDS = 28, HOLE = 14;
/** Seconds of the new song: after a fall that began in the last one, and after a skip. */
const LAND = 6, SKIP = 4.2;
const HALF = .5;

export interface FallState { from: string | null; to: string | null; /** 0 nothing, .5 the change of song, 1 through. */ open: number; near: number }
export interface Moment { /** The player's own name for what is playing: changes when the song does. */ id: string; here: string | null; next: string | null; t: number; left: number }

const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

export class Fall {
  private id: string | null = null; private here: string | null = null; private behind: string | null = null; private open = 0; private near = 0; private start = 0; private span = LAND;

  at(m: Moment): FallState {
    const here = m.here ?? WAKE;
    if (m.id !== this.id) {
      // carried over only if the last world was already open to this one: after a shuffle or a skip somebody else's hole is no use
      this.behind = this.id !== null && this.here !== here && m.t < 5 ? this.here : null; this.start = this.behind && this.open > .02 ? this.open : 0; this.span = this.start > .25 ? LAND : SKIP;
      this.id = m.id; this.here = here;
    }
    if (this.behind) {
      const x = m.t / this.span; if (x < 1) { this.open = this.start + (1 - this.start) * (this.start ? 1 - (1 - clamp(x)) ** 2.2 : smooth(x)); this.near = 1 - clamp(x * 1.6); return { from: this.behind, to: here, open: this.open, near: this.near }; }
      this.behind = null;
    }
    const next = m.next ?? WAKE;
    this.near = next === here || m.left > HERALDS ? 0 : smooth((HERALDS - m.left) / 16); this.open = next === here || m.left > HOLE ? 0 : HALF * clamp((HOLE - m.left) / HOLE) ** 2.2;
    return { from: here, to: this.near > 0 ? next : null, open: this.open, near: this.near };
  }
}
