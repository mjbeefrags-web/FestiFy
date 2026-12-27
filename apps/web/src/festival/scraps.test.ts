import { describe, expect, it } from "vitest";
import { Bag, bagFor, CHAOS, GAG, type Runner } from "./gags";
import { brawlers, FALLOUT, leak, leakBangs, pairBangs, scrap, SCRAPS, scrapFor, two, twoBangs, waltz, lanternAt, whaleAt } from "./scraps";

const run = (to: number, f: (t: number) => void) => { for (let t = 0; t <= to; t += 1 / 30) f(t); }, apart = (a: Runner, b: Runner) => Math.hypot(a.x - b.x, a.z - b.z);
/** Nobody jumps from one place to another between two pictures. */
const walks = (to: number, who: (t: number) => Runner | null, most: number) => { let was: Runner | null = null; run(to, (t) => { const g = who(t); if (g && was) expect(Math.hypot(g.x - was.x, g.y - was.y, g.z - was.z) * 30, `at ${t.toFixed(2)}`).toBeLessThan(most); was = g; }); };

describe("two bags, for two kinds of song", () => {
  it("a hard song gets fists, a beautiful one never does", () => {
    for (const id of ["brawl", "leak", "two", "sneeze", "slip"] as const) { expect(bagFor("rage")).toContain(id); expect(bagFor("beauty")).not.toContain(id); }
    for (const id of ["whale", "lanterns", "waltz"] as const) { expect(bagFor("beauty")).toContain(id); expect(bagFor("rage")).not.toContain(id); }
  });
  it("everything is in one of them", () => { for (const id of CHAOS) expect(bagFor("rage").includes(id) || bagFor("beauty").includes(id)).toBe(true); });
  it("draws only from the bag it is given, and changes bags when the song does", () => {
    const b = new Bag(5); for (let i = 0; i < 30; i++) expect(bagFor("beauty")).toContain(b.draw(new Set(), bagFor("beauty"))); for (let i = 0; i < 30; i++) expect(bagFor("rage")).toContain(b.draw(new Set(), bagFor("rage")));
  });
});

describe("a scrap in the crowd", () => {
  const at = { x: 11, z: 25, turn: 0.7 };
  it("ends with the two of them holding each other up", () => { for (let k = 0; k < SCRAPS; k++) { const [a, b] = scrap(scrapFor - 1.2, k, at); expect(a?.clip).toBe("b.hug"); expect(b?.clip).toBe("b.hug"); expect(a!.tip).toBe(0); expect(b!.tip).toBe(0); expect(apart(a!, b!)).toBeLessThan(0.9); } });
  it("puts somebody on the floor every time, and never leaves them there", () => { for (let k = 0; k < SCRAPS; k++) { let low = 0; run(scrapFor, (t) => { for (const g of scrap(t, k, at)) if (g && Math.abs(g.tip) > 0.95) low += 1 / 30; }); expect(low, `kind ${k}`).toBeGreaterThan(1); } });
  it("a fist lands when they are close enough to be hit", () => { for (let k = 0; k < SCRAPS; k++) for (const q of pairBangs(k)) if (q.kind === "punch" || q.kind === "smash") { const [a, b] = scrap(q.t, k, at); expect(apart(a!, b!), `kind ${k}`).toBeLessThan(1.3); } });
  it("a bottle gets broken in at least one of them, and is not in the hand after", () => {
    const k = Array.from({ length: SCRAPS }, (_, i) => i).find((i) => pairBangs(i).some((q) => q.kind === "smash"))!; expect(k).toBeDefined(); const q = pairBangs(k).find((x) => x.kind === "smash")!;
    const holds = (t: number) => scrap(t, k, at).some((g) => g?.hold === 11); expect(holds(q.t - 0.2)).toBe(true); expect(holds(q.t + 0.1)).toBe(false);
  });
  it("nobody teleports", () => { for (let k = 0; k < SCRAPS; k++) for (const i of [0, 1]) walks(scrapFor, (t) => scrap(t, k, at)[i], 11); });
  it("a brawl is four of them at once, near each other but not in each other", () => {
    run(GAG.brawl.seconds, (t) => { const all = brawlers(t); expect(all).toHaveLength(8); for (let i = 0; i < 8; i += 2) for (let j = i + 2; j < 8; j++) { const a = all[i], b = all[j]; if (a && b) expect(apart(a, b)).toBeGreaterThan(0.5); } });
    expect(brawlers(GAG.brawl.seconds).every((g) => g === null)).toBe(true);
  });
});

