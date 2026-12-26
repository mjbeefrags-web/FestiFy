/** Which buildings are down, and for how long. Each has a clock: -1 is standing; it runs forwards while the pieces fall, stops when they have, and later runs backwards, as if somebody had wound the film back. Pure. */
export type At = [number, number, number];
export class Wreck {
  /** Seconds it lies there, and how long the fall takes. */
  static readonly LIES = 11; static readonly FALL = 5;
  readonly age: Float32Array; readonly at: At[]; private since: Float32Array;
  constructor(n: number) { this.age = new Float32Array(n).fill(-1); this.at = Array.from({ length: n }, () => [0, 0, 0]); this.since = new Float32Array(n); }
  hit(i: number, at: At): void { if (this.age[i] < 0) { this.at[i] = at; this.age[i] = 0; } this.since[i] = 0; }
  step(dt: number): void {
    this.age.forEach((a, i) => { if (a < 0) return; this.since[i] += dt; const back = this.since[i] > Wreck.LIES, next = back ? a - dt * 1.6 : Math.min(Wreck.FALL, a + dt); this.age[i] = next <= 0 && back ? -1 : next; });
  }
  clear(): void { this.age.fill(-1); }
}
