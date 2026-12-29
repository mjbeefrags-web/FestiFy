import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { HARD, type Spot, type Table } from "./draw/dose";
import { MAX_PAINTS } from "./draw/kit";
import { lend, readPack } from "./draw/pack";
import { RODEO } from "./rodeo";
import { DOSES } from "./worlds/doses";
import { loadWorld, WORLDS } from "./worlds";

const open = (name: string) => { const f = gunzipSync(readFileSync(new URL(`./assets/${name}.pack`, import.meta.url))); return readPack(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer); }, vice = open("vice");
const spot: Spot = { x: 0, y: 0, z: 0, yaw: 0 };
/** A table that only writes down what was put on it. */
function watch(s: number) {
  const seen = new Set<string>(), poured = { n: 0 }, note = (n: string) => { seen.add(n); }, word = { hit: .5, held: 0, n: 0 };
  const d = { s, t: s, k: 1, u: .5, kit: { adult: true, plenty: 1 }, f: { s, h: { t: s, voice: .5, kick: .5, bass: .5, beat: s * 2, word }, p: new Proxy({}, { get: () => 0 }), cam: { position: { x: 0, y: 0, z: 0 } } }, at: () => spot, on: () => spot, here: () => spot, put: note, stare: note, fall: note, snake: (line: (u: number) => unknown) => { line(0); line(1); note("coil"); note("viper"); }, puff: () => undefined, pour: () => { poured.n++; }, lamp: () => undefined };
  return { d: d as unknown as Table, seen, poured };
}

describe("what is on the table", () => {
  for (const [name, dose] of Object.entries(DOSES)) describe(name, () => {
    const song = RODEO.find((t) => t.world.assets === name)!;
    it("is all in the box, and all of it is used", () => {
      const used = new Set<string>(); let pours = 0;
      for (const [from, to, put] of dose.scenes) for (const u of [.02, .5, .98]) { const w = watch(from + (to - from) * u); put(w.d); w.seen.forEach((n) => used.add(n)); pours += w.poured.n; }
      expect([...used].filter((n) => !dose.things.includes(n))).toEqual([]); expect(dose.things.filter((n) => !used.has(n))).toEqual([]);
      expect(dose.things.filter((n) => !vice.things[n])).toEqual([]); expect(pours > 0).toBe(!!dose.pours);
    });
    it("happens inside the song, and the last of it is still there as you fall out", () => { for (const [from, to] of dose.scenes) { expect(to - from).toBeGreaterThan(3); expect(from).toBeLessThan(song.duration - 6); expect(to).toBeLessThan(song.duration + 12); } });
    it("leaves something for those who are not over 18", () => {
      const soft = dose.scenes.filter(([from, to, put]) => { const w = watch((from + to) / 2); put(w.d); return [...w.seen].some((n) => !HARD.includes(n)) || w.poured.n > 0; });
      expect(soft.length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe("a world's paint box", () => {
  for (const name of WORLDS) it(`${name} has room for every colour`, async () => {
    const w = await loadWorld(name), paints = lend(open(name), Object.entries(w.borrow ?? {}).map(([p, n]) => [open(p), n] as const)).paints;
    expect(paints.length).toBeLessThanOrEqual(MAX_PAINTS); if (w.borrow?.vice) expect(vice.paints.filter((p) => !w.paints[p])).toEqual([]);
  });
});
