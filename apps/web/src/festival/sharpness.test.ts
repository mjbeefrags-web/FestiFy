import { expect, test } from "vitest";
import { frameGap, Sharpness } from "./sharpness";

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

test("a phone draws at most 60 frames a second, a computer 120", () => {
  const frames = (hz: number, phone: boolean) => { let n = 0, last = 0; for (let i = 1; i <= hz; i++) { const now = i * 1000 / hz; if (now - last >= frameGap(phone)) { n++; last = now; } } return n; };
  expect(frames(120, true)).toBe(60);
  expect(frames(60, true)).toBeGreaterThanOrEqual(59);
  expect(frames(120, false)).toBeGreaterThanOrEqual(119);
});
