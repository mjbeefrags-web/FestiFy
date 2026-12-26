import { describe, expect, it } from "vitest";
import { Wreck } from "./wreck";

const run = (w: Wreck, seconds: number, dt = 1 / 30) => { for (let t = 0; t < seconds; t += dt) w.step(dt); };
describe("what he has knocked down", () => {
  it("is all standing until something is hit, and then only that one comes down", () => { const w = new Wreck(4); expect([...w.age]).toEqual([-1, -1, -1, -1]); w.hit(1, [2, 3, 4]); run(w, 1); expect(w.age[1]).toBeGreaterThan(0.9); expect(w.age[0]).toBe(-1); expect(w.at[1]).toEqual([2, 3, 4]); });
  it("lies there for a while, then the film runs backwards and it is whole again", () => { const w = new Wreck(1); w.hit(0, [0, 0, 0]); run(w, Wreck.LIES - 0.5); const down = w.age[0]; expect(down).toBeGreaterThan(3); run(w, 1.5); expect(w.age[0]).toBeLessThan(down); run(w, 12); expect(w.age[0]).toBe(-1); });
  it("can be hit again on its way back up, from where it is", () => { const w = new Wreck(1); w.hit(0, [0, 0, 0]); run(w, Wreck.LIES + 1); const half = w.age[0]; w.hit(0, [5, 5, 5]); run(w, 0.2); expect(w.age[0]).toBeGreaterThan(half); expect(w.at[0]).toEqual([0, 0, 0]); });
  it("puts it all back at once for a new song", () => { const w = new Wreck(2); w.hit(0, [0, 0, 0]); w.clear(); expect([...w.age]).toEqual([-1, -1]); });
});
