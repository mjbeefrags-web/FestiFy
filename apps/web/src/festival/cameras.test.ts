import { describe, expect, it } from "vitest";
import { moment, stareShot, view } from "./cameras";

describe("the six of them in one line", () => {
  const at = (since: number, line: { x: number; z: number } | null = { x: 0, z: 5 }) => view("crew", { since, beat: 0, phase: 0, energy: 0.8, hero: { x: 0, y: 2.2, z: 6 }, seed: 1, gentle: false, tall: false, crew: { x: -4, z: 2 }, line });
  it("goes along the front of them with all six in the picture", () => {
    for (const t of [0, 3, 6, 12]) {
      const v = at(t), d = Math.hypot(v.pos[0] - v.look[0], v.pos[2] - v.look[2]), half = Math.tan((v.fov * Math.PI) / 360) * (16 / 9) * d;
      expect(v.pos[2]).toBeGreaterThan(8); expect(half).toBeGreaterThan(5.5);
    }
    expect(Math.abs(at(6).pos[0] - at(0).pos[0])).toBeGreaterThan(2);
  });
  it("keeps to one crew when they are doing different things", () => { expect(at(0, null).look[0]).toBe(-4); });
});

describe("somebody going over the top", () => {
  const m = { acting: null, invasion: -1, leap: null, plunge: null, pitted: null, hero: { x: 0, y: 2.2, z: 6, face: 0 }, gentle: false };
  it("goes with them at the height of the hands, and lets them go after a while", () => {
    const v = moment({ ...m, surf: { x: 5, y: 2.3, z: 24, t: 3 } } as never)!;
    expect(v.id).toBe("over the top"); expect(v.pos[1]).toBeGreaterThan(2.4); expect(v.pos[1]).toBeLessThan(3.6);
    expect(moment({ ...m, surf: { x: 5, y: 2.3, z: 24, t: 9 } } as never)?.id).not.toBe("over the top");
  });
});

describe("into his eyes", () => {
  const people: [string, [number, number, number], [number, number, number]][] = [["on stage", [-0.045, 4.3, 6.2], [0.045, 4.3, 6.2]], ["over the city", [-0.86, 30, -31], [0.86, 30, -31]], ["in the mountain", [-2.24, 12.6, -11.7], [2.24, 12.6, -11.3]]];
  for (const [who, a, b] of people) it(`is in front of him, both eyes in it, and comes closer: ${who}`, () => {
    const wide = (u: number) => { const v = stareShot(a, b, u, false), far = Math.hypot(...v.pos.map((p, i) => p - v.look[i])); return Math.hypot(b[0] - a[0], b[2] - a[2]) / (2 * far * Math.tan((v.fov * Math.PI) / 360)); };
    expect(stareShot(a, b, 0.5, false).pos[2]).toBeGreaterThan(a[2] + 1); expect(wide(0)).toBeGreaterThan(0.15); expect(wide(1)).toBeGreaterThan(wide(0) * 1.4); expect(wide(1)).toBeLessThan(0.6);
  });
});
