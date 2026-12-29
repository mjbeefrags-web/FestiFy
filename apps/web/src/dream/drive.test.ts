import { describe, expect, it } from "vitest";
import { Drive, Moves } from "./drive";
import { phrases } from "./words";

const lines = [{ time: 10, text: "one two three" }, { time: 14, text: "four" }];
const times: number[][] = [[10, .2, .3, 90, .7, .2, 50, 1.5, 1.8, 40], [14, .1, .4, 100]];

describe("measured words", () => {
  it("lands each word where it was heard", () => {
    const p = phrases(lines, 20, [], times);
    expect(p[0].words.map((w) => w.t)).toEqual([10.2, 10.7, 11.5]); expect(p[0].words[2].for).toBeCloseTo(1.8); expect(p[0].words[0].loud).toBeCloseTo(.9);
  });
  it("finds a line again when the service moves it a little", () => { expect(phrases([{ time: 10.4, text: "one two three" }], 20, [], times)[0].words[0].t).toBeCloseTo(10.2); });
  it("does not use times that belong to other words", () => { expect(phrases([{ time: 10, text: "one two" }], 20, [], times)[0].words).toHaveLength(2); });
});

describe("Drive", () => {
  const d = new Drive(phrases(lines, 20, [], times), 20);
  it("is still before anybody speaks", () => { const x = d.at(5); expect(x.hit).toBe(0); expect(x.held).toBe(0); expect(x.n).toBe(0); });
  it("hits when a word lands and lets go", () => { expect(d.at(10.225).hit).toBeGreaterThan(.7); expect(d.at(10.65).hit).toBeLessThan(.2); });
  it("hits harder for a louder word", () => { expect(d.at(10.225).hit).toBeGreaterThan(d.at(11.525).hit); });
  it("holds on while a long word lasts, and not for a short one", () => { expect(d.at(12.9).held).toBeGreaterThan(.6); expect(d.at(10.35).held).toBe(0); expect(d.at(13.8).held).toBeLessThan(.1); });
  it("says the same thing however you got there", () => { const a = d.at(12.3); d.at(1); d.at(19); expect(d.at(12.3)).toEqual(a); });
  it("counts a run of quick words, and lets it go", () => { const q = new Drive(phrases([{ time: 0, text: "a b c d e f" }], 9, [], [[0, .1, .1, 50, .25, .1, 50, .4, .1, 50, .55, .1, 50, .7, .1, 50, .85, .1, 50]]), 9); expect(q.at(.9).rush).toBeGreaterThan(.5); expect(q.at(3).rush).toBeLessThan(.05); });
});

describe("Moves", () => {
  const m = new Moves([{ t: 10, set: { drop: 1 }, hold: 1, out: 1 }], [10.3, 14]);
  it("waits for the word it was written for", () => { const p: Record<string, number> = { drop: 0 }; m.at(10.1, p); expect(p.drop).toBe(0); m.at(10.6, p); expect(p.drop).toBeCloseTo(1); });
  it("is over when it is over", () => { const p: Record<string, number> = { drop: .2 }; m.at(13, p); expect(p.drop).toBeCloseTo(.2); });
  it("keeps its written second when no word is near", () => { const p: Record<string, number> = {}; new Moves([{ t: 30, set: { drop: 1 } }], [10]).at(30.1, p); expect(p.drop).toBeGreaterThan(.5); });
});
