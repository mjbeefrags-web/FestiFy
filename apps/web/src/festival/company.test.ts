/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIGURE_IDS, FIGURES } from "../show/figures";
import { isToy, readPeople, readStar, readTree, sheetsOf, unpack } from "./assets";
import { PIT } from "./body";
import { CROWD_MOVES, HOLD } from "./choreo";
import { DESK, rises } from "./desk";
import { pitRun, pitRunFor } from "./jumps";
import { beside, onFloor, roam } from "./roam";

const load = async (f: string) => { const b = readFileSync(new URL(`./assets/${f}`, import.meta.url)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const people = readPeople(await load("people.pack"));

describe("the performers with a figure of their own", () => {
  it("each have a body and a drawing, light enough to fetch when their song starts", async () => {
    for (const id of FIGURE_IDS.filter((f) => !isToy(f))) {
      expect(existsSync(new URL(`./assets/stars/${id}.webp`, import.meta.url)), id).toBe(true); const s = readStar(await load(`stars/${id}.pack`)), n = s.meshes.map((m) => m.index.length / 3);
      expect(n[0], id).toBeGreaterThan(12000); expect(n[0], id).toBeLessThan(34000); expect(n[1], id).toBeLessThan(n[0] / 2.5); expect(s.dye).toHaveLength(81); expect(s.scale).toBe(people.scale);
    }
  });
  it("are, for Rodeo, two toys in fine detail: every point has its place on three pictures, and the eyes are where the light in them will be", async () => {
    for (const id of ["rodeo", "mind"] as const) {
      expect(isToy(id), id).toBe(true); expect(Object.keys(sheetsOf(id)!), id).toEqual(["colour", "normal", "gloss"]); const s = readStar(await load(`stars/${id}.pack`)), [near, far] = s.meshes, n = near.index.length / 3;
      expect(n, id).toBeGreaterThan(40000); expect(n, id).toBeLessThan(100000); expect(near.position.length / 4, id).toBeLessThan(65536); expect(far.index.length, id).toBeLessThan(near.index.length / 2.5); expect(near.uv).toHaveLength(near.position.length / 2);
      const flags = new Set<number>(), eyes: number[] = []; for (let i = 0; i < near.paint.length; i += 4) { flags.add(near.paint[i + 2]); if (near.paint[i + 2] === 2) eyes.push(near.position[i + 1] / 32767 * s.scale); }
      expect([...flags].sort(), id).toEqual([0, 1, 2]); const [, y, z, r] = s.eye!; expect(z).toBeGreaterThan(0.07); for (const e of eyes) expect(Math.abs(e - y)).toBeLessThan(r * 1.05);
      const has = new Set([...near.paint.filter((_, i) => i % 4 === 0)]); for (const m of [7, 11, 24]) expect(has.has(m), `${id} ${m}`).toBe(true); // a microphone, a bottle, braids
    }
  });
  it("only do moves that exist", () => { for (const id of FIGURE_IDS) { const v = FIGURES[id].vibe; expect([...v.loud, ...v.easy, ...v.crowd].filter((m) => !people.moves[m]), id).toEqual([]); } for (const m of ["a.whip", "a.knees", "a.throw", "a.rock", "a.rocket", "a.plant", "g.loom", "g.look", "g.punch", "g.kick", "g.slam", "g.reel", "g.clap", "g.reach", "g.smash", "g.stamp", "a.shove", "a.slump", "a.swing", "a.duck", "a.hit", "a.trance", "a.headshake", "a.toss", "d.mix"]) expect(people.moves[m], m).toBeDefined(); });
  it("have crowds that do moves crowds do", () => { const all = new Set(Object.values(CROWD_MOVES).flat()); for (const id of FIGURE_IDS) for (const m of FIGURES[id].vibe.crowd) expect(all.has(m), m).toBe(true); });
  it("have nothing in the hand they throw with", () => expect(HOLD["a.toss"]).toBe(-1));
  it("jump, spit and shake their head all through a Travis song, and each time with the microphone", () => { const v = FIGURES.rodeo.vibe; for (const m of ["a.pogo", "a.thrash", "a.spit", "a.sprint", "a.coil"]) { expect([...v.loud, ...v.easy], m).toContain(m); expect(HOLD[m], m).toBe(7); } });
  it("leave the floor on every beat of the jumping one, and are back on it for the drum", () => { const m = people.moves["a.pogo"], foot = (b: number) => people.point(Math.round(m.row + (b * m.frames) / m.beats), "foot.L", [0.092, 0.085, 0])[1]; for (let b = 1; b < 8; b++) expect(Math.max(...[0.3, 0.4, 0.5, 0.6, 0.7].map((u) => foot(b + u))) - foot(b), `${b}`).toBeGreaterThan(0.15); });
});

describe("the fight, animated", () => {
  const y = (clip: string, beat: number, bone: string, p: [number, number, number]) => { const m = people.moves[clip]; return people.point(Math.round(m.row + (beat * m.frames) / m.beats), bone, p); };
  it("ducks lowest just as the fist arrives, and swings highest on the same beat", () => { const h = (b: number) => y("a.duck", b, "head", [0, 1.7, 0])[1], f = (b: number) => y("a.swing", b, "hand.L", [0.66, 0.99, 0])[1]; expect(h(2)).toBeLessThan(h(0.5) - 0.3); expect(f(2)).toBeGreaterThan(f(1) + 0.6); });
  it("kicks out behind", () => { const heel = y("g.kick", 2, "foot.R", [-0.092, 0.085, -0.012]), hips = y("g.kick", 2, "hips", [0, 0.95, 0]); expect(hips[0] - heel[0]).toBeGreaterThan(0.5); expect(heel[1]).toBeGreaterThan(0.6); });
  it("smashes dead straight out to the side, and holds it there", () => { const hand = (b: number) => y("g.smash", b, "hand.R", [-0.66, 0.99, 0]); expect(hand(2)[0]).toBeLessThan(-0.75); expect(hand(2)[1]).toBeGreaterThan(1.1); expect(Math.hypot(hand(2)[0] - hand(2.9)[0], hand(2)[1] - hand(2.9)[1])).toBeLessThan(0.12); });
  it("claps on the beat: hands together on it, apart between", () => { const gap = (b: number) => { const l = y("g.clap", b, "hand.L", [0.66, 0.99, 0]), r = y("g.clap", b, "hand.R", [-0.66, 0.99, 0]); return Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2]); }; for (const b of [1, 2, 3]) expect(gap(b)).toBeLessThan(gap(b + 0.6) * 0.45); });
  it("leans a long way over in the trance", () => expect(Math.abs(y("a.trance", 1, "head", [0, 1.7, 0])[0] - y("a.trance", 1, "foot.L", [0.092, 0.085, 0])[0])).toBeGreaterThan(0.45));
});

