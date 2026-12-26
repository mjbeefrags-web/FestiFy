import { describe, expect, it } from "vitest";
import { LANDS_AT, tankAt } from "./hurl";

const from = { x: 0.5, y: 24, z: -22 }, home = { x: 17.5, y: 12.4, z: -25 };
describe("the tank, thrown", () => {
  it("stands on its tower, is in his hands, and leaves them on beat four", () => {
    expect(tankAt(0, home, from)).toMatchObject({ ...home, flying: false, size: 1 }); expect(tankAt(3, home, from)).toMatchObject({ ...from, flying: false }); expect(tankAt(4.05, home, from).flying).toBe(true); const a = tankAt(3.99, home, from), b = tankAt(4.01, home, from); expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1);
  });
  it("goes clean over the stage and everybody's heads, turning, and comes down behind them", () => {
    let was = tankAt(4, home, from); for (let p = 4.02; p < LANDS_AT; p += 0.02) { const t = tankAt(p, home, from); expect(t.z).toBeGreaterThan(was.z); expect(t.spin).toBeGreaterThan(was.spin); if (t.z < 50) expect(t.y, `${p}`).toBeGreaterThan(9); was = t; } expect(was.y).toBeLessThan(3); expect(was.z).toBeGreaterThan(64);
  });
  it("is in pieces after that, and there is another one on the tower the next time you look", () => { expect(tankAt(LANDS_AT + 0.05, home, from).size).toBe(0); expect(tankAt(7.9, home, from).size).toBe(0); });
});
