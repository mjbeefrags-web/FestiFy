import { describe, expect, it } from "vitest";
import { duel, duelPlan } from "../show/duel";
import { FIGURE_IDS, FIGURES, lineup } from "../show/figures";
import { duelShot, moment } from "./cameras";
import { released, stunt } from "./stunts";

describe("who stands where", () => {
  it("puts the producer behind the desk and everybody else out front", () => {
    expect(lineup("Metro Boomin, Travis Scott", "Raindrops")).toEqual({ stage: ["rodeo"], dj: "metro" });
    expect(lineup("Metro Boomin", "Too Many Nights (feat. Don Toliver)")).toEqual({ stage: ["cactus"], dj: "metro" });
    expect(lineup("Metro Boomin", "Space Cadet")).toEqual({ stage: [], dj: "metro" });
    expect(lineup("Drake", "One Dance")).toEqual({ stage: ["ovation"], dj: null }); expect(lineup("Nobody At All")).toEqual({ stage: [], dj: null });
  });
  it("gives the singer of a producer's song room: three out front as well as the desk", () => expect(lineup("Metro Boomin, Travis Scott, Drake, SZA").stage).toEqual(["rodeo", "ovation", "bloom"]));
});

describe("what a performer gets up to", () => {
  const year = (heat: number) => { const out: string[] = []; for (let n = 1; n < 7; n++) for (const sec of ["verse", "chorus", "drop", "break", "build", "intro"] as const) for (let b = 0; b < 16; b++) { const x = stunt(sec, b, n, heat); if (x) out.push(x); } return out; };
  it("goes everywhere when it is a riot: the desk, the pit, the front row, throwing things, head going", () => expect(new Set(year(1))).toEqual(new Set(["desk", "pit", "lip", "toss", "shake"])));
  it("stays out of the pit for a love song", () => { const l = year(FIGURES.bloom.vibe.heat); expect(l).not.toContain("pit"); expect(l).not.toContain("desk"); });
  it("never starts two things close together", () => { for (const id of FIGURE_IDS) for (let n = 1; n < 5; n++) { let last = -9; for (let b = 0; b < 32; b++) if (stunt("drop", b, n, FIGURES[id].vibe.heat)) { expect(b - last).toBeGreaterThan(5); last = b; } } });
  it("ends the way the film of it does: the last thing they do is lose their head", () => { for (const n of [3, 4, 5]) expect(stunt("outro", 1, n, 1)).toBe("shake"); expect(stunt("outro", 1, 3, 0.1)).toBeNull(); });
  it("shows the headshake from the waist up, near enough to see the braids fly", () => {
    const hero = { x: 1, y: 2.2, z: 5.6, face: 0 }, v = moment({ acting: "a.whip", invasion: -1, leap: null, plunge: null, pitted: null, hero, gentle: false })!;
    expect(v.id).toBe("a.whip"); const d = Math.hypot(v.pos[0] - hero.x, v.pos[2] - hero.z), tall = 2 * d * Math.tan((v.fov * Math.PI) / 360); expect(tall).toBeLessThan(1.9); expect(tall).toBeGreaterThan(1.2); expect(v.look[1]).toBeGreaterThan(hero.y + 1.5);
  });
  it("lets go of what he throws on the beat, twice a bar, once each", () => { let n = 0; for (let b = 0; b < 16; b += 1 / 40) if (released(b, b + 1 / 40)) n++; expect(n).toBe(8); expect(released(0.98, 1.01)).toBe(true); expect(released(2.98, 3.01)).toBe(true); expect(released(1.9, 2.1)).toBe(false); expect(released(3, 3)).toBe(false); });
});

describe("filming the fight", () => {
  const song = { duration: 180, bpm: 120, sections: [{ start: 0, end: 40, label: "verse", energy: 0.5 }, { start: 40, end: 80, label: "drop", energy: 1 }, { start: 80, end: 140, label: "verse", energy: 0.5 }, { start: 140, end: 180, label: "drop", energy: 1 }] as const, drops: [{ t: 40 }, { t: 140 }], show: null };
  const p = duelPlan(song as never), hero = { x: 1.8, y: 2.2, z: 2.6, face: 0 };
  it("cuts to the two of them for some of it, and leaves the rest to the show", () => { const f = Array.from({ length: 80 }, (_, i) => { const t = 41 + i * 0.4; return duelShot(duel(p, t, t * 2), t * 2, hero, false); }); expect(f.some(Boolean)).toBe(true); expect(f.some((x) => !x)).toBe(true); });
  it("tours the tree while it grows: a part of it, the one rapping, the party, and round again, going up it as it goes up", () => {
    const f = Array.from({ length: p.rap * 2 }, (_, i) => { const t = p.merge! + 0.01 + i / 4; return duelShot(duel(p, t, t * 2), t * 2, hero, false); }), ids = f.map((x) => x?.id ?? "party").filter((x, i, a) => x !== a[i - 1]);
    const at = (w: string) => ids.findIndex((x) => x.startsWith(w)); expect(ids.filter((x) => x === "party").length).toBeGreaterThanOrEqual(3); expect(ids.filter((x) => x.startsWith("the big one raps")).length).toBeGreaterThanOrEqual(3);
    expect(at("the roots")).toBeGreaterThan(0); expect(at("up the trunk")).toBeGreaterThan(at("the roots")); expect(at("the branches")).toBeGreaterThan(at("up the trunk")); expect(at("in among the flowers")).toBeGreaterThan(at("the branches")); expect(ids.every((x, i) => i === 0 || x !== ids[i - 1])).toBe(true);
  });
  it("shows a blow in three cuts: far off and dead still, the hit, and his face; from the other side next time", () => {
    const bars = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((n) => 88 + n * 4).map((from) => [1.4, 1.9, 2.1, 2.6, 3, 3.8].map((b) => { const beat = from + b, t = beat / 2, d = duel(p, t, beat); return { d, v: duelShot(d, beat, hero, false), calm: duelShot(d, beat, hero, true) }; }));
    const cut = bars.filter((b) => b[0].v?.id.startsWith("here it comes")); expect(cut.length).toBeGreaterThanOrEqual(3);
    for (const b of cut) { expect(b[0].v!.pos).toEqual(b[1].v!.pos); expect(b[0].v!.shake).toBe(0); expect(b[2].v!.id).toBe(b[3].v!.id); expect(b[4].v!.id).toBe(b[5].v!.id); expect(new Set(b.map((x) => x.v!.id)).size).toBe(3); }
    expect(new Set(cut.map((b) => Math.sign(b[0].v!.pos[0]))).size).toBe(2);
    for (const b of bars) for (const x of b) expect(x.calm?.id.startsWith("here it comes") ?? false).toBe(false);
  });
  it("holds the camera still on a branch while it grows", () => { for (let i = 0; i < p.rap * 4; i++) { const t = p.merge! + 0.01 + i / 8, a = duelShot(duel(p, t, t * 2), t * 2, hero, false), b = duelShot(duel(p, t + 0.1, t * 2 + 0.2), t * 2 + 0.2, hero, false); if (a && a.id === b?.id && /roots|trunk|branches|flowers/.test(a.id)) expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2])).toBeLessThan(0.06); } });
  it("stays with them from the trance until the big one raps, from in front of the stage", () => { for (let t = 124.5; t < 140; t += 0.25) { const v = duelShot(duel(p, t, t * 2), t * 2, hero, false); expect(v, `${t}`).not.toBeNull(); expect(v!.pos[2]).toBeGreaterThan(hero.z); expect(v!.pos[1]).toBeGreaterThan(1); } });
});
