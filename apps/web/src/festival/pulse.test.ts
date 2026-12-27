import { describe, expect, it } from "vitest";
import { FOLDS, pulse, travel } from "./pulse";

describe("moving through the visuals with the song", () => {
  it("covers one ring for every beat, exactly", () => { for (let b = 0; b < 40; b++) expect(travel(b)).toBeCloseTo(b, 9); });
  it("goes on the beat and coasts until the next: most of the way in the first third", () => { for (const b of [0, 3, 17]) { expect(travel(b + 0.33) - b).toBeGreaterThan(0.55); expect(travel(b + 0.99) - travel(b + 0.7)).toBeLessThan(0.2); } });
  it("never goes backwards and never jumps", () => { let was = 0; for (let b = 0; b < 16; b += 1 / 60) { const z = travel(b); expect(z).toBeGreaterThanOrEqual(was); expect(z - was).toBeLessThan(0.08); was = z; } });
  it("turns a notch on every beat, one way for a bar and back the next", () => { const at = (b: number) => pulse(b).turn; for (let b = 0; b < 3; b++) expect(at(b + 0.9)).toBeGreaterThan(at(b + 0.01)); for (let b = 4; b < 7; b++) expect(at(b + 0.9)).toBeLessThan(at(b + 0.01)); });
  it("takes another shape on the first beat of every bar, and holds it for all four", () => { for (let bar = 0; bar < 12; bar++) { const n = [0.01, 1, 2, 3.99].map((b) => pulse(bar * 4 + b).fold); expect(new Set(n).size).toBe(1); expect(FOLDS).toContain(n[0]); expect(pulse(bar * 4 + 4).fold).not.toBe(n[0]); } });
  it("answers the second and the fourth beat, where the clap is", () => { const at = (b: number) => pulse(b).clap; expect(at(1.02)).toBeGreaterThan(0.8); expect(at(3.02)).toBeGreaterThan(0.8); expect(at(0.02)).toBe(0); expect(at(2.02)).toBe(0); expect(at(1.8)).toBeLessThan(0.1); });
  it("copes with times before the start", () => { const p = pulse(-3.2); expect(FOLDS).toContain(p.fold); expect(Number.isFinite(p.turn + p.travel + p.clap)).toBe(true); });
});
