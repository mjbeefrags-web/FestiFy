import { describe, expect, it } from "vitest";
import { compileShow } from "./compile";
import { song } from "./fixture";
import { BIG, middleOf, roleOf, spiritOf } from "./moments";
import type { Cue, ShowPlan, Treatment } from "./plan";

const T: Treatment = { universe: "Test", logline: "", palette: ["#fff", "#f00", "#00f"], sky: "stars", screens: ["clouds", "warp", "cover"], live: "clean", light: "hard", camera: "broadcast", dance: "rage", fx: "trails", concepts: ["earthquake", "giant"], energy: 9 };
const make = (s = song(), o: { energy?: number; artist?: string; album?: string; night?: number; key?: string } = {}) => compileShow({ key: o.key ?? "k", title: "x", artist: o.artist ?? "Travis Scott", album: o.album }, s, { ...T, energy: o.energy ?? 9 }, { act: 5, night: o.night ?? 0 });
const wild = (p: ShowPlan, kind: string) => p.cues.filter((c) => c.lane === "wild" && c.kind === kind), end = (c: Cue) => c.t + c.dur;
/** Shapes of the three songs the plan was written on. */
const antidote = song({ bpm: 131, parts: [["intro", 4, 0.2], ["build", 4, 0.5], ["drop", 12, 0.95], ["build", 8, 0.5], ["drop", 12, 0.92], ["build", 8, 0.5], ["drop", 8, 1], ["build", 8, 0.5], ["drop", 16, 1], ["build", 8, 0.5], ["drop", 16, 1], ["build", 8, 0.5], ["drop", 24, 0.65], ["outro", 8, 0.1]] });
const stargazing = song({ bpm: 75, parts: [["intro", 5, 0.3], ["drop", 16, 1], ["verse", 16, 0.7], ["build", 8, 0.6], ["drop", 24, 1], ["verse", 13, 0.8], ["outro", 3, 0.2]] });
const slow = song({ bpm: 74, parts: [["intro", 4, 0.2], ["build", 4, 0.4], ["drop", 16, 0.8], ["verse", 24, 0.5], ["drop", 4, 0.8], ["drop", 20, 0.9], ["outro", 4, 0.1]] });
const flat = song({ parts: [["intro", 4, 0.2], ["verse", 60, 0.5], ["outro", 8, 0.1]] });
const shapes = { antidote, stargazing, slow, flat, usual: song() };

describe("the one trip", () => {
  it("is on the drop nearest the middle, when there is one between two fifths and two thirds", () => {
    expect(middleOf([], [{ t: 10 }, { t: 45 }, { t: 58 }, { t: 90 }], 100, [])).toMatchObject({ t: 45, drop: true });
    expect(middleOf([], [{ t: 39 }, { t: 66 }], 100, [])).toMatchObject({ t: 66, drop: true });
  });
  it("is on the first beat of the part nearest the middle when there is not", () => { expect(middleOf([{ start: 0 }, { start: 36 }, { start: 56 }, { start: 80 }], [{ t: 8 }, { t: 80 }], 100, [])).toMatchObject({ t: 56, drop: false }); });
  it("is on the bar nearest the middle when nothing begins near it", () => { expect(middleOf([{ start: 0 }, { start: 92 }], [], 100, [0, 24, 47, 52, 99])).toMatchObject({ t: 52, drop: false }); });
  it("keeps clear of something bigger that is already there", () => { const m = middleOf([{ start: 0 }, { start: 38 }], [{ t: 50 }], 100, [], { from: 40, to: 80, room: 1 }); expect(m!.t).toBe(38); });
  for (const [name, s] of Object.entries(shapes)) it(`happens exactly once in ${name}, in the middle, for anybody, and no other trip is planned`, () => {
    for (const artist of ["Travis Scott", "Somebody"]) for (const night of [0, 1, 2]) {
      const p = make(s, { artist, night }), holes = wild(p, "blackhole"); expect(holes).toHaveLength(1); expect(wild(p, "trip")).toHaveLength(0);
      const at = end(holes[0]) / p.duration; expect(at).toBeGreaterThanOrEqual(0.35); expect(at).toBeLessThanOrEqual(0.68); expect(holes[0].dur).toBeGreaterThan(2.9); expect(s.downbeats.some((d) => Math.abs(d - end(holes[0])) < 0.03)).toBe(true);
    }
  });
  it("still happens once in a song that ends with the two of them becoming one, and never during that", () => {
    const p = make(antidote, { album: "Rodeo" }), [hole] = wild(p, "blackhole"), last = p.drops.at(-1)!.t, beat = 60 / p.bpm; expect(wild(p, "blackhole")).toHaveLength(1); expect(end(hole) + 16 * beat).toBeLessThan(last - 32 * beat);
  });
});

