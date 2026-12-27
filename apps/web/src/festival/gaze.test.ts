import { describe, expect, it } from "vitest";
import { gaze, watched } from "./gaze";

const run = (beats: number) => Array.from({ length: 801 }, (_, i) => ({ u: i / 800, ...gaze(i / 800, beats) }));
describe("the eye in the black hole", () => {
  for (const beats of [4, 8, 12, 16]) {
    it(`opens, becomes two, stares, and takes you, in that order, over ${beats} beats`, () => {
      const r = run(beats), when = (f: (g: (typeof r)[number]) => boolean) => r.find(f)!.u;
      expect(r[0]).toMatchObject({ open: 0, part: 0, into: 0 });
      expect(when((g) => g.open > 0.95)).toBeLessThanOrEqual(when((g) => g.part > 0.05));
      expect(when((g) => g.part > 0.99)).toBeLessThanOrEqual(when((g) => g.into > 0.05));
      expect(r.at(-1)).toMatchObject({ part: 1, into: 1 });
    });
    it(`gives you at least a quarter of it to be stared at, over ${beats}`, () => { const still = run(beats).filter((g) => g.part > 0.99 && g.into < 0.02).length / 801; expect(still).toBeGreaterThan(0.24); });
    it(`starts every step of it on a beat, over ${beats}`, () => {
      const r = run(beats), grid = beats < 8 ? 0.5 : 1;
      for (const k of ["open", "part", "into"] as const) { const at = r.findLast((g) => g[k] === 0)!.u * beats; expect(Math.abs(at / grid - Math.round(at / grid)), k).toBeLessThan(0.03); }
    });
    it(`never jumps, except its gaze from one thing to the next, over ${beats}`, () => { let was = run(beats)[0]; for (const g of run(beats)) { for (const k of ["open", "part", "into"] as const) expect(Math.abs(g[k] - was[k]), `${k} ${g.u}`).toBeLessThan(0.05); was = g; } });
  }
  it("looks round at everybody first, and only at you once there are two of them", () => {
    const r = run(16), before = r.filter((g) => g.open > 0.9 && g.part === 0); expect(Math.max(...before.map((g) => g.look))).toBeGreaterThan(0.3); expect(Math.min(...before.map((g) => g.look))).toBeLessThan(-0.3);
    for (const g of r.filter((x) => x.part > 0.99)) expect(g.look).toBe(0);
  });
  it("blinks once, both at the same time, and is wide open when it takes you", () => { const r = run(16), shut = r.filter((g) => g.part > 0.99 && g.lid < 0.2); expect(shut.length).toBeGreaterThan(0); expect(shut.at(-1)!.u - shut[0].u).toBeLessThan(0.05); expect(r.at(-1)!.lid).toBe(1); });
});

describe("who stops to stare", () => {
  it("only from when it becomes two, until the drop", () => { expect(watched(0.2, 16)).toBe(false); expect(watched(0.6, 16)).toBe(true); expect(watched(0.99, 16)).toBe(true); expect(watched(1, 16)).toBe(false); expect(watched(-1, 16)).toBe(false); });
});
