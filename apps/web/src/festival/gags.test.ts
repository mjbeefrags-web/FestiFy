import { describe, expect, it } from "vitest";
import { Bag, CHAOS, chase, chaseFor, duckAt, flop, flopFor, GAG, saucer, slip, swell, toppled, turnedOver } from "./gags";

const run = (to: number, f: (t: number) => void) => { for (let t = 0; t <= to; t += 1 / 30) f(t); };

describe("the chaos bag", () => {
  it("shows you all of them before any of them comes back", () => {
    const b = new Bag(7), seen = CHAOS.map(() => b.draw()); expect(new Set(seen).size).toBe(CHAOS.length);
  });
  it("never does the same one twice running, not even when the bag is filled again", () => {
    for (let s = 0; s < 40; s++) { const b = new Bag(s); let was = ""; for (let i = 0; i < 60; i++) { const x = b.draw(); expect(x).not.toBe(was); was = x; } }
  });
  it("leaves out what there is no room for just now, and still has something", () => {
    const b = new Bag(3), no = new Set(["sneeze", "moon"] as const); for (let i = 0; i < 40; i++) expect(no.has(b.draw(no) as "moon")).toBe(false);
  });
  it("is over in a quarter of a minute", () => { for (const id of CHAOS) { expect(GAG[id].seconds).toBeGreaterThan(3); expect(GAG[id].seconds).toBeLessThanOrEqual(17); } });
});

describe("the shapes of the jokes", () => {
  it("heads pop up fast, go past where they were going, and are ordinary again at the end", () => {
    expect(swell(0, 10)).toBe(0); expect(swell(10, 10)).toBe(0); let top = 0; run(1, (t) => { top = Math.max(top, swell(t, 10)); }); expect(top).toBeGreaterThan(1.05); expect(swell(5, 10)).toBeCloseTo(1, 1);
  });
  it("upside down is all the way over, slowly enough to follow, and back", () => {
    expect(turnedOver(0, 8)).toBe(0); expect(turnedOver(4, 8)).toBeCloseTo(Math.PI); expect(turnedOver(8, 8)).toBeCloseTo(Math.PI * 2); let was = 0; run(8, (t) => { const a = turnedOver(t, 8); expect(a - was).toBeGreaterThanOrEqual(-1e-9); expect((a - was) * 30).toBeLessThan(4.8); was = a; });
  });
  it("he slips, lies there long enough to be funny, and gets up", () => {
    expect(slip(0).tip).toBe(0); expect(slip(0.9).tip).toBe(1); expect(slip(2.4).tip).toBe(1); expect(slip(GAG.slip.seconds).tip).toBe(0); run(GAG.slip.seconds, (t) => expect(slip(t).y).toBeGreaterThanOrEqual(0));
  });
  it("the guard is always behind, and never catches anybody", () => {
    run(chaseFor, (t) => { const c = chase(t); if (c.fan && c.guard) expect(Math.hypot(c.fan.x - c.guard.x, c.fan.z - c.guard.z)).toBeGreaterThan(1.1); });
  });
  it("they run on the stage, not off it, until the fan jumps", () => {
    run(chaseFor, (t) => { const { guard } = chase(t); if (guard && guard.clip === "run") { expect(Math.abs(guard.x)).toBeLessThan(14.1); expect(guard.z).toBeGreaterThan(-4); expect(guard.z).toBeLessThan(7); } });
  });
  it("nobody moves faster than somebody could", () => {
    for (const who of ["fan", "guard"] as const) { let was: { x: number; z: number } | null = null; run(chaseFor, (t) => { const g = chase(t)[who]; if (g && was) expect(Math.hypot(g.x - was.x, g.z - was.z) * 30).toBeLessThan(13); was = g; }); }
  });
  it("the saucer takes one, thinks about it, and puts them back", () => {
    let top = 0, seen = false; run(GAG.ufo.seconds, (t) => { const s = saucer(t); if (s.taken) { seen = true; top = Math.max(top, s.taken.y); } }); expect(seen).toBe(true); expect(top).toBeGreaterThan(8); expect(saucer(0.5).taken).toBeNull(); expect(saucer(GAG.ufo.seconds).taken).toBeNull();
  });
  it("the duck comes in from the back and is gone before the stage", () => { expect(duckAt(0).z).toBeGreaterThan(60); expect(duckAt(GAG.duck.seconds).z).toBeGreaterThan(12); expect(duckAt(GAG.duck.seconds / 2).size).toBe(1); expect(duckAt(GAG.duck.seconds).size).toBe(0); });
  it("nobody catches him: on the floor first, up on their hands after", () => {
    const low = Array.from({ length: Math.floor(flopFor * 30) }, (_, i) => flop(i / 30, 4)!).filter(Boolean); const floor = low.findIndex((g) => g.y < 0.4); expect(floor).toBeGreaterThan(0); expect(low.slice(floor).some((g) => g.y > 1.8 && g.tip !== 0)).toBe(true); expect(flop(flopFor + 0.1, 4)).toBeNull();
  });
  it("people who are knocked over go down at once and are back on their feet", () => { expect(toppled(0)).toBe(0); expect(toppled(0.5)).toBeGreaterThan(0.9); expect(toppled(3.4)).toBe(0); });
});
