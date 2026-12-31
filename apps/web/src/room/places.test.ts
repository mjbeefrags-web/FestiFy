import { describe, expect, it } from "vitest";
import { stillOf } from "../dream/stills";
import { PLACES, suits } from "./places";
import { vivid } from "./vivid";

const paint = (...colours: [number, number, number][]) => new Uint8ClampedArray(colours.flatMap(([r, g, b]) => Array.from({ length: 512 / colours.length * 2 }, () => [r, g, b, 255]).flat()));

describe("the places behind the app", () => {
  it("has a picture for every one of them", () => {
    for (const p of PLACES) expect(p.src, p.key).toBeTruthy();
    expect(new Set(PLACES.map((p) => p.key)).size).toBe(PLACES.length);
  });
  it("knows both the festival and the dreams", () => {
    expect(PLACES.some((p) => p.kind === "pit")).toBe(true);
    expect(PLACES.filter((p) => p.kind === "dream").every((p) => stillOf(p.key) === p.src)).toBe(true);
  });
  it("goes with the cover: green for green, violet for violet", () => {
    expect(suits([0.1, 0.8, 0.2], []).key).toBe("antidote");
    expect(suits([0.45, 0.05, 0.85], []).key).toBe("impossible");
  });
  it("doesn't show you the same place again until you've been elsewhere", () => {
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { const p = suits([0.9, 0.1, 0.05], seen); expect(seen).not.toContain(p.key); seen.push(p.key); }
  });
  it("still finds one when every place has been seen", () => {
    expect(suits([1, 0, 0], PLACES.map((p) => p.key))).toBeTruthy();
  });
});

describe("the colour a cover gives off", () => {
  it("is the strong colour, not the average of a grey room", () => {
    const [r, g, b] = vivid(paint([60, 60, 62], [200, 30, 40]));
    expect(r).toBeGreaterThan(0.7); expect(g).toBeLessThan(0.3); expect(b).toBeLessThan(0.3);
  });
  it("is moonlight when the cover is black and white", () => {
    const [r, g, b] = vivid(paint([20, 20, 20], [230, 230, 230]));
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.25);
    expect(b).toBeGreaterThan(0.6);
  });
});
