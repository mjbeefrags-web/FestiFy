import { describe, expect, it } from "vitest";
import { shownView, VIEWS } from "./views";

describe("the full-screen view", () => {
  it("is the one you picked when the computer can draw it", () => {
    for (const v of VIEWS) expect(shownView(v, true)).toBe(v);
  });
  it("is the cover when the festival or visualiser can't be drawn", () => {
    expect(shownView("festival", false)).toBe("art");
    expect(shownView("visualizer", false)).toBe("art");
  });
  it("leaves the cover and lyrics alone without 3D", () => {
    expect(shownView("art", false)).toBe("art");
    expect(shownView("lyrics", false)).toBe("lyrics");
  });
});
