import { describe, expect, it } from "vitest";
import { journey } from "./trips";

describe("there and back", () => {
  for (const beats of [8, 12, 16]) it(`all the way in, and all the way out exactly on the beat, over ${beats}`, () => {
    expect(journey(-0.01, beats)).toMatchObject({ mask: 0, on: false }); expect(journey(0, beats).mask).toBeLessThan(0.01); expect(journey(beats / 2, beats).mask).toBe(1); expect(journey(beats - 0.001, beats).mask).toBeLessThan(0.03); expect(journey(beats, beats).mask).toBe(0);
    expect(journey(beats + 0.1, beats).after).toBeGreaterThan(0.85); expect(journey(beats + 7.9, beats).after).toBeLessThan(0.1); expect(journey(beats + 8.1, beats).on).toBe(false);
  });
  it("opens in steps, a push on every beat, and never jumps", () => {
    const at = (b: number) => journey(b, 16).mask; for (const k of [0, 1, 2, 3]) expect(at(k + 0.4) - at(k)).toBeGreaterThan(2 * (at(k + 0.99) - at(k + 0.6)));
    for (let b = 0; b < 24; b += 1 / 30) { const a = journey(b, 16), c = journey(b + 1 / 30, 16); expect(Math.abs(a.mask - c.mask), `${b}`).toBeLessThan(0.05); expect(c.deep).toBeGreaterThanOrEqual(a.deep); }
  });
});
