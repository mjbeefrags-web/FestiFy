import { describe, expect, it } from "vitest";
import { backFrom, SECTIONS, sectionOf } from "./sections";

describe("where you are", () => {
  it("lights the right name for every page", () => {
    const at: Record<string, string> = { "/": "/", "/search": "/search", "/catalog/abc": "/search", "/library": "/library", "/album/4": "/library", "/playlist/2": "/library", "/artist/SZA": "/library",
      "/liked": "/library", "/shelf/podcast": "/library", "/festival": "/festival", "/desk": "/festival", "/dream": "/dream" };
    for (const [path, to] of Object.entries(at)) expect(sectionOf(path), path).toBe(to);
  });
  it("lights none for the pages kept under More", () => {
    for (const p of ["/settings", "/sound", "/recap", "/downloads", "/nowhere"]) expect(sectionOf(p), p).toBeNull();
  });
  it("only mistakes nothing for something else", () => { expect(sectionOf("/dreamland")).toBeNull(); });
  it("has five names, few enough for a thumb", () => { expect(SECTIONS.map((s) => s.label)).toEqual(["Listen", "Search", "Your music", "Festival", "Dreams"]); });
});

it("Back goes back, and on a page opened straight from a link it goes to the section the page is in", () => {
  expect(backFrom("/settings", 3)).toBe(-1);
  expect(backFrom("/settings", 0)).toBe("/");
  expect(backFrom("/album/4", 0)).toBe("/library");
  expect(backFrom("/album/4", undefined)).toBe("/library");
});
