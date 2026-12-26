import { describe, expect, it } from "vitest";
import type { Guest } from "./body";
import { RIDES, surfer, surfFor } from "./surfers";

const ride = (seed: number) => { const out: Guest[] = []; for (let t = 0; t < surfFor; t += 1 / 60) out.push(surfer(seed, t)!); return out; };
/** Where the hips are, whichever way up they are. */
const hips = (g: Guest) => g.y + 0.95 * 1.1 * (1 - Math.abs(g.tip));
describe("over the top of the crowd", () => {
  it("starts and ends on two feet: hands under them, up, over, and let down at the barrier to run off", () => {
    for (let s = 0; s < 12; s++) { const r = ride(s); expect(r[0]).toMatchObject({ y: 0, tip: 0 }); expect(r.at(-1)!.tip).toBe(0); expect(r.at(-1)!.y).toBeCloseTo(0, 5); expect(r.at(-1)!.clip).toBe("run"); expect(r.at(-1)!.z).toBeLessThan(12); expect(r[0].z).toBeGreaterThan(32); } expect(surfer(1, -0.1)).toBeNull(); expect(surfer(1, surfFor)).toBeNull();
  });
  it("never teleports and never flips over in one picture", () => { for (let s = 0; s < 12; s++) { const r = ride(s); r.slice(1).forEach((g, i) => { const a = r[i]; expect(Math.hypot(g.x - a.x, hips(g) - hips(a), g.z - a.z), `${s} ${i}`).toBeLessThan(0.16); expect(Math.abs(g.tip - a.tip), `${s} ${i}`).toBeLessThan(0.06); expect(Math.abs(g.face - a.face), `${s} ${i}`).toBeLessThan(0.12); }); } });
  it("is carried at the height of people's hands, sinks and is pushed back up, and gets turned right round", () => {
    for (let s = 0; s < 12; s++) { const up = ride(s).filter((g) => Math.abs(g.tip) === 1), y = up.map((g) => g.y); expect(up.length / 60).toBeGreaterThan(7); expect(Math.min(...y)).toBeGreaterThan(1.5); expect(Math.max(...y)).toBeLessThan(2.35); expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.25); expect(Math.max(...up.map((g) => g.face)) - Math.min(...up.map((g) => g.face))).toBeGreaterThan(2.5); }
  });
  it("is not the same twice: on their back, on their front, fists up, rolled over", () => { const all = Array.from({ length: 8 }, (_, s) => ride(s)); expect(new Set(all.flat().map((g) => g.clip))).toEqual(new Set([...new Set(RIDES.flat()), "c.cheer", "run"])); expect(new Set(all.map((r) => Math.sign(r[400].tip)))).toEqual(new Set([1, -1])); for (const r of all) expect(new Set(r.map((g) => g.clip)).size).toBeGreaterThan(3); });
  it("stays out of the runway", () => { for (let s = 0; s < 12; s++) for (const g of ride(s)) expect(Math.abs(g.x)).toBeGreaterThan(4.4); });
});
