import { describe, expect, it } from "vitest";
import { cellAt, hang, nearest, stand, wrap } from "./hang";

const songs = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

describe("hanging the wall", () => {
  it("hangs every cover once, in reading order down each column, before it repeats any", () => {
    const { cells } = hang(songs(40), [], 3, 9);
    expect(cells.slice(0, 40)).toEqual(songs(40));
  });
  it("fills whole columns, so the wall has no hole where it joins up", () => {
    expect(hang(songs(40), ["door"], 3, 9).cells.length % 3).toBe(0);
  });
  it("is always wider than the screen, however few covers there are", () => {
    const { cells, cols } = hang(songs(2), [], 3, 9);
    expect(cols).toBeGreaterThanOrEqual(9);
    expect(new Set(cells)).toEqual(new Set(["s0", "s1"]));
  });
  it("puts a door among the covers, never two in one column, and uses them all", () => {
    const doors = ["Festival", "Dreams", "90210"], { cells, cols } = hang(songs(60), doors, 3, 9);
    for (let c = 0; c < cols; c++) expect(cells.slice(c * 3, c * 3 + 3).filter((x) => doors.includes(x)).length).toBeLessThan(2);
    for (const d of doors) expect(cells).toContain(d);
  });
  it("shows a door on the first screen", () => {
    expect(hang(songs(60), ["Festival", "Dreams"], 3, 9).cells.slice(0, 9)).toContain("Festival");
  });
  it("loses no cover to a door", () => {
    expect(new Set(hang(songs(50), ["Festival"], 3, 9).cells)).toEqual(new Set([...songs(50), "Festival"]));
  });
  it("is empty when there is nothing to hang", () => {
    expect(hang([], ["Festival"], 3, 9)).toEqual({ cells: [], cols: 0, rows: 3 });
  });
});

describe("walking along it", () => {
  const wall = hang(songs(12), [], 3, 4);
  it("goes round for ever in both directions", () => {
    expect(cellAt(wall, 0, 1)).toBe("s1");
    expect(cellAt(wall, wall.cols, 1)).toBe("s1");
    expect(cellAt(wall, -1, 2)).toBe("s11");
  });
  it("brings what leaves on one side back on the other", () => {
    expect(wrap(0, 100)).toBe(0);
    expect(wrap(51, 100)).toBe(-49);
    expect(wrap(-51, 100)).toBe(49);
    expect(wrap(1049, 100)).toBe(49);
  });
  it("finds the closest hanging of a cover, not the first", () => {
    const w = hang(songs(3), [], 1, 9); // s0 hangs at 0, 3, 6
    expect(nearest(w, (c) => c === "s0", 5.4)).toEqual({ col: 6, row: 0 });
    expect(nearest(w, (c) => c === "s0", -2.8)).toEqual({ col: -3, row: 0 });
    expect(nearest(w, (c) => c === "nobody", 0)).toBeNull();
  });
});

describe("a wall with no room", () => {
  it("still ends, when a cover has no size and the screen would take endless columns", () => {
    expect(hang(["a", "b"], ["d"], 1, Infinity).cols).toBeLessThan(200);
    expect(hang(["a", "b"], [], 1, NaN).cols).toBe(2);
  });
});

describe("the curve", () => {
  it("is deepest in the middle and turns to face you at the sides", () => {
    const mid = stand(0, 1000), side = stand(500, 1000), left = stand(-500, 1000);
    expect(mid.turn).toBeCloseTo(0);
    expect(side.z).toBeGreaterThan(mid.z);
    expect(side.turn).toBeLessThan(0);
    expect(left.turn).toBeCloseTo(-side.turn);
  });
});
