import { describe, expect, it } from "vitest";
import { Path, warpOf } from "./path";

const p = new Path([{ t: 0, at: [0, 0, 0], to: [0, 0, -10] }, { t: 10, at: [0, 0, -50], to: [0, 0, -80], fov: 40 }, { t: 20, at: [30, 5, -90], to: [60, 0, -90], fov: 70, roll: .2 }, { t: 20.01, cut: true, at: [100, 0, 0], to: [100, 0, -5] }, { t: 30, at: [100, 9, 0], to: [100, 0, -5] }]);
describe("the way through a song", () => {
  it("is where it was written to be", () => { const a = p.at(10); expect(a.at[2]).toBeCloseTo(-50); expect(a.fov).toBeCloseTo(40); expect(p.at(20).at[0]).toBeCloseTo(30); });
  it("is the same place however you got there", () => { const a = p.at(13.37); p.at(2); p.at(29); expect(p.at(13.37)).toEqual(a); });
  it("never jumps, except at a cut", () => { for (let t = 0; t < 30; t += .02) { if (t < 20.01 && t + .02 >= 20.01) continue; const a = p.at(t).at, b = p.at(t + .02).at; expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(.4); } expect(p.at(20.02).at[0]).toBeCloseTo(100, 0); });
  it("stays put before the start and after the end", () => { expect(p.at(-5).at).toEqual(p.at(0).at); expect(p.at(99).at[1]).toBeCloseTo(9); });
});
describe("a recording that isn't quite the one it was written to", () => {
  const w = warpOf([[10, 11], [20, 20.5]]);
  it("puts what was written for a drop on the drop", () => { expect(w(11)).toBeCloseTo(10); expect(w(20.5)).toBeCloseTo(20); });
  it("only ever goes forward", () => { let last = -99; for (let t = -5; t < 40; t += .1) { expect(w(t)).toBeGreaterThan(last); last = w(t); } });
  it("leaves the time alone when there is nothing to go by", () => { expect(warpOf([])(12.3)).toBe(12.3); });
});
