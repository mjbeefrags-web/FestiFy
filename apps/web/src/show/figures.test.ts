import { describe, expect, it } from "vitest";
import { cast, FIGURES, isRodeo, mixVibes } from "./figures";

describe("who walks on", () => {
  it("knows the artists it has a figure for, however they are written", () => {
    expect(cast("Travis Scott")).toEqual(["rodeo"]); expect(cast("Travi$ Scott")).toEqual(["rodeo"]); expect(cast("XXXTENTACION")).toEqual(["seventeen"]); expect(cast("xxxtentacion")).toEqual(["seventeen"]);
    expect(cast("Amr Diab")).toEqual(["nile"]); expect(cast("عمرو دياب")).toEqual(["nile"]); expect(cast("Tamer Hosny")).toEqual(["cairo"]); expect(cast("تامر حسني")).toEqual(["cairo"]); expect(cast("Eminem")).toEqual(["eightmile"]); expect(cast("Kendrick Lamar")).toEqual(["compton"]);
  });
  it("brings both on when they made it together, the one whose song it is first", () => {
    expect(cast("Travis Scott, Drake")).toEqual(["rodeo", "ovation"]); expect(cast("Drake feat. SZA")).toEqual(["ovation", "bloom"]); expect(cast("ROSALÍA & Travis Scott")).toEqual(["rodeo"]); expect(cast("Metro Boomin x The Weeknd")).toEqual(["metro", "dusk"]);
  });
  it("reads the guests out of the title too", () => {
    expect(cast("Travis Scott", "SICKO MODE (feat. Drake)")).toEqual(["rodeo", "ovation"]); expect(cast("Drake", "Rich Baby Daddy (feat. Sexyy Red & SZA)")).toEqual(["ovation", "bloom"]); expect(cast("Somebody", "Drake")).toEqual([]);
  });
  it("is not fooled by a name that only contains one", () => { for (const n of ["Nick Drake", "Drake Bell", "The Weeknds", "", "Cults", "Travis"]) expect(cast(n), n).toEqual([]); });
  it("never lists anybody twice, and three is a crowd", () => { expect(cast("Travis Scott, Travis Scott", "x (feat. Travis Scott)")).toEqual(["rodeo"]); expect(cast("Drake, SZA, Eminem, Travis Scott")).toHaveLength(3); });
});

describe("two vibes at once", () => {
  it("one artist is only themself", () => { const v = mixVibes(["ovation"])!; expect(v.palette).toEqual(FIGURES.ovation.vibe.palette); expect(v.weather).toEqual(FIGURES.ovation.vibe.weather); });
  it("nobody we know: nothing to add", () => expect(mixVibes([])).toBeNull());
  it("a collab has colours, moves and weather from both", () => {
    const a = FIGURES.rodeo.vibe, b = FIGURES.bloom.vibe, v = mixVibes(["rodeo", "bloom"])!;
    expect(v.palette[0]).toBe(a.palette[0]); expect(v.palette[1]).toBe(b.palette[0]);
    expect(v.weather).toContain(a.weather[0]); expect(v.weather).toContain(b.weather[0]); expect(v.crowd).toContain(a.crowd[0]); expect(v.crowd).toContain(b.crowd[0]);
    expect(v.heat).toBeCloseTo((a.heat + b.heat) / 2);
  });
});

it("knows which album has the big one in its sky", () => { for (const a of ["Rodeo", "Rodeo (Expanded Edition)", "rodeo - deluxe"]) expect(isRodeo("Travis Scott", a), a).toBe(true); expect(isRodeo("Travis Scott", "ASTROWORLD")).toBe(false); expect(isRodeo("Garth Brooks", "Rodeo")).toBe(false); expect(isRodeo("Travis Scott", null)).toBe(false); });
