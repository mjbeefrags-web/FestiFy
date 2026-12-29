import { describe, expect, it } from "vitest";
import { phrases, tame, spelt } from "./words";

const beat = .75, beats = Array.from({ length: 80 }, (_, i) => i * beat);
const lines = [{ time: 3, text: "one little bird (hey now) sings" }, { time: 6, text: "" }, { time: 9, text: "again" }, { time: 9.6, text: "seven words that have to be quick" }, { time: 12, text: "(only the echo)" }];

describe("when each word lands", () => {
  const p = phrases(lines, 60, beats);
  it("keeps the lines that are sung and leaves the gaps empty", () => { expect(p.map((x) => x.words.length)).toEqual([4, 1, 7, 0]); });
  it("puts what is in brackets to one side", () => { expect(p[0].aside.map((w) => w.text)).toEqual(["hey", "now"]); expect(p[3].aside).toHaveLength(3); });
  it("lands the first word when the line starts", () => { expect(p[0].words[0].t).toBeCloseTo(3, 1); expect(p[1].words[0].t).toBeCloseTo(9, 1); });
  it("lands them one after another, on the grid of the song", () => { for (const x of p) for (let i = 1; i < x.words.length; i++) { const a = x.words[i]; expect(a.t).toBeGreaterThan(x.words[i - 1].t); expect(Math.abs(a.t / (beat / 4) - Math.round(a.t / (beat / 4)))).toBeLessThan(.01); } });
  it("has said them all before the next line, and is gone by then", () => { for (let i = 0; i + 1 < p.length; i++) { expect((p[i].words.at(-1) ?? p[i].aside.at(-1)!).t).toBeLessThan(p[i + 1].t); expect(p[i].end).toBeLessThanOrEqual(p[i + 1].t + .001); } });
  it("doesn't stretch a short line over a long silence", () => { expect(p[0].words.at(-1)!.t - 3).toBeLessThan(2.6); expect(p[0].end).toBeLessThan(6.01); });
  it("works without a beat to go by, and with nothing at all", () => { expect(phrases(lines, 60, []).length).toBe(4); expect(phrases([], 60, beats)).toEqual([]); });
});
describe("words for company", () => {
  it("covers the middle of a strong word and leaves the rest alone", () => { expect(tame("shit,")).toBe("s**t,"); expect(tame("Bitches")).toBe("B*****s"); expect(tame("shirt")).toBe("shirt"); });
});

describe("the letters somebody has said by now", () => {
  const word = (text: string, t: number) => ({ text, t, long: 1, for: .3, loud: .5 });
  const all = [{ i: 0, t: 1, end: 3, words: [word("Ab,", 1), word("cd", 2)], aside: [word("x", 1.5)] }, { i: 1, t: 5, end: 6, words: [word("efg", 5)], aside: [] }], at = (t: number, room: number) => { const o: string[] = []; for (const { c, k } of spelt(all).at(t, room)) o[k] = c; return Array.from({ length: room }, (_, i) => o[i] ?? ".").join(""); };
  it("has none before the first word", () => { expect(at(.5, 4)).toBe("...."); });
  it("grows a word at a time, letters only, whoever says them", () => { expect(at(1.2, 6)).toBe("Ab...."); expect(at(1.6, 6)).toBe("Abx..."); expect(at(2, 6)).toBe("Abxcd."); });
  it("writes over the oldest when it is full, and leaves the rest where they are", () => { expect(at(4.9, 6)).toBe("Abxcd."); expect(at(5, 6)).toBe("fgxcde"); });
  it("is the same however you got there", () => { const o = spelt(all); o.at(5, 6); expect([...o.at(1.2, 6)].map((x) => x.c).join("")).toBe("Ab"); });
});
