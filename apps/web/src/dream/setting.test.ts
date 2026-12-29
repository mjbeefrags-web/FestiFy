import { describe, expect, it } from "vitest";
import { rowsOf, set, type Ruler } from "./setting";

const r: Ruler = { wide: (cut) => [.35, .7, 1.05][cut], kern: () => 0 }, words = "the hills are only as tall as a hand".split(" ").map((text, i) => ({ text, t: i, long: 1, for: .2, loud: .5 }));
const width = (l: ReturnType<typeof set>["letters"]) => { const lo = Math.min(...l.map((a) => a.x - r.wide(a.cut, a.c) * a.s / 2)), hi = Math.max(...l.map((a) => a.x + r.wide(a.cut, a.c) * a.s / 2)); return hi - lo; };
describe("setting a line", () => {
  it("shares the words out evenly, in order, and loses none", () => { const g = rowsOf(words.map((w) => w.text.length), 3); expect(g).toHaveLength(3); expect(g.flat()).toEqual(words.map((_, i) => i)); });
  it("never comes out wider than its block", () => { for (const how of ["poster", "line", "stack", "beat"] as const) for (const a of [.5, 1, 1.8]) expect(width(set(words, how, r, a).letters)).toBeLessThanOrEqual(1.001); });
  it("uses more rows on a tall screen", () => { const rows = (a: number) => new Set(set(words, "poster", r, a).letters.map((l) => l.y.toFixed(4))).size; expect(rows(.5)).toBeGreaterThan(rows(1.8)); });
  it("keeps every letter, with its word's time", () => { const b = set(words, "poster", r, 1.8); expect(b.letters).toHaveLength(words.reduce((n, w) => n + w.text.length, 0)); expect(b.letters.at(-1)!.t).toBe(8); });
  it("stands round its own middle", () => { const b = set(words, "poster", r, 1.8), ys = b.letters.map((l) => l.y); expect(Math.min(...ys)).toBeLessThan(0); expect(Math.max(...ys)).toBeGreaterThan(-.05); });
  it("has nothing to say about nothing", () => { expect(set([], "poster", r, 1.8).letters).toEqual([]); });
});
