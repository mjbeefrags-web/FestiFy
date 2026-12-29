import { describe, expect, it } from "vitest";
import { Clock } from "./clock";
import type { DreamCue } from "./types";
import type { ShowScript } from "../festival/analysis/analyze";
import { Fall } from "./fall";
import { dreamKey, dreamOf } from "./match";
import { RODEO } from "./rodeo";
import { SongMap } from "./song";
import { Timeline, fit, snap } from "./timeline";

const script = (duration = 120): ShowScript => {
  const fps = 20, n = duration * fps, loud = (i: number) => (i / fps > 60 ? 220 : 60);
  return {
    v: 3, duration, bpm: 120, beats: Array.from({ length: duration * 2 }, (_, i) => i / 2), downbeats: Array.from({ length: duration / 2 }, (_, i) => i * 2),
    sections: [{ start: 0, end: 60, label: "verse", energy: .3 }, { start: 60, end: duration, label: "drop", energy: .9 }], drops: [{ t: 60, strength: 1 }],
    env: { fps, energy: Array.from({ length: n }, (_, i) => loud(i)), bass: Array.from({ length: n }, (_, i) => loud(i)), treble: Array.from({ length: n }, () => 100), vocal: Array.from({ length: n }, (_, i) => (i % 40 < 20 ? 200 : 0)) },
    accents: [], lufs: -10,
  };
};

describe("which songs are part of the dream", () => {
  it("knows the album's songs however the file is titled", () => {
    expect(dreamKey({ title: "Oh My Dis Side (feat. Quavo)", artist: "Travis Scott" })).toBe("oh-my-dis-side");
    expect(dreamKey({ title: "Maria Im Drunk", artist: "Travis Scott", album: "Rodeo" })).toBe("maria-im-drunk");
    expect(dreamKey({ title: "Maria I’m Drunk [Explicit]", artist: "Travi$ Scott" })).toBe("maria-im-drunk");
    expect(dreamKey({ title: "Ok Alright (feat. ScHoolboy Q)", artist: "Travis Scott, ScHoolboy Q" })).toBe("ok-alright");
    expect(dreamKey({ title: "Travis Scott - 90210 ft. Kacy Hill (Official Audio)", artist: "Travis Scott" })).toBe("90210");
    expect(dreamKey({ title: "Night Call", artist: "Travis Scott", album: "Rodeo" })).toBe("nightcrawler");
  });
  it("leaves other people's songs with the same name alone", () => {
    expect(dreamKey({ title: "Impossible", artist: "James Arthur" })).toBeNull();
    expect(dreamKey({ title: "Wasted", artist: "Carrie Underwood", album: "Some Hearts" })).toBeNull();
    expect(dreamKey({ title: "Skyfall", artist: "Travis Scott", album: "Days Before Rodeo" })).toBeNull();
    expect(dreamKey(null)).toBeNull();
  });
  it("finds the album among a library's songs, in the album's own order", () => {
    const songs = [["Never Catch Me", 1], ["Antidote", 2], ["Pornography", 3], ["Antidote", 4], ["Something else", 5]].map(([title, id]) => ({ title: String(title), id: Number(id), artist: "Travis Scott", album: "Rodeo" }));
    expect(dreamOf(songs).map((s) => s.id)).toEqual([3, 2, 1]);
  });
});

describe("what is known about a moment of a song", () => {
  it("is the same however you got there", () => {
    const a = new SongMap(script()), b = new SongMap(script());
    for (let t = 0; t < 90; t += .016) a.at(t);
    expect(a.at(71.3)).toEqual(b.at(71.3));
    a.at(118); a.at(2);
    expect(a.at(71.3)).toEqual(b.at(71.3));
  });
  it("travels further where the song is louder, and never backwards", () => {
    const m = new SongMap(script()), step = (t: number) => m.at(t + 1).go - m.at(t).go;
    expect(step(90)).toBeGreaterThan(step(20) * 1.5);
    for (let t = -30; t < 150; t += .7) expect(m.at(t + .7).go).toBeGreaterThan(m.at(t).go);
  });
  it("goes on quietly before the first second and after the last", () => {
    const m = new SongMap(script());
    for (const t of [-40, -1, 121, 160]) { const { known, word, ...h } = m.at(t); expect(Object.values(word).every(Number.isFinite)).toBe(true); expect(known).toBe(true); expect(Object.values(h).every(Number.isFinite)).toBe(true); expect(h.kick).toBeLessThan(.2); }
    expect(m.at(-.001).go).toBeCloseTo(m.at(0).go, 1);
  });
  it("hits on the beat and lets go before the next", () => {
    const m = new SongMap(script());
    expect(m.at(80.01).kick).toBeGreaterThan(.7); expect(m.at(80.45).kick).toBeLessThan(.25);
    expect(m.at(80.25).beatPhase).toBeCloseTo(.5, 1); expect(m.at(81).bar).toBe(40);
  });
  it("still works when nobody has analysed the song", () => {
    const m = new SongMap(null, 200, 96), { known, word, ...h } = m.at(50); expect(word.hit).toBe(0);
    expect(Object.values(h).every(Number.isFinite)).toBe(true); expect(known).toBe(false); expect(m.at(60).go).toBeGreaterThan(h.go);
  });
});

