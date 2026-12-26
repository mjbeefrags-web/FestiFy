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
  it("stays with them from the trance until the big one raps, from in front of the stage", () => { for (let t = 124.5; t < 140; t += 0.25) { const v = duelShot(duel(p, t, t * 2), t * 2, hero, false); expect(v, `${t}`).not.toBeNull(); expect(v!.pos[2]).toBeGreaterThan(hero.z); expect(v!.pos[1]).toBeGreaterThan(1); } });
});
