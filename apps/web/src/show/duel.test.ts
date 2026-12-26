import { describe, expect, it } from "vitest";
import { duel, duelPlan, type DuelSong } from "./duel";
import { song } from "./fixture";

const s = song(), bar = 240 / s.bpm, base: DuelSong = { duration: s.duration, bpm: s.bpm, sections: s.sections, drops: s.drops, show: null };
const plan = duelPlan(base), all = (p = plan, step = bar / 4) => Array.from({ length: Math.floor(s.duration / step) }, (_, i) => ({ t: i * step, d: duel(p, i * step, i) }));

describe("the fight in the sky", () => {
  it("is there from the first bar, and starts swinging on the first drop", () => {
    expect(duel(plan, bar, 4).up).toBeGreaterThan(0); expect(duel(plan, bar, 4).phase).toBe("stirs");
    expect(duel(plan, s.drops[0].t + bar * 2, 8).phase).toBe("fight"); expect(duel(plan, s.drops[0].t + bar * 2, 8).up).toBeGreaterThan(0.95);
  });
  it("goes: stirs, fight, trance, clap, down, raps, merged, and never back", () => { const seen: string[] = []; for (const { d } of all()) if (seen.at(-1) !== d.phase) seen.push(d.phase); expect(seen).toEqual(["stirs", "fight", "trance", "clap", "down", "raps", "merged"]); });
  it("comes down to the stage, his own size, in time to rap from the first beat of the last drop", () => {
    const at = s.drops.at(-1)!.t, beat = bar / 4, before = duel(plan, at - 14 * beat, 0), landed = duel(plan, at - 0.05, 0), raps = duel(plan, at + 0.05, 0);
    expect(before.down).toBe(0); expect(landed.phase).toBe("down"); expect(landed.down).toBeGreaterThan(0.99); expect(raps.phase).toBe("raps"); expect(raps.down).toBe(1); expect(raps.up).toBe(1);
  });
  it("lets the big one rap, with the one it came out of standing there staring at it, while the whole tree grows", () => {
    const f = all().filter((x) => x.d.phase === "raps"); expect(f.length).toBeGreaterThanOrEqual(32); expect(new Set(f.map((x) => x.d.giant)).size).toBeGreaterThan(3); expect(f.every((x) => x.d.giant.startsWith("a."))).toBe(true); expect(f.every((x) => x.d.hero === "a.gaze" && x.d.eyes === 1)).toBe(true);
    expect(f[0].d.tree).toBeLessThan(0.3); expect(f.at(-1)!.d.tree).toBeGreaterThan(0.95);
  });
  it("gives the stage back afterwards", () => { const d = duel(plan, s.drops.at(-1)!.t + bar * (plan.rap / 4 + 3), 0); expect(d.phase).toBe("merged"); expect(d.hero).toBeNull(); expect(d.up).toBe(0); });
  it("has an answer on stage for every blow, and they change", () => {
    const f = all().filter((x) => x.d.phase === "fight"), blows = f.filter((x) => ["g.punch", "g.slam", "g.kick", "g.smash", "g.stamp"].includes(x.d.giant)); expect(new Set(blows.map((x) => x.d.giant)).size).toBe(5); expect(blows.length).toBeGreaterThan(8);
    for (const { d } of blows) expect(["a.duck", "a.hit"]).toContain(d.hero); for (const { d } of f.filter((x) => x.d.giant === "g.reel")) expect(["a.swing", "a.shove"]).toContain(d.hero); expect(all().filter((x) => x.d.phase === "down").every((x) => x.d.hero === "a.trance" || x.d.hero === "a.gaze")).toBe(true);
    expect(new Set(f.map((x) => x.d.giant)).size).toBeGreaterThan(4); expect(f.some((x) => x.d.hero === null)).toBe(true);
  });
  it("rages between rounds, and always stops afterwards to stare straight at you", () => {
    const long = duelPlan({ duration: 400, bpm: 120, sections: [{ start: 0, end: 208, label: "verse", energy: 0.4 }, { start: 208, end: 400, label: "drop", energy: 1 }], drops: [{ t: 16 }], show: { part: "middle", no: 7, of: 14 } as never }), bars = Array.from({ length: 190 }, (_, i) => duel(long, 17 + i * 2, 34 + i * 4).giant);
    const runs = bars.filter((g, i) => g !== bars[i - 1]); for (const g of ["g.whip", "g.stare", "g.hurl", "g.breathe"]) expect(runs, g).toContain(g);
    runs.forEach((g, i) => { if (g === "g.whip" && i + 1 < runs.length) expect(runs[i + 1]).toBe("g.stare"); });
  });
  it("starts his long moves at their beginning, and never cuts one short", () => { const p = duelPlan({ ...base, show: { part: "middle", no: 7, of: 14 } as never }); for (let bar_ = 0; bar_ < 60; bar_ += 2) { const at = (b: number) => duel(p, s.drops[0].t + 1 + (bar_ % 6) * 0.01, b).giant, g = at(bar_ * 4 + 0.1); if (["g.whip", "g.stare", "g.hurl", "g.breathe"].includes(g)) expect(at(bar_ * 4 + 7.9)).toBe(g); else expect(["g.whip", "g.stare", "g.hurl", "g.breathe"]).not.toContain(at(bar_ * 4 + 4.1)); } });
  it("lands on the second beat of the bar, once", () => { const hits = all().filter((x) => x.d.phase === "fight").map((x, i) => ({ i, beat: Math.round(x.t / (bar / 4)), blow: x.d.blow })).filter((x) => x.blow); expect(hits.length).toBeGreaterThan(4); for (const h of hits) expect(h.beat % 4).toBe(2); });
  it("puts him in a trance before a single root shows, eyes first, then the clapping, then the tree", () => {
    const x = all(), first = (f: (d: ReturnType<typeof duel>) => boolean) => x.find((q) => f(q.d))!.t;
    expect(first((d) => d.hero === "a.trance")).toBeLessThan(first((d) => d.eyes > 0.5)); expect(first((d) => d.eyes > 0.5)).toBeLessThanOrEqual(first((d) => d.giant === "g.clap") + bar); expect(first((d) => d.giant === "g.clap")).toBeLessThanOrEqual(first((d) => d.tree > 0.02));
  });
  it("only ever grows, and is in full flower by the end", () => { let last = 0; for (const { d } of all()) { expect(d.tree).toBeGreaterThanOrEqual(last - 1e-9); last = d.tree; } expect(last).toBeGreaterThan(0.99); });
  it("pours the big one into him: gone from the stage, still in his eyes", () => { const d = duel(plan, s.drops.at(-1)!.t + bar * (plan.rap / 4 + 3), 0); expect(d.up).toBe(0); expect(d.eyes).toBe(1); });
});

describe("over a whole album", () => {
  const night = (no: number) => duelPlan({ ...base, show: { part: no === 14 ? "close" : no === 1 ? "open" : "middle", no, of: 14 } as never });
  it("fights on through the night and only merges in the last song", () => { for (const no of [1, 7, 13]) expect(all(night(no)).some((x) => x.d.tree > 0 || x.d.phase === "merged"), `${no}`).toBe(false); expect(all(night(14)).at(-1)!.d.tree).toBeGreaterThan(0.99); });
  it("comes closer as the night goes on", () => { const up = (no: number) => Math.max(...all(night(no)).map((x) => x.d.up)); expect(up(1)).toBeLessThan(up(7)); expect(up(7)).toBeLessThan(up(13)); });
});

it("copes with a song that has no drop at all, or one right at the start", () => {
  for (const drops of [[], [{ t: 2, strength: 1 }]]) { const p = duelPlan({ ...base, drops, sections: [{ start: 0, end: s.duration, label: "verse", energy: 0.5 }] as never }), x = all(p); expect(x.at(-1)!.d.tree).toBeGreaterThan(0.99); expect(x.some((q) => q.d.phase === "fight")).toBe(true); }
});