describe("the clock", () => {
  it("runs smoothly on a player that only says the time every 40 ms", () => {
    const c = new Clock(); let last = c.tick(10, 0, true, 1), worst = 0;
    for (let i = 1; i < 600; i++) { const real = 10 + i / 60, t = c.tick(Math.floor(real / .04) * .04, 1 / 60, true, 1); if (i > 60) { worst = Math.max(worst, Math.abs((t - last) * 60 - 1)); expect(Math.abs(t - real)).toBeLessThan(.05); } last = t; }
    expect(worst).toBeLessThan(.12);
  });
  it("is exactly where the player is when it is held, and after a jump", () => {
    const c = new Clock(); c.tick(10, 0, true, 1); c.tick(10.01, 1 / 60, true, 1); expect(c.tick(10.03, .016, false, 1)).toBe(10.03); expect(c.tick(200, .016, true, 1)).toBe(200); expect(c.tick(3, .016, true, 1)).toBe(3);
  });
  it("doesn't run away from a player that has stalled", () => { const c = new Clock(); c.tick(5, 0, true, 1); let t = 0; for (let i = 0; i < 300; i++) t = c.tick(5, 1 / 60, true, 1); expect(t - 5).toBeLessThan(.3); });
});

describe("a written timeline", () => {
  const cues: DreamCue[] = [{ t: 0, name: "a", set: { open: 0, warm: .2 } }, { t: 10, name: "b", over: 4, set: { open: 1 } }, { t: 12, name: "c", over: 2, set: { open: 0 } }, { t: 60, name: "d", over: 1, on: "drop", set: { warm: 1 } }];
  it("holds, moves, and carries on from wherever it was interrupted", () => {
    const l = new Timeline(cues);
    expect(l.at(9.9).open).toBe(0); expect(l.at(12).open).toBeCloseTo(.5, 2); expect(l.at(13).open).toBeCloseTo(.25, 2); expect(l.at(20).open).toBe(0); expect(l.at(20).warm).toBe(.2); expect(l.at(70).warm).toBe(1);
  });
  it("gives the first values before the song starts and says which cue it is in", () => {
    const l = new Timeline(cues); expect(l.at(-20)).toMatchObject({ open: 0, warm: .2 }); expect(l.name(11)).toBe("b"); expect(l.name(-3)).toBe("a"); expect(l.since(15)).toBe(3);
  });
  it("moves a cue onto the drop it was written for, and no other cue", () => {
    const s = script(); s.drops = [{ t: 61.4, strength: 1 }];
    expect(snap(cues, s).map((c) => c.t)).toEqual([0, 10, 12, 61.4]);
    s.drops = [{ t: 80, strength: 1 }]; expect(snap(cues, s)[3].t).toBe(60); expect(snap(cues, null)).toEqual(cues);
  });
  it("only squeezes itself when the recording really is another length", () => {
    expect(fit(cues, 120, 122)).toEqual(cues); expect(fit(cues, 120, 30)[3].t).toBe(15); expect(fit(cues, 120, NaN)).toEqual(cues);
  });
});

