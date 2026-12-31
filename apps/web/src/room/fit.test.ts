import { describe, expect, it } from "vitest";
import { fitLine, spoken, stack } from "./fit";

/** Letters as wide as their size, their stretch and how many there are. */
const type = (letters: number) => (size: number, stretch: number) => letters * size * 0.62 * (stretch / 100);

describe("fitting a line", () => {
  it("stretches the letters until the words fill the width", () => {
    const m = type(10), { size, stretch } = fitLine(m, 800, 100);
    expect(size).toBe(100);
    expect(m(size, stretch)).toBeGreaterThan(800 * 0.97);
    expect(m(size, stretch)).toBeLessThanOrEqual(800);
  });
  it("makes a long line smaller once the letters are as narrow as they go", () => {
    const m = type(60), { size, stretch } = fitLine(m, 800, 100);
    expect(stretch).toBe(50);
    expect(size).toBeLessThan(100);
    expect(m(size, stretch)).toBeLessThanOrEqual(800);
  });
  it("lets a very short word stop at its widest instead of growing past the height it has", () => {
    expect(fitLine(type(2), 800, 100)).toEqual({ size: 100, stretch: 150 });
  });
  it("never goes too small to read", () => {
    expect(fitLine(type(900), 300, 70, 24).size).toBe(24);
  });
  it("does nothing silly before there is a width", () => {
    expect(fitLine(type(10), 0, 100, 24)).toEqual({ size: 100, stretch: 100 });
  });
});

describe("a title as it's said", () => {
  it("leaves out who else is on it", () => {
    expect(spoken("Antidote (feat. Somebody)")).toBe("Antidote");
    expect(spoken("&burn (with Vince Staples)")).toBe("&burn");
    expect(spoken("Skeletons [ft. X & Y]")).toBe("Skeletons");
  });
  it("leaves out what kind of file it was", () => {
    expect(spoken("Nights (Official Video)")).toBe("Nights");
    expect(spoken("Nikes - Remastered 2019")).toBe("Nikes");
  });
  it("keeps brackets that are part of the name", () => {
    expect(spoken("(Don't Fear) The Reaper")).toBe("(Don't Fear) The Reaper");
    expect(spoken("Pyramids (Interlude)")).toBe("Pyramids (Interlude)");
  });
  it("never ends up with nothing", () => {
    expect(spoken("(feat. Nobody)")).toBe("(feat. Nobody)");
  });
});

describe("a headline", () => {
  const m = (text: string, size: number, stretch: number) => type(text.length)(size, stretch);
  it("is one line when that reads well", () => {
    expect(stack("Rodeo", 800, 120, m).map((l) => l.text)).toEqual(["Rodeo"]);
  });
  it("breaks a long name between words instead of shrinking it", () => {
    const lines = stack("Late Nights With Jeremih And Everybody Else", 330, 72, m);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((l) => l.text).join(" ")).toBe("Late Nights With Jeremih And Everybody Else");
    expect(Math.min(...lines.map((l) => l.size))).toBeGreaterThan(28);
  });
  it("fills the width on every line, like lettering on a poster", () => {
    for (const l of stack("Late Nights With Jeremih And Everybody Else", 330, 72, m)) expect(m(l.text, l.size, l.stretch)).toBeGreaterThan(330 * 0.9);
  });
  it("leaves one long word alone", () => {
    expect(stack("Supercalifragilisticexpialidocious", 330, 72, m)).toHaveLength(1);
  });
});
