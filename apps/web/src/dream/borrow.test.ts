import { describe, expect, it } from "vitest";
import { lend, type Pack } from "./draw/pack";

const thing = (paints: number[]) => ({ scale: 1, position: new Int16Array(paints.length * 4), normal: new Int8Array(paints.length * 4), paint: Uint8Array.from(paints.flatMap((p) => [p, 200, 0, 9])), index: new Uint16Array(3), pivots: [] });
const a: Pack = { paints: ["stone", "wax"], things: { pillar: thing([0, 1]) } }, b: Pack = { paints: ["coat", "wax", "iron"], things: { lamp: thing([2, 1]), horse: thing([0]) } };

describe("a world with things from another", () => {
  const p = lend(a, [[b, ["lamp"]]]);
  it("has its own and the ones it asked for, and no others", () => { expect(Object.keys(p.things).sort()).toEqual(["lamp", "pillar"]); });
  it("keeps every thing in the paint it was made in, and has no paint nobody uses", () => { expect(p.paints).toEqual(["stone", "wax", "iron"]); expect([...p.things.lamp.paint]).toEqual([2, 200, 0, 9, 1, 200, 0, 9]); });
  it("leaves the lender as it was", () => { expect([...b.things.lamp.paint].slice(0, 1)).toEqual([2]); expect(b.paints).toHaveLength(3); });
  it("can have it under another name", () => { expect(Object.keys(lend(a, [[b, ["horse:mare"]]]).things)).toContain("mare"); });
});
