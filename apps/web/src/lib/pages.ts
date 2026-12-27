import { lazy, type ComponentType } from "react";

const waiting: (() => Promise<unknown>)[] = [];

/** A page whose code arrives when it's needed, instead of with the app's first load. */
export function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  waiting.push(load);
  return lazy(() => load().then((m) => ({ default: m[name] })));
}

/** Once the first screen is up and quiet, fetch the other pages, so opening one never waits. */
export function fetchPagesWhenIdle(): void {
  const next = () => { void waiting.shift()?.().catch(() => undefined).then(() => waiting.length && idle()); };
  const idle = () => (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200)))(next);
  setTimeout(idle, 2500);
}

/** The station was updated while this page was open, so the code it asks for is gone. Load the new one, once. */
export function reloadWhenReplaced(): void {
  addEventListener("vite:preloadError", (e) => {
    const last = Number(sessionStorage.getItem("chill.reloaded") ?? 0);
    if (Date.now() - last < 30_000 || !navigator.onLine) return;
    sessionStorage.setItem("chill.reloaded", String(Date.now()));
    e.preventDefault();
    location.reload();
  });
}
