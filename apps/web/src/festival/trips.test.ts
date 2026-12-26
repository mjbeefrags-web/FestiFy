import { describe, expect, it } from "vitest";
import { DOORS, journey, type Trip, tripFor, WORLDS } from "./trips";
import type { Section } from "./types";

const BARS: [Section, number][] = [["intro", 8], ["verse", 16], ["build", 8], ["drop", 16], ["break", 8], ["verse", 16], ["chorus", 16], ["drop", 24], ["outro", 8]];
const night = (heat: number, n0 = 0) => { const out: (Trip & { section: Section; bar: number; bars: number })[] = []; BARS.forEach(([section, bars], i) => { for (let bar = 0; bar < bars; bar++) { const t = tripFor(section, bar, bars, n0 + i, heat); if (t) out.push({ ...t, section, bar, bars }); } }); return out; };

describe("tripping out", () => {
  it("happens several times in a song, less for a gentle one, never in an ending", () => {
    for (let n = 0; n < 6; n++) { const hot = night(1, n), soft = night(0.15, n); expect(hot.length).toBeGreaterThanOrEqual(5); expect(soft.length).toBeLessThan(hot.length); expect(soft.length).toBeGreaterThan(0); for (const t of hot) expect(["outro"]).not.toContain(t.section); }
  });
  it("is always back on the first beat of a bar, inside the part it began in or on the first beat of the next, and never still going when another starts", () => {
    for (let n = 0; n < 9; n++) for (const [section, bars] of BARS) { let busy = 0; for (let bar = 0; bar < bars; bar++) { const t = tripFor(section, bar, bars, n, 1); if (!t) continue; expect(t.beats % 4).toBe(0); expect(bar).toBeGreaterThanOrEqual(busy); busy = bar + t.beats / 4; expect(busy).toBeLessThanOrEqual(bars); } }
  });
  it("goes in a different way each time, and shows you every way in and every place in there before long", () => {
    const all = [0, 9, 18].flatMap((n) => night(1, n)); all.slice(1).forEach((t, i) => expect(t.door, `${i}`).not.toBe(all[i].door)); expect(new Set(all.map((t) => t.door))).toEqual(new Set(DOORS)); expect(new Set(all.map((t) => t.world))).toEqual(new Set(WORLDS));
  });
  it("happens in a rap song too, which is all builds and short drops, and leaves the end of a build to build", () => {
    const rap: [Section, number][] = [["intro", 4], ["build", 4], ["drop", 8], ["build", 12], ["drop", 16], ["build", 8], ["drop", 8], ["build", 16]]; let n = 0;
    rap.forEach(([section, bars], i) => { for (let bar = 0; bar < bars; bar++) { const t = tripFor(section, bar, bars, i, 0.9); if (!t) continue; n++; expect(bar + t.beats / 4).toBeLessThanOrEqual(section === "build" ? bars - 3 : bars); } });
    expect(n).toBeGreaterThanOrEqual(5);
  });
  it("leaves the first bars of a drop alone", () => { for (let n = 0; n < 9; n++) for (let b = 0; b < 6; b++) expect(tripFor("drop", b, 16, n, 1)).toBeNull(); });
});

describe("there and back", () => {
  for (const beats of [8, 12, 16]) it(`all the way in, and all the way out exactly on the beat, over ${beats}`, () => {
    expect(journey(-0.01, beats)).toMatchObject({ mask: 0, on: false }); expect(journey(0, beats).mask).toBeLessThan(0.01); expect(journey(beats / 2, beats).mask).toBe(1); expect(journey(beats - 0.001, beats).mask).toBeLessThan(0.03); expect(journey(beats, beats).mask).toBe(0);
    expect(journey(beats + 0.1, beats).after).toBeGreaterThan(0.85); expect(journey(beats + 7.9, beats).after).toBeLessThan(0.1); expect(journey(beats + 8.1, beats).on).toBe(false);
  });
  it("opens in steps, a push on every beat, and never jumps", () => {
    const at = (b: number) => journey(b, 16).mask; for (const k of [0, 1, 2, 3]) expect(at(k + 0.4) - at(k)).toBeGreaterThan(2 * (at(k + 0.99) - at(k + 0.6)));
    for (let b = 0; b < 24; b += 1 / 30) { const a = journey(b, 16), c = journey(b + 1 / 30, 16); expect(Math.abs(a.mask - c.mask), `${b}`).toBeLessThan(0.05); expect(c.deep).toBeGreaterThanOrEqual(a.deep); }
  });
});