describe("what kind of song it is", () => {
  it("hears it", () => { expect(make(antidote).role).toBe("pit"); expect(make(stargazing, { energy: 8.2 }).role).toBe("opener"); expect(make(slow, { energy: 6.4 }).role).toBe("slow"); });
  it("gives the first and last song of an album their place", () => { const base = { drops: [{ t: 50, strength: 1 }], duration: 100, energy: 9 }; expect(roleOf({ ...base, part: "open" })).toBe("opener"); expect(roleOf({ ...base, part: "close" })).toBe("closer"); expect(roleOf({ ...base, part: null })).toBe("pit"); });
});

describe("the rage pack", () => {
  const p = make(antidote);
  it("calls the pit in the build, and holds it open until they are back from the trip", () => {
    const [c] = wild(p, "callpit"), [hole] = wild(p, "blackhole"), beat = 60 / p.bpm; expect(wild(p, "callpit")).toHaveLength(1);
    expect(p.sections.some((s) => s.label === "build" && Math.abs(s.start - c.t) < 0.1)).toBe(true); expect(c.t).toBeLessThan(hole.t - 2); expect(end(c)).toBeCloseTo(end(hole) + 16 * beat, 1);
  });
  it("hands the last bar before the hardest drop to the crowd, and asks for it again after it", () => {
    const [bar] = wild(p, "takeover"), [again] = wild(p, "again"), [hole] = wild(p, "blackhole"), hard = p.drops.find((d) => Math.abs(d.t - end(bar)) < 0.05)!;
    expect(hard).toBeTruthy(); expect(hard.t).not.toBeCloseTo(end(hole), 1); expect(hard.t).toBeGreaterThan(end(hole)); expect(again.t).toBeGreaterThan(hard.t + 4); expect(again.t).toBeLessThan(hard.t + 32 * 60 / p.bpm + 1);
  });
  it("pulls you up once, with time for all of it", () => { const yours = wild(p, "yours"); expect(yours).toHaveLength(1); expect(yours[0].dur).toBeGreaterThan(8); expect(yours[0].dur).toBeLessThan(18); });
  it("opens three pits only in the hardest songs", () => { expect(wild(p, "threepits")).toHaveLength(1); expect(wild(make(antidote, { energy: 7.4 }), "threepits")).toHaveLength(0); });
  it("shoots them up out of the dark on the first drop of an opener", () => { const s = make(stargazing, { energy: 8.2 }), [u] = wild(s, "popup"); expect(u.t).toBe(0); expect(end(u)).toBeCloseTo(s.drops[0].t, 1); expect(wild(p, "popup")).toHaveLength(0); });
  it("leaves a slow song alone: phones, going up over everybody, hardly any fire, no pit", () => {
    const s = make(slow, { energy: 6.4 }); for (const k of ["callpit", "takeover", "threepits", "yours", "invade", "plunge", "dive", "slab", "fists"]) expect(wild(s, k), k).toHaveLength(0);
    expect(s.cues.some((c) => c.lane === "stage" && c.kind === "lift")).toBe(true); expect(s.cues.filter((c) => c.lane === "pyro" && c.kind !== "co2").length).toBeLessThanOrEqual(2); expect(s.cues.some((c) => c.lane === "crowd" && c.kind === "lights" && c.t > s.sections[1].start - 0.1 && c.t < s.duration * 0.7)).toBe(true); expect(s.cues.filter((c) => c.lane === "crowd").map((c) => c.kind)).not.toContain("pit");
  });
  it("starts on the island once in a while, not always, and is back in time for the first drop", () => {
    const s = song({ parts: [["intro", 16, 0.2], ["verse", 24, 0.6], ["build", 8, 0.4], ["drop", 16, 1], ["verse", 16, 0.5], ["drop", 16, 1], ["outro", 4, 0.1]] }), all = Array.from({ length: 60 }, (_, i) => make(s, { key: `song-${i}` })), some = all.filter((q) => wild(q, "island").length); expect(some.length).toBeGreaterThan(4); expect(some.length).toBeLessThan(30);
    for (const q of some) { const [c] = wild(q, "island"); expect(c.t).toBe(0); expect(end(c)).toBeLessThan(q.drops[0].t - 8.9); }
  });
  it("never runs two big things at once, and leaves the quiet parts alone", () => {
    for (const s of Object.values(shapes)) for (const energy of [5, 7.4, 9]) for (const night of [0, 1, 2, 3]) {
      const q = make(s, { energy, night }), big = q.cues.filter((c) => c.lane === "wild" && BIG.has(c.kind)).sort((a, b) => a.t - b.t);
      big.forEach((c, i) => { for (const d of big.slice(i + 1)) if (!(c.kind === "callpit" && d.kind === "blackhole")) expect(d.t, `${c.kind} ${c.t} / ${d.kind} ${d.t}`).toBeGreaterThanOrEqual(end(c) - 0.02); });
      for (const x of q.sections.filter((x) => x.label === "break")) { expect(q.cues.filter((c) => c.lane === "pyro" && c.t > x.start + 0.1 && c.t < x.end - 0.1)).toHaveLength(0); expect(q.cues.filter((c) => c.lane === "wild" && !["meteor", "blackhole", "callpit", "threepits"].includes(c.kind) && c.t > x.start + 0.1 && c.t < x.end - 0.1).map((c) => c.kind)).toEqual([]); }
    }
  });
});

