import { describe, expect, it } from "vitest";
import { Eye, HOLD_WIDE, measure, STILLS, SUBJECTS, turnTo } from "./eye";

const run = (e: Eye, seconds: number, picture: { mean: number; detail: number }) => { let r = { lift: 1, bored: false }; for (let t = 0; t < seconds; t += 0.1) r = e.see(picture, 0.1); return r; };
const FINE = { mean: 0.25, detail: 0.08 }, DARK = { mean: 0.05, detail: 0.03 }, WALL = { mean: 0.3, detail: 0.004 };

describe("the eye on the picture", () => {
  it("leaves a good picture alone", () => expect(run(new Eye(), 5, FINE)).toEqual({ lift: 1, bored: false }));
  it("opens up when it stays dark, never by more than it should, and closes again when the lights come on", () => { const e = new Eye(), dark = run(e, 5, DARK); expect(dark.lift).toBeGreaterThan(1.6); expect(dark.lift).toBeLessThanOrEqual(2.4); expect(run(e, 1.5, { mean: 0.5, detail: 0.1 }).lift).toBeLessThan(1.1); });
  it("lets the lights go out for a moment without spoiling it", () => expect(run(new Eye(), 0.5, { mean: 0, detail: 0 }).lift).toBeLessThan(1.25));
  it("gets bored with a wall, or with nothing at all, in under a second, but not with one bad frame", () => { expect(run(new Eye(), 0.3, WALL).bored).toBe(false); expect(run(new Eye(), 0.9, WALL).bored).toBe(true); expect(run(new Eye(), 0.9, { mean: 0.01, detail: 0.002 }).bored).toBe(true); });
  it("is interested again the moment there is something", () => { const e = new Eye(); run(e, 2, WALL); expect(e.see(FINE, 0.1).bored).toBe(false); });
  it("starts afresh on a new shot", () => { const e = new Eye(); run(e, 2, WALL); e.cut(); expect(e.see(WALL, 0.1).bored).toBe(false); });
});

describe("what it sees", () => {
  it("is how bright and how busy the little picture is", () => { const flat = measure(() => 0.2, 8, 4), busy = measure((i) => (i % 2 ? 0 : 0.6), 8, 4); expect(flat.detail).toBe(0); expect(flat.mean).toBeCloseTo(0.2 ** (1 / 2.2), 5); expect(busy.detail).toBeGreaterThan(0.2); });
});

describe("a view of the whole place", () => {
  it("is held for a few seconds, and then it is somebody", () => { for (const s of STILLS) { expect(turnTo(s, HOLD_WIDE - 0.1, 3, {})).toBeNull(); expect(SUBJECTS).toContain(turnTo(s, HOLD_WIDE + 0.1, 3, {})); } });
  it("and a shot of somebody is left alone", () => { for (const s of SUBJECTS) expect(turnTo(s, 30, 3, {})).toBeNull(); });
  it("doesn't look for a performer who isn't there, or a pit that isn't", () => { for (let n = 0; n < 30; n++) { expect(["crew", "faces", "toys", "mosh"]).toContain(turnTo("wide", 9, n, { hidden: true, pit: true })); expect(turnTo("wide", 9, n, { pit: false })).not.toBe("mosh"); } });
  it("isn't always the same somebody", () => expect(new Set(Array.from({ length: 12 }, (_, n) => turnTo("drone", 9, n, { pit: true }))).size).toBeGreaterThan(3));
});
