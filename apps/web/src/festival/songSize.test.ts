import { afterEach, expect, it, vi } from "vitest";
import type { Playable } from "../player/store";
import { showScriptFor } from "./showScript";
import { byteLimit, readUpTo } from "./songSize";

afterEach(() => vi.unstubAllGlobals());

it("analyses songs, not three-hour mixes", () => {
  expect(byteLimit(272)).toBeGreaterThan(50e6);
  expect(byteLimit(13167)).toBe(0);
  expect(byteLimit(null)).toBeLessThan(20e6);
});

it("never fetches the sound of a recording that is too long", async () => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => { asked.push(url); return new Response(null, { status: 404 }); });
  const mix = { id: 57, key: "57", src: "/api/v1/tracks/57/stream", duration: 13167 } as unknown as Playable;
  expect(await showScriptFor(mix)).toBeNull();
  expect(asked).not.toContain(mix.src);
});

it("stops reading a file that is larger than allowed, whether or not it says so", async () => {
  const bytes = new Uint8Array(1000).fill(7);
  expect((await readUpTo(new Response(bytes), 1000))?.byteLength).toBe(1000);
  expect(await readUpTo(new Response(bytes), 999)).toBeNull();
  expect(await readUpTo(new Response(bytes, { headers: { "content-length": "1000" } }), 10)).toBeNull();
});