describe("falling from one world into the next", () => {
  const at = (f: Fall, id: string, here: string | null, next: string | null, t: number, left: number) => f.at({ id, here, next, t, left });
  it("sends the next world's things ahead, then opens, then closes behind you, without a jump", () => {
    const f = new Fall(); let last = 0;
    at(f, "1", "a", "b", 0, 200); at(f, "1", "a", "b", 60, 140);
    expect(at(f, "1", "a", "b", 100, 100)).toMatchObject({ from: "a", to: null, open: 0, near: 0 });
    expect(at(f, "1", "a", "b", 180, 20)).toMatchObject({ from: "a", to: "b", open: 0 }); expect(at(f, "1", "a", "b", 180, 20).near).toBeGreaterThan(.2);
    for (let left = 16; left > 0; left -= .02) { const s = at(f, "1", "a", "b", 200 - left, left); expect(s.open).toBeGreaterThanOrEqual(last); expect(s.open - last).toBeLessThan(.01); last = s.open; }
    expect(last).toBeCloseTo(.5, 1);
    for (let t = 0; t < 7; t += .02) { const s = at(f, "2", "b", "c", t, 200 - t); expect(s.open).toBeGreaterThanOrEqual(last - 1e-9 - (s.to === null ? 1 : 0)); if (s.to) { expect(s).toMatchObject({ from: "a", to: "b" }); last = s.open; } }
    expect(at(f, "2", "b", "c", 7.5, 190)).toMatchObject({ from: "b", to: null, open: 0 });
  });
  it("holds still while the song is held, whatever the clock on the wall does", () => {
    const f = new Fall(); at(f, "1", "a", "b", 10, 100); const s = at(f, "2", "b", "c", 1.5, 100); for (let i = 0; i < 50; i++) expect(at(f, "2", "b", "c", 1.5, 100)).toEqual(s);
  });
  it("still falls when you skip, only quicker", () => {
    const f = new Fall(); at(f, "1", "a", "b", 30, 100);
    expect(at(f, "7", "g", "h", .02, 100)).toMatchObject({ from: "a", to: "g" }); expect(at(f, "7", "g", "h", .02, 100).open).toBeLessThan(.05); expect(at(f, "7", "g", "h", 2, 98).open).toBeGreaterThan(.3); expect(at(f, "7", "g", "h", 4.5, 95).to).toBeNull();
  });
  it("starts in the middle of a song without a fall, and comes back to an earlier second without one", () => {
    const f = new Fall(); expect(at(f, "1", "a", "b", 90, 100)).toMatchObject({ from: "a", to: null }); at(f, "2", "b", "c", 20, 100); expect(at(f, "2", "b", "c", 1, 119)).toMatchObject({ from: "b", to: null });
  });
  it("wakes up when what comes next isn't in the dream", () => {
    const f = new Fall(); at(f, "1", "a", null, 10, 100); expect(at(f, "1", "a", null, 105, 5)).toMatchObject({ from: "a", to: "wake" }); expect(at(f, "2", null, null, 9, 100)).toMatchObject({ from: "wake", to: null });
  });
  it("doesn't fall out of a song into the same song", () => {
    const f = new Fall(); at(f, "1", "a", "a", 10, 100); expect(at(f, "1", "a", "a", 105, 5)).toMatchObject({ from: "a", to: null, near: 0 }); expect(at(f, "1b", "a", "a", 0, 110)).toMatchObject({ from: "a", to: null });
  });
});

describe("RODEO", () => {
  it("has sixteen worlds, each with a law, a shape to fall through and things to send ahead, all of them its own", () => {
    expect(RODEO).toHaveLength(16);
    for (const pick of [(d: typeof RODEO[0]) => d.key, (d: typeof RODEO[0]) => d.world.name, (d: typeof RODEO[0]) => d.world.law, (d: typeof RODEO[0]) => d.entrance.shape, (d: typeof RODEO[0]) => d.world.palette.join()]) expect(new Set(RODEO.map(pick)).size).toBe(16);
    for (const d of RODEO) expect(d.entrance.heralds.length, d.key).toBeGreaterThan(0);
  });
  it("has a timeline for every song that starts at nothing, moves forward and stays inside the song", () => {
    for (const d of RODEO) {
      const ts = d.timeline.map((c) => c.t); expect(ts[0], d.key).toBe(0); expect(ts, d.key).toEqual([...ts].sort((a, b) => a - b)); expect(ts.at(-1)!, d.key).toBeLessThan(d.duration); expect(ts.length, d.key).toBeGreaterThan(5);
      const first = Object.keys(d.timeline[0].set).sort(); for (const c of d.timeline) for (const k of Object.keys(c.set)) expect(first, `${d.key} ${c.name} ${k}`).toContain(k);
    }
  });
});
