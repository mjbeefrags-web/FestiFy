import { expect, test } from "vitest";
import { FULL, outline } from "./outline";
import { SHAPES } from "./types";

const points = (p: string) => p.slice(8, -1).split(",").map((x) => x.trim().split(" ").map(parseFloat));
test("every hole can open into the whole picture: as many corners as it has, and none outside", () => {
  for (const s of SHAPES) {
    const p = points(outline(s)); expect(p.length, s).toBe(points(FULL).length);
    for (const [x, y] of p) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(100); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(100); }
  }
});
test("no two holes are alike", () => { expect(new Set(SHAPES.map(outline)).size).toBe(SHAPES.length); });
test("open all the way, it has square corners", () => { const p = points(FULL).map((x) => x.join()); for (const c of ["0,0", "100,0", "0,100", "100,100"]) expect(p).toContain(c); });