describe("into the pit", () => {
  const all = Array.from({ length: Math.floor(pitRunFor * 30) }, (_, i) => pitRun(i / 30)!);
  it("off the lip, across the floor, into the middle of it, and back up", () => { expect(all[0].y).toBeCloseTo(2.2); expect(all.some((g) => g.y === 0 && Math.hypot(g.x - PIT.x, g.z - (PIT.z - 5)) < 2.2)).toBe(true); expect(all.at(-1)!.y).toBeCloseTo(2.2, 1); expect(all.at(-1)!.z).toBeLessThan(6.6); expect(pitRun(pitRunFor + 0.1)).toBeNull(); });
  it("stays down there long enough to lose it", () => expect(all.filter((g) => g.y === 0 && g.clip !== "a.run").length / 30).toBeGreaterThan(6));
  it("never teleports", () => { all.slice(1).forEach((g, i) => expect(Math.hypot(g.x - all[i].x, g.y - all[i].y, g.z - all[i].z), `${i}`).toBeLessThan(0.45)); });
});

describe("the DJ's desk", () => {
  it("holds up whoever is on it, and nobody who isn't", () => { expect(rises(DESK.x, DESK.z)).toBeCloseTo(DESK.h + DESK.riser); expect(rises(0, 3)).toBe(0); expect(rises(3, -4.4)).toBeCloseTo(DESK.riser); expect(rises(6, DESK.z)).toBe(0); });
});

describe("two performers", () => {
  it("never stand on each other or off the stage, wherever the first one goes", () => {
    for (const sec of ["verse", "chorus", "drop", "break"] as const) for (let b = 0; b < 256; b += 8) for (let seed = 0; seed < 3; seed++) for (const i of [0, 1]) { const h = roam(sec, b, seed), p = beside(h, i, sec === "chorus"); expect(onFloor(p.x, p.z), `${sec} ${b} ${i}`).toBe(true); expect(Math.hypot(p.x - h.x, p.z - h.z), `${sec} ${b} ${i}`).toBeGreaterThan(1.7); }
    const h = { x: 0.6, z: 5.7 }, a = beside(h, 0, true), b = beside(h, 1, true); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.7);
  });
});

it("the tree is born from the roots up", async () => {
  const t = readTree(await load("tree.pack")); let low = 0, lows = 0, high = 0, highs = 0;
  for (let i = 0; i < t.position.length; i += 4) { const y = t.position[i + 1] * t.scale / 32767, born = t.position[i + 3] / 32767; if (y < 0.4) { low += born; lows++; } if (y > 9) { high += born; highs++; } }
  expect(low / lows).toBeLessThan(0.3); expect(high / highs).toBeGreaterThan(0.7);
});
