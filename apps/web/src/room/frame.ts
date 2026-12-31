/** One clock for everything in the room that moves. It stops when nobody can see it, so a phone in a pocket stays cool. */
import { usePlayer } from "../player/store";

type Draw = (dt: number, now: number) => void;
interface Mover { draw: Draw; seen: boolean; /** Least time between two frames, in milliseconds. */ gap: number; last: number }

export const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const movers = new Set<Mover>();
/** With nothing playing and nobody touching anything, the room falls asleep after this long. */
const AWAKE = 14_000;
let raf = 0, touched = 0;
const inside = typeof document !== "undefined" ? document.getElementsByClassName("dream") : null;

/** Somebody is here: keep moving a while. */
export function wake(): void { touched = performance.now(); if (!raf && movers.size) raf = requestAnimationFrame(tick); }
/** The festival or a dream is up in front of it. */
const covered = () => document.hidden || usePlayer.getState().stage || !!inside?.length;

function tick(now: number): void {
  raf = 0;
  if (!movers.size) return;
  if (!covered()) for (const m of movers) {
    const since = now - m.last;
    if (!m.seen || since < m.gap - 2) continue;
    m.last = now;
    m.draw(Math.min(0.05, since / 1000), now);
  }
  if (covered() || (!usePlayer.getState().playing && now - touched > AWAKE)) return; // asleep until something wakes it
  raf = requestAnimationFrame(tick);
}

if (typeof window !== "undefined") {
  for (const e of ["pointermove", "pointerdown", "keydown", "wheel", "resize", "focus", "touchmove"]) addEventListener(e, wake, { passive: true });
  document.addEventListener("visibilitychange", wake);
  usePlayer.subscribe((s, was) => { if (s.playing !== was.playing || s.stage !== was.stage || s.current !== was.current) wake(); });
}

/** Draw on every frame while `el` is on the screen. */
export function onFrame(el: Element, draw: Draw, fps = 0): () => void {
  const m: Mover = { draw, seen: true, gap: fps ? 1000 / fps : 0, last: performance.now() };
  const watch = new IntersectionObserver(([e]) => { m.seen = e.isIntersecting; if (m.seen) wake(); });
  watch.observe(el); movers.add(m); wake();
  return () => { watch.disconnect(); movers.delete(m); };
}
