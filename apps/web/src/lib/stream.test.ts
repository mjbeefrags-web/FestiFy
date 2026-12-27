import { expect, test, vi } from "vitest";
import type { CatalogSong } from "../api/client";
import type { Playable, PlayerState } from "../player/store";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined });
const { comingUp, keepable, playableOf, streamOf } = await import("./stream");

const song = (title: string, more: Partial<CatalogSong> = {}) => ({ key: `itunes:${title}`, title, artist: "Tyler, The Creator", album: "Igor", duration: 200.4,
  preview: `https://clips.example/${title}.m4a`, artwork: "big.jpg", artwork_small: "small.jpg", source: "itunes", ...more }) as CatalogSong;
const mine = { id: 4, key: "t4", title: "Mine", src: "/api/v1/tracks/4/stream" } as Playable;
const player = (context: Playable[], position = 0, upNext: Playable[] = []) => ({ context, order: context.map((_, i) => i), position, upNext, current: context[position] }) as unknown as PlayerState;

test("a song you don't have plays in full, from an address that says all the station needs", () => {
  const p = streamOf(song("EARFQUAKE & more")), url = new URL(p.src, "http://x");
  expect(url.pathname).toBe("/api/v1/stream");
  expect(Object.fromEntries(url.searchParams)).toEqual({ title: "EARFQUAKE & more", artist: "Tyler, The Creator", key: "itunes:EARFQUAKE & more", duration: "200.4" });
  expect([p.id, p.preview, p.duration, p.song?.album]).toEqual([null, undefined, 200.4, "Igor"]);
});

test("a station that only browses still plays the 30 seconds, if there are any", () => {
  expect(playableOf(song("a"), true)?.song).toBeDefined();
  expect(playableOf(song("a"), false)).toMatchObject({ preview: true, duration: 30, src: "https://clips.example/a.m4a" });
  expect(playableOf(song("a", { preview: "" }), false)).toBeNull();
  expect(playableOf(song("a", { preview: "" }), true)).not.toBeNull();
  expect(playableOf(song("a"), true)?.key).toBe(playableOf(song("a"), false)?.key); // the same row lights up
});

test("the next songs in the queue are fetched ahead: what you added first, and only the ones you don't have", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((t) => streamOf(song(t)));
  expect(comingUp(player([a, b, c, d]), 2).map((s) => s.title)).toEqual(["b", "c"]);
  expect(comingUp(player([a, b, c], 0, [d]), 2).map((s) => s.title)).toEqual(["d", "b"]);
  expect(comingUp(player([a, mine, b, c]), 2).map((s) => s.title)).toEqual(["b"]);
  expect(comingUp(player([a, playableOf(song("z"), false)!]), 3)).toEqual([]);
});

test("where you were is remembered for songs you don't have too, but not for previews", () => {
  const a = streamOf(song("a"));
  expect(keepable([mine, a, playableOf(song("b"), false)!])).toEqual([4, a.song]);
});