describe("something ridiculous", () => {
  for (const [name, s] of Object.entries(shapes)) it(`happens by itself in ${name} once or twice, away from everything big, and never in a slow one`, () => {
    for (const night of [0, 1, 2, 3]) {
      const p = make(s, { night }), gags = wild(p, "gag"), big = p.cues.filter((c) => c.lane === "wild" && BIG.has(c.kind) && c.kind !== "plunge");
      if (p.spirit === "beauty") expect(gags.length).toBeLessThanOrEqual(1);
      expect(gags.length).toBeLessThanOrEqual(2); for (const g of gags) for (const b of big) expect(g.t + 12 <= b.t + 1 || g.t >= end(b) - 0.1).toBe(true);
    }
  });
  it("a beautiful song is one because it is soft, or because of whose it is", () => {
    expect(spiritOf({ energy: 5, role: "slow", heat: 1 })).toBe("beauty"); expect(spiritOf({ energy: 9.6, role: "pit", heat: 1 })).toBe("rage"); expect(spiritOf({ energy: 7.4, role: "closer", heat: 1 })).toBe("beauty"); expect(spiritOf({ energy: 7.4, role: "pit", heat: 1 })).toBe("rage");
    expect(spiritOf({ energy: 7.4, role: "pit", heat: 0.4 })).toBe("beauty"); expect(spiritOf({ energy: 8.6, role: "pit", heat: 0.4 })).toBe("rage");
  });
  it("nobody is hit, tripped or chased in a beautiful song, and it gets one thing out of its own bag", () => {
    let n = 0; for (let night = 0; night < 12; night++) { const p = make(song(), { energy: 5, night, artist: "Nobody" }); expect(p.spirit).toBe("beauty"); for (const k of ["slip", "chase", "two", "leak", "flop", "slab", "fists", "invade"]) expect(wild(p, k), k).toHaveLength(0); n += wild(p, "gag").length; } expect(n).toBeGreaterThan(8);
  });
  it("is somewhere else tomorrow night, and always there in an ordinary song", () => { const at = [0, 1, 2, 3, 4, 5].map((night) => wild(make(song(), { night }), "gag").map((c) => c.t).join()); expect(at.every(Boolean)).toBe(true); expect(new Set(at).size).toBeGreaterThan(1); });
});
