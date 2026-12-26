import { describe, expect, it } from "vitest";
import { routine } from "./routine";

const six = (beat: number, o: Partial<Parameters<typeof routine>[0]> = {}) => Array.from({ length: 6 }, (_, i) => routine({ base: "stomp", beat, i, n: 6, crews: false, split: null, ...o }));
describe("six dancers", () => {
  it("are together, then follow each other, then pair off, and are together again", () => {
    const kinds = new Set<string>(); for (let k = 0; k < 24; k++) { const d = six(k * 8 + 4), clips = new Set(d.map((x) => x.clip)).size, lags = new Set(d.map((x) => x.lag)).size; kinds.add(clips > 1 ? "pairs" : lags > 1 ? "canon" : "together"); expect(clips).toBeLessThanOrEqual(3); } expect(kinds).toEqual(new Set(["together", "canon", "pairs"]));
  });
  it("are together more than they are not", () => { let n = 0; for (let k = 0; k < 24; k++) { const d = six(k * 8 + 4); if (new Set(d.map((x) => x.clip + x.lag)).size === 1) n++; } expect(n).toBeGreaterThanOrEqual(10); });
  it("only ever follow by whole beats or halves, so that everybody still lands on the drum", () => { for (let k = 0; k < 24; k++) for (const d of six(k * 8 + 4)) { expect((d.lag * 2) % 1).toBe(0); expect(d.lag).toBeLessThanOrEqual(2); } });
  it("start the next eight a moment early so that its first shape is there on the one", () => { for (let k = 1; k < 12; k++) for (let i = 0; i < 6; i++) { const o = { base: "stomp" as const, i, n: 6, crews: false, split: null }, late = routine({ ...o, beat: k * 8 + 5 }), on = routine({ ...o, beat: k * 8 + late.lag }); expect(on.clip, `${k} ${i}`).toBe(late.clip); expect(routine({ ...o, beat: k * 8 + late.lag - 0.4 }).clip).toBe(late.clip); } });
  it("keep the move this song is known for, among their own", () => { const seen = new Set(Array.from({ length: 24 }, (_, k) => six(k * 8 + 4)).flat().map((d) => d.clip)); expect(seen.has("stomp")).toBe(true); for (const m of ["v.salute", "v.slice", "v.spin", "v.kick", "v.clap"]) expect(seen, m).toContain(m); });
  it("move like water when it is soft", () => { const seen = new Set(Array.from({ length: 24 }, (_, k) => six(k * 8 + 4, { base: "float" })).flat().map((d) => d.clip)); expect(seen).toContain("v.wave"); expect(seen).not.toContain("v.salute"); expect(seen).not.toContain("v.kick"); });
  it("do three different things in their crews, the two of each crew the same", () => { for (let k = 0; k < 24; k++) { const d = six(k * 8 + 4, { crews: true }); expect(new Set(d.map((x) => x.clip)).size, `${k}`).toBe(3); for (const c of [0, 1, 2]) expect(d[c].clip).toBe(d[c + 3].clip); } });
  it("hold still together, and split when it is rage and euphoria at once", () => { for (const base of ["still", "kneel", "bow"] as const) expect(new Set(six(12, { base }).map((d) => d.clip))).toEqual(new Set([base])); const s = six(12, { base: "lasso", crews: true, split: { hard: "headbang", soft: "wings" } }); expect(new Set(s.map((d) => d.clip))).toEqual(new Set(["lasso", "headbang", "wings"])); });
});
