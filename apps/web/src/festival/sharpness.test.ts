import { expect, test } from "vitest";
import { frameGap, Pace, Sharpness } from "./sharpness";

const run = (s: Sharpness, fps: number, seconds: number) => { for (let i = 0; i < fps * seconds; i++) s.tick(1 / fps); };

test("a slow machine gets a softer picture, but never softer than the floor", () => {
  const s = new Sharpness(1.5);
  run(s, 25, 5);
  expect(s.ratio).toBeLessThan(1.5);
  run(s, 25, 120);
  expect(s.ratio).toBe(0.6);
});

test("it sharpens again once the frames recover", () => {
  const s = new Sharpness(1.5);
  run(s, 25, 5);
  const soft = s.ratio;
  run(s, 60, 60);
  expect(s.ratio).toBeGreaterThan(soft);
  expect(s.ratio).toBeLessThanOrEqual(1.5);
});

test("it doesn't keep going back to a sharpness that was too much", () => {
  const s = new Sharpness(1.5);
  let changes = 0, before = s.ratio;
  // a machine that only keeps up below 1.2
  for (let i = 0; i < 60 * 600; i++) { s.tick(s.ratio > 1.2 ? 1 / 30 : 1 / 60); if (s.ratio !== before) { changes++; before = s.ratio; } }
  expect(s.ratio).toBeLessThanOrEqual(1.2);
  expect(changes).toBeLessThan(12);
});

test("a steady 45 frames a second changes nothing", () => {
  const s = new Sharpness(1);
  run(s, 45, 60);
  expect(s.ratio).toBe(1);
});

const drawn = (hz: number, phone: boolean) => { let n = 0, last = 0; for (let i = 1; i <= hz; i++) { const now = i * 1000 / hz; if (now - last >= frameGap(phone)) { n++; last = now; } } return n; };

test("a phone draws at most 60 frames a second", () => {
  expect(drawn(120, true)).toBe(60);
  expect(drawn(60, true)).toBeGreaterThanOrEqual(59);
});

test("a computer draws every frame its screen can show, up to 165 a second", () => {
  for (const hz of [60, 75, 120, 144, 160, 164, 165]) expect(drawn(hz, false), `${hz} Hz`).toBeGreaterThanOrEqual(hz - 1);
  expect(drawn(240, false)).toBe(120); // every other one: no use heating a computer for more
});

test("what moves a step a frame keeps its old pace on a fast screen", () => {
  const steps = (hz: number) => { const p = new Pace(); let n = 0; for (let i = 0; i < hz * 10; i++) if (p.tick(1 / hz)) n++; return n / 10; };
  expect(steps(60)).toBeCloseTo(60, 0);
  expect(steps(120)).toBeCloseTo(120, 0);
  expect(steps(144)).toBeCloseTo(144, 0);
  expect(steps(164)).toBeCloseTo(82, 0);
  expect(steps(165)).toBeCloseTo(82.5, 0);
});
