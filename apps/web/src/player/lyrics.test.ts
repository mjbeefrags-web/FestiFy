import { describe, expect, it } from "vitest";
import { activeIndex, around, parseLrc } from "./lyrics";

const lines = parseLrc("[00:05.00] one\n[00:10.00] two\n[00:15.00]\n[00:20.00] three\n[00:25.00] four\n[00:30.00] five\n[00:35.00] six");

describe("a few lines of a song beside the player", () => {
  it("shows the first ones before anybody sings", () => { expect(around(lines, activeIndex(lines, 0), 4).map((l) => l.text)).toEqual(["one", "two", "three", "four"]); });
  it("keeps the line being sung second, with what comes next under it", () => { const w = around(lines, activeIndex(lines, 21), 4); expect(w.map((l) => l.text)).toEqual(["two", "three", "four", "five"]); expect(w.find((l) => l.now)!.text).toBe("three"); });
  it("skips the gaps, and holds on to the last line sung through one", () => { const w = around(lines, activeIndex(lines, 16), 4); expect(w.every((l) => l.text)).toBe(true); expect(w.find((l) => l.now)!.text).toBe("two"); });
  it("stays full at the end", () => { const w = around(lines, activeIndex(lines, 99), 4); expect(w.map((l) => l.text)).toEqual(["three", "four", "five", "six"]); expect(w.at(-1)!.now).toBe(true); });
  it("copes with a song of two lines", () => { expect(around(lines.slice(0, 2), 0, 4)).toHaveLength(2); expect(around([], -1, 4)).toEqual([]); });
});
