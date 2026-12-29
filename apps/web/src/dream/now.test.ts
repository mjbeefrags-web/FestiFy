import { expect, test } from "vitest";
import { Now, type Said } from "./now";
import { together } from "./match";

const said = (p: Partial<Said> = {}): Said => ({ song: "t1", key: "pornography", next: "oh-my-dis-side", time: 40, late: 0, length: 233, guess: 230, fade: 0, playing: true, rate: 1, ended: false, ...p });

test("what you see is what you hear: the sound's own delay is taken off, and never below nothing", () => {
  expect(new Now().at(said({ time: 40, late: .25 }), 0).time).toBe(39.75);
  expect(new Now().at(said({ time: .1, late: .25 }), 0).time).toBe(0);
});
test("before the file says how long it is, the library's word is good enough", () => {
  expect(new Now().at(said({ length: NaN }), 0).duration).toBe(230);
  expect(new Now().at(said({ length: Infinity, guess: null }), 0).duration).toBe(0);
});
test("a crossfade makes the world end early, but only when the player would do one", () => {
  expect(new Now().at(said({ fade: 6 }), 0).early).toBe(6);
  expect(new Now().at(said({ fade: 6, next: null, last: true }), 0).early).toBe(0);
  expect(new Now().at(said({ fade: 6, length: 20 }), 0).early).toBe(0);
});
test("the same song twice in a row is a new song", () => {
  const n = new Now(), a = n.at(said({ time: 230 }), .1), b = n.at(said({ time: .2 }), .1);
  expect(a.id).toBe(b.id); // seeking back to the start isn't
  expect(n.at(said({ song: "t1:again", time: 0 }), .1).id).not.toBe(a.id);
});
test("when the last song is over you float out, on time of your own", () => {
  const n = new Now(); n.at(said({ time: 232, next: null }), .1);
  const a = n.at(said({ time: 233, ended: true, playing: false, next: null }), .1), b = n.at(said({ time: 233, ended: true, playing: false, next: null }), 1);
  expect(a.key).toBeNull(); expect(a.playing).toBe(true); expect(b.time).toBeCloseTo(a.time + 1); expect(b.id).toBe(a.id);
  expect(n.at(said({ time: 0 }), .1)).toMatchObject({ key: "pornography", time: 0 });
});
test("nothing playing at all is the cover, waiting", () => {
  expect(new Now().at(said({ song: null, key: null }), .1)).toMatchObject({ key: null, playing: false });
});
test("the album is put together from what you own, and the rest from wherever it can be found, in its own order", () => {
  const s = (title: string, from: string) => ({ title, artist: "Travis Scott", album: "Rodeo", from });
  const all = together([s("Antidote", "mine"), s("Pornography", "mine")], [s("Pornography", "web"), s("90210", "web")]);
  expect(all.map((x) => [x.title, x.from])).toEqual([["Pornography", "mine"], ["90210", "web"], ["Antidote", "mine"]]);
});
