/**
 * The player says what time it is, but some browsers only say so 25 times a second, which looks like a stutter. This
 * runs on with the frames and keeps leaning toward what the player says. The player is always right: when it is held,
 * or has jumped, this is there at once.
 */
const JUMP = .22, LEAN = 2;
export class Clock {
  private now: number | null = null;
  tick(player: number, dt: number, playing: boolean, rate: number): number {
    if (this.now === null || !playing) return (this.now = player);
    const guess = this.now + dt * rate, off = player - guess;
    return (this.now = Math.abs(off) > JUMP ? player : guess + off * (1 - Math.exp(-LEAN * dt)));
  }
}
