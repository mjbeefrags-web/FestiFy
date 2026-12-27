import { describe, expect, it } from "vitest";
import { Keep, LONG, slice, type Tape } from "./keep";

describe("the last fifteen seconds", () => {
  it("cuts an upright picture out of the middle, whatever shape the screen is", () => {
    expect(slice(1920, 1080)).toEqual({ x: 656.25, y: 0, w: 607.5, h: 1080 });
    const tall = slice(400, 900); expect(tall.x).toBe(0); expect(tall.w).toBe(400); expect(tall.h).toBeCloseTo(711.1, 1); expect(tall.y).toBeCloseTo((900 - tall.h) / 2, 5);
  });
  const rig = () => { let made = 0, now = 0; const alive = new Set<number>(); const k = new Keep((): Tape => { const id = ++made, from = now; alive.add(id); return { stop: async () => { alive.delete(id); return new Blob([`${id}:${now - from}`]); }, drop: () => { alive.delete(id); } }; }); return { k, alive, run(s: number) { for (const end = now + s; now < end - 1e-9;) { now += 0.25; k.tick(0.25); } }, get made() { return made; } }; };
  it("always has the last fifteen seconds once it has been going that long, on two tapes at most", async () => {
    const r = rig(); expect(r.k.has).toBe(0); r.run(4); expect(r.k.has).toBeCloseTo(3.75, 5); // the tape goes in on the first tick
    for (let i = 0; i < 40; i++) { r.run(3.5); expect(r.alive.size).toBeLessThanOrEqual(2); if (i > 4) { expect(r.k.has).toBeGreaterThanOrEqual(LONG); expect(r.k.has).toBeLessThanOrEqual(LONG * 2 + 0.3); } }
    const had = r.k.has, text = await (await r.k.save())!.text(); expect(Number(text.split(":")[1])).toBeCloseTo(had, 5);
  });
  it("carries on after you save, and lets everything go at the end", async () => { const r = rig(); r.run(20); await r.k.save(); r.run(20); expect(r.k.has).toBeGreaterThanOrEqual(LONG); r.k.dispose(); expect(r.alive.size).toBe(0); expect(await r.k.save()).toBeNull(); });
});
