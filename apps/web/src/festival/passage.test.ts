import { describe, expect, it } from "vitest";
import { HAZE, INSIDE, passage } from "./passage";

const beats = 60 / 140;
describe("through the black hole", () => {
  it("nothing before, nothing when it has all worn off", () => { for (const t of [-1, INSIDE * beats + HAZE * beats + 0.01]) expect(passage(t, beats)).toEqual({ world: 0, deep: 0, high: 0, hand: 0, back: false }); });
  it("is all the way inside at once, and deeper every beat", () => { expect(passage(0.01, beats).world).toBe(1); expect(passage(beats * 2, beats).deep).toBeLessThan(passage(beats * 9, beats).deep); });
  it("comes out exactly on a bar", () => { expect(INSIDE % 4).toBe(0); expect(passage(INSIDE * beats - 0.05, beats).back).toBe(false); expect(passage(INSIDE * beats + 0.05, beats).back).toBe(true); });
  it("comes back high, in the crowd, hand up for a pull, and it wears off", () => {
    const at = (b: number) => passage((INSIDE + b) * beats, beats); expect(at(1).high).toBeGreaterThan(0.9); expect(at(HAZE - 2).high).toBeLessThan(0.3); expect(at(1).world).toBeLessThan(0.5); expect(Math.max(...[2, 3, 4, 5, 6, 7, 8].map((b) => at(b).hand))).toBeGreaterThan(0.95); expect(at(HAZE - 1).hand).toBeLessThan(0.05);
  });
  it("never jumps, apart from going in and coming out", () => { let was = passage(0.02, beats); for (let t = 0.03; t < (INSIDE + HAZE) * beats; t += 0.01) { const p = passage(t, beats); for (const k of ["world", "high", "hand"] as const) if (Math.abs(t - INSIDE * beats) > 0.02) expect(Math.abs(p[k] - was[k]), `${k} ${t}`).toBeLessThan(0.12); was = p; } });
});