describe("the one who couldn't wait", () => {
  const T = GAG.leak.seconds;
  it("aims at his shoes, and he finds out", () => { const q = leak(3); expect(q.arc).not.toBeNull(); expect(Math.hypot(q.arc!.to.x - q.hero!.x, q.arc!.to.z - q.hero!.z)).toBeLessThan(0.6); expect(q.fan!.clip).toBe("b.leak"); expect(leak(1).arc).toBeNull(); });
  it("chases him round, close and never close enough", () => { let n = 0; run(T, (t) => { const q = leak(t); if (q.hero?.clip === "b.panic" && q.fan?.clip === "run") { n++; expect(apart(q.hero, q.fan)).toBeGreaterThan(1.2); expect(apart(q.hero, q.fan)).toBeLessThan(7); } }); expect(n).toBeGreaterThan(60); });
  it("three of security land on him, one after the other", () => { const lands = leakBangs.filter((x) => x.kind === "thud"); expect(lands).toHaveLength(3); const q = leak(lands[2].t + 0.5); expect(q.guards).toHaveLength(3); for (const g of q.guards) expect(Math.abs(g!.tip)).toBe(1); const y = q.guards.map((g) => g!.y); expect(y[1]).toBeGreaterThan(y[0]); expect(y[2]).toBeGreaterThan(y[1]); });
  it("he goes back to his song before it is over, and the stage is clear at the end", () => { expect(leak(T - 3).hero).toBeNull(); const q = leak(T); expect(q.fan).toBeNull(); expect(q.guards.every((g) => g === null)).toBe(true); });
  it("nobody teleports", () => { walks(T, (t) => leak(t).hero, 12); walks(T, (t) => leak(t).fan, 12); for (const i of [0, 1, 2]) walks(T, (t) => leak(t).guards[i], 16); });
});

describe("the one who picked the wrong man", () => {
  const T = GAG.two.seconds;
  it("two punches, no more, both within reach", () => { const p = twoBangs.filter((x) => x.kind === "punch"); expect(p).toHaveLength(2); for (const x of p) { const q = two(x.t); expect(q.hero!.clip).toBe("b.onetwo"); expect(apart(q.hero!, q.fan!)).toBeLessThan(1.4); } });
  it("he is chased first", () => { let n = 0; run(twoBangs[0].t, (t) => { if (two(t).hero?.clip === "a.run") n++; }); expect(n).toBeGreaterThan(60); });
  it("one is flat on his back, the other is singing again within a second", () => { const last = twoBangs.filter((x) => x.kind === "punch")[1].t; expect(two(last + 1.2).hero).toBeNull(); expect(two(last + 1.2).fan!.tip).toBe(1); });
  it("somebody comes and takes him away", () => { expect(two(T - 0.5).guard!.clip).toBe("b.tow"); expect(two(T).fan).toBeNull(); expect(two(T).guard).toBeNull(); });
  it("nobody teleports", () => { walks(T, (t) => two(t).hero, 12); walks(T, (t) => two(t).fan, 13); walks(T, (t) => two(t).guard, 12); });
});

describe("the beautiful version", () => {
  it("security catches the fan, and they dance", () => { const T = GAG.waltz.seconds, q = waltz(T / 2); expect(q.fan!.clip).toBe("b.hug"); expect(q.guard!.clip).toBe("b.hug"); expect(apart(q.fan!, q.guard!)).toBeLessThan(0.9); walks(T, (t) => waltz(t).fan, 9); walks(T, (t) => waltz(t).guard, 9); expect(waltz(T).fan).toBeNull(); });
  it("stars go round a head that has been hit, for a while", () => { expect(FALLOUT).toBeGreaterThan(1); });
});

describe("what goes by overhead", () => {
  it("the whale is over everybody's heads the whole way, never jumps, and is out from the start to the end", () => { let was = whaleAt(0)!; for (let t = 0; t < GAG.whale.seconds; t += 1 / 30) { const w = whaleAt(t)!; expect(w.y).toBeGreaterThan(9); expect(Math.hypot(w.x - was.x, w.y - was.y, w.z - was.z)).toBeLessThan(0.6); was = w; } expect(whaleAt(-1)).toBeNull(); expect(whaleAt(GAG.whale.seconds + 0.1)).toBeNull(); });
  it("lanterns leave somebody's hands one after another and only ever go up", () => { const out = (t: number) => Array.from({ length: 170 }, (_, i) => lanternAt(t, i)).filter(Boolean).length; expect(out(0.5)).toBeLessThan(out(3)); expect(out(3)).toBeLessThan(out(7)); for (let i = 0; i < 170; i += 7) { let y = 0; for (let t = 0; t < 16; t += 0.25) { const q = lanternAt(t, i); if (q) { expect(q.y).toBeGreaterThan(y); y = q.y; } } } });
});
