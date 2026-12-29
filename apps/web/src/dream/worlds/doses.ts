/**
 * What is on the table in each song, and when. Every scene is somewhere on that song's own route and is seen once; no two songs share one.
 * 90210 and Antidote were built with theirs in them.
 */
import { mix, rnd, step } from "../draw/kit";
import type { Dose, Table } from "../draw/dose";

const TAU = Math.PI * 2, side = (i: number) => i % 2 ? 1 : -1, many = (n: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i); };
/** Half open, and wider with the voice and with each word. */
const speaks = (d: Table, i = 0) => .10 + .34 * d.f.h.voice + .30 * d.f.h.word.hit + .04 * Math.sin(d.t * 2 + i);

export const DOSES: Record<string, Dose> = {
  // Pornography. You came to look; it has more eyes than you
  velvet: { hot: "#ff1a30", cool: "#ffb35a", things: ["eyeball", "cuffs", "blackrose", "cig"], scenes: [
    [63, 77, (d) => many(16, (i) => { const o = d.at(64 + i * .8, 13 + 5 * rnd(i, 1), side(i) * (4.4 + 3.4 * rnd(i, 2)), -1 + 6 * rnd(i, 3)); d.stare("eyeball", o, (1.3 + 1.7 * rnd(i, 4)) * step(63 + i * .5, 64.6 + i * .5, d.s), i * .1, .5 * Math.sin(d.t * .5 + i * 2) * (1 - d.f.h.word.hit)); })],
    [78, 92, (d) => many(12, (i) => { const o = d.at(79 + i * 1.05, 11, side(i) * (1.6 + 1.6 * rnd(i, 5)), 1.2 + rnd(i, 6)); d.put("cuffs", o, 1.5, .1, i, 1.35 + .35 * Math.sin(d.t * 1.7 + i)); })],
    [92, 107, (d) => many(4, (i) => { const x = i / 4 * TAU + d.t * .2, o = d.at(99, 17, Math.cos(x) * 9, -3 + Math.sin(x) * 2); d.put("cig", o, 4.4, 0, 0, 1.35 + .1 * i); d.puff({ x: o.x + .6, y: o.y + 4.6, z: o.z }, .9); })],
    [197, 215, (d) => many(22, (i) => { const o = d.at(198 + i * .7, 12 + 3 * rnd(i, 7), side(i) * (3.2 + 4 * rnd(i, 8)), -1.6); d.put("blackrose", o, (1.4 + 1.5 * rnd(i, 9)) * step(197 + i * .6, 199.4 + i * .6, d.s), .15, i, .2 * side(i), rnd(i, 10)); })],
  ] },
  // Oh My Dis Side. The first side of town is a throat; the second is what was in the cup
  city: { hot: "#ff8a24", cool: "#a05cff", syrup: "#3c0c78", pill: "#b9a8e0", pours: true, things: ["cup", "scrip", "claw", "blunt", "tablet"], scenes: [
    [156, 190, (d) => { many(9, (i) => { const o = d.at(157 + i * 3.6, 24, side(i) * (9 + 3 * rnd(i, 1)), -3.4); d.put("cup", o, 4 + 3 * rnd(i, 2), 0, i, side(i) * .10 * rnd(i, 3)); }); const o = d.at(188, 34, 6, 17); d.put("cup", o, 8, 0, 0, 1.9 - .25 * step(160, 186, d.s)); d.pour({ ...o, x: o.x - 10, y: o.y + .5 }, 1.3); d.lamp({ ...o, x: o.x - 9, y: o.y - 8, z: o.z + 6 }, 40, "#7a3cff", 9); }],
    [189, 208, (d) => { d.fall("tablet", 60, [24, 16, 24], 1.6, .42, .9, 21); d.lamp(d.here(8, 2, 3), 20, "#a05cff", 4); }],
    [206, 232, (d) => many(26, (i) => { const o = d.at(207 + i * .9, 9 + 7 * rnd(i, 11), side(i) * (2.6 + 5 * rnd(i, 12)), -2.6 + 2.2 * step(206 + i * .55, 209 + i * .55, d.s)); d.put("claw", o, 1.4 + 1.5 * rnd(i, 13), -.1, i * .4, .25 * Math.sin(i), rnd(i, 14)); })],
    [233, 262, (d) => { const o = d.at(250, 40, mix(18, -14, d.u), 13); d.put("blunt", o, 7, .1, .5, .16); d.puff({ x: o.x + 9.6 * Math.cos(o.yaw + .5), y: o.y + 2, z: o.z - 9.6 * Math.sin(o.yaw + .5) }, 2.6); d.lamp({ ...o, x: o.x + 9 }, 34, "#ff6a1e", 9); }],
    [262, 298, (d) => many(10, (i) => { const o = d.at(263 + i * 3.4, 22, side(i) * (8 + 3 * rnd(i, 15)), -3); d.put("scrip", o, 4.2 + 2 * rnd(i, 16), 0, i, side(i) * .06); if (i % 5 === Math.floor(d.u * 10) % 5) d.lamp({ ...o, y: o.y + 3 }, 18, "#ff7a1e", 6); })],
  ] },
  // 3500. It is somebody's fur, and something is living in it
  fur: { hot: "#c98a2e", cool: "#b9d2ff", things: ["coil", "viper", "jaws", "claw", "ribs"], scenes: [
    [15.6, 31, (d) => { const head = d.at(29, 13, 0, 1.2); d.snake((u) => { const o = d.at(15.6 + 14 * u, 13, 5.6 * Math.sin(u * 13 + .3) * (1 - .8 * step(.86, 1, u)), .6 + 1.5 * Math.sin(u * 17 - d.t * .8)); return u >= 1 ? [head.x, head.y, head.z] : [o.x, mix(o.y, head.y, step(.86, 1, u)), o.z]; }, 150, .85, .35 + .5 * d.f.h.word.hit); }],
    [187, 207, (d) => many(8, (i) => { const o = d.at(188 + i * 2.2, 18, side(i) * (6 + 3 * rnd(i, 1)), -2.6); d.put("ribs", o, 4 + 2 * rnd(i, 2), -.5, i, side(i) * .3, rnd(i, 3)); })],
    [368, 398, (d) => { const o = d.at(390, 30, 0, -5 + 8 * step(368, 386, d.s)); d.put("jaws", o, 13, -.22, .16 * Math.sin(d.t * .3), .04 * Math.sin(d.t * .5), .15 + speaks(d) * .9); d.lamp({ ...o, x: o.x + 9, y: o.y + 10, z: o.z + 14 }, 60, "#ffb35a", 16); }],
    [396, 440, (d) => many(40, (i) => { const o = d.at(397 + i * 1.1, 10 + 8 * rnd(i, 4), side(i) * (2.4 + 8 * rnd(i, 5)), -3 + 2.4 * step(396 + i * .9, 399 + i * .9, d.s)); d.put("claw", o, 1.6 + 2 * rnd(i, 6), 0, i, .3 * Math.sin(i * 3), rnd(i, 7)); })],
  ] },
  // Wasted. Everything he had tonight, on its way down with him
  bottle: { hot: "#8aff3a", cool: "#7a2cff", pill: "#c8d8a0", things: ["drip", "cig", "tablet", "heart", "scrip", "cup", "gasmask"], scenes: [
    [45, 61, (d) => { many(9, (i) => { const o = d.at(46 + i * 1.6, 13, side(i) * (4 + 4 * rnd(i, 1)), 1 - 5 * rnd(i, 2) + 3 * Math.sin(d.t * .2 + i)); d.put("scrip", o, 1.4 + 1.3 * rnd(i, 3), d.t * .2 + i, i, d.t * .13 + i); }); d.fall("tablet", 40, [22, 14, 22], .7, .3, .8, 11); }],
    [118, 147, (d) => { many(18, (i) => { const o = d.at(119 + i * 1.5, 13 + 4 * rnd(i, 4), side(i) * (3 + 6 * rnd(i, 5)), 3.5 + 2 * rnd(i, 6)); d.put("drip", o, 1.5 + 1.1 * rnd(i, 7), 0, i, .1 * Math.sin(d.t * .5 + i), rnd(i, 8)); }); d.lamp(d.here(11, -3, 3), 22, "#ff2a30", 5); }],
    [161, 189, (d) => { const o = d.here(mix(26, 13, d.u), 5.5 * Math.sin(d.u * 3), mix(6, -2, d.u)); d.put("heart", o, 3.4, .1 * Math.sin(d.t * .4), .4 * Math.sin(d.t * .3), .15); d.lamp({ ...o, x: o.x + 3, y: o.y + 4, z: o.z + 4 }, 22, "#ff3040", 9 + 6 * d.f.h.kick); }],
    [204, 226, (d) => many(12, (i) => { const o = d.at(205 + i * 1.7, 15, side(i) * (3.4 + 5 * rnd(i, 9)), -3 + 6 * rnd(i, 10)); d.stare("gasmask", o, 1.9 + 1.4 * rnd(i, 11), 0, .3 * Math.sin(d.t * .4 + i)); })],
    [218, 246, (d) => many(16, (i) => { const x = i * 2.4 + d.t * .12, r = 4 + 9 * rnd(i, 12), o = d.here(9 + 14 * rnd(i, 13), Math.cos(x) * r, Math.sin(x) * r * .7); if (i % 4) d.put("cig", o, 1.1, i, d.t * .2 + i, d.t * .3 + i); else d.put("cup", o, 1.5, d.t * .2 + i, i, d.t * .25); })],
  ] },
  // Pray 4 Love. What is under the water also has its hands together
  nave: { hot: "#ff2436", cool: "#ff9a3c", syrup: "#6a0208", pours: true, things: ["heart", "claw", "eyeball", "jaws"], scenes: [
    [25, 49, (d) => many(34, (i) => { const o = d.at(26 + i * .7, 9 + 8 * rnd(i, 1), side(i) * (2 + 6 * rnd(i, 2)), -3.2 + 2.6 * step(25 + i * .5, 28.6 + i * .5, d.s)); d.put("claw", o, 1.3 + 1.6 * rnd(i, 3), 0, i, .2 * Math.sin(i * 2), rnd(i, 4)); })],
    [99, 122, (d) => { const o = d.at(104, 25, 0, 1); d.put("heart", o, 2.4, 0, d.t * .12, 0); d.pour({ ...o, y: o.y - 2.6 }, .2); d.lamp({ ...o, x: o.x + 4, y: o.y + 3, z: o.z + 6 }, 40, "#ff2436", 10 + 8 * d.f.h.kick); }],
    [246, 268, (d) => { const o = d.at(262, 34, 0, 3); d.stare("eyeball", o, 9 * step(246, 251, d.s), 0, .25 * Math.sin(d.t * .4) * (1 - d.f.h.word.hit)); }],
    [279, 306, (d) => many(8, (i) => { const o = d.at(280 + i * 2.8, 15, side(i) * (4.6 + 2 * rnd(i, 5)), -1.8 + .3 * Math.sin(d.t * .6 + i)); d.put("jaws", o, 1.9 + rnd(i, 6), -.25, side(i) * -.35, side(i) * .1, speaks(d, i) * (1 - step(292 + i, 294 + i, d.s))); })],
  ] },
  // Nightcrawler. What people do at four in the morning, seen by a thing that eats it
  jungle: { hot: "#c8ff1e", cool: "#7a4cff", things: ["line", "roll", "razor", "gasmask", "coil", "viper", "cig"], scenes: [
    [26, 56, (d) => { d.snake((u) => { const o = d.at(27 + 28 * u, 16, 5 * Math.sin(u * 19), 1.4 + 3.4 * Math.cos(u * 19 + d.t * .3)); return [o.x, o.y, o.z]; }, 210, .5, .3 + .5 * d.f.h.word.hit); }],
    [161, 189, (d) => many(20, (i) => { const o = d.at(162 + i * 1.35, 15, side(i) * (4.4 + 4 * rnd(i, 1)), -.4 + 2 * rnd(i, 2)); d.stare("gasmask", o, 1.5 + rnd(i, 3), 0, .2 * Math.sin(d.t * 2 + i)); })],
    [190, 236, (d) => many(13, (i) => { const o = d.at(192 + i * 3.3, 15, side(i) * (1.5 + 1.1 * rnd(i, 4)), .4 + 1.3 * rnd(i, 5) + .3 * Math.sin(d.t * .4 + i)); d.put("razor", o, .85, .3 * Math.sin(d.t * .5 + i), .6 * Math.sin(d.t * .3 + i), d.t * .25 + i); })],
    [252, 283, (d) => { many(26, (i) => { const o = d.at(253 + i * 1.15, 12, 1.1 * Math.sin(i * 1.9), -1.9); d.put("line", o, 1.05, 0, Math.PI / 2, 0); }); many(5, (i) => { const o = d.at(257 + i * 5, 14, side(i) * 4.4, -1); d.put("roll", o, 1.7, 0, .7 * side(i), .2); }); many(6, (i) => { const o = d.at(255 + i * 4.6, 16, side(i) * -6.4, -1.4); d.put("cig", o, 2, 0, i, 1.25); d.puff({ x: o.x + .5, y: o.y + 2.2, z: o.z }, .6); }); }],
  ] },
  // Piss On Your Grave. The board, as it will be
  boardroom: { hot: "#ff2010", cool: "#f0e8d4", things: ["knife", "razor", "cig"], scenes: [
    [64, 92, (d) => many(7, (i) => { const o = d.at(66 + i * 3.4, 12, side(i) * 2.6, -.5); d.put("cig", o, .8, 0, i * 2, .5); d.puff({ x: o.x + .7, y: o.y + .5, z: o.z }, .3); })],
    [105, 133, (d) => { d.fall("knife", 46, [44, 34, 44], 9, 1.5, .5, 31); d.fall("razor", 40, [44, 34, 44], 6, 1.2, 1.4, 41); }],
    [134, 164, (d) => { const x = d.t * .12; many(18, (i) => { const a = x + i / 18 * TAU, o = d.here(26, Math.cos(a) * 15, Math.sin(a) * 9); d.put("knife", o, 3, 0, 0, a + Math.PI / 2 + Math.PI); }); }],
  ] },
  // Impossible. Every pretty thing in it has an edge
  stairs: { hot: "#8a94ff", cool: "#ff2a3a", things: ["heart", "razor", "knife", "eyeball", "blackrose"], scenes: [
    [9, 33, (d) => many(12, (i) => { const o = d.at(11 + i * 1.9, 13, side(i) * (2.6 + 2.6 * rnd(i, 1)), 6.5); const w = .7 * Math.sin(d.t * 1.1 + i * .9); d.put("knife", { ...o, x: o.x + Math.sin(w) * 4.5, y: o.y - Math.cos(w) * 4.5 + 2 }, 2.1, Math.PI, 0, w); })],
    [52, 81, (d) => many(16, (i) => { const o = d.at(53 + i * 1.8, 16, side(i) * (4.4 + 4 * rnd(i, 2)), -1 + 6 * rnd(i, 3)); d.put("razor", o, 1.8 + 1.4 * rnd(i, 4), Math.floor(d.f.h.beat / 4 + i) * Math.PI / 2, i, Math.floor(d.f.h.beat / 4) * Math.PI / 2); })],
    [106, 133, (d) => many(18, (i) => { const o = d.at(107 + i * 1.4, 14, side(i) * (2.6 + 3.4 * rnd(i, 5)), 2.4 + 2.6 * rnd(i, 6) + .3 * Math.sin(d.t * .7 + i)); d.stare("eyeball", o, .8 + .9 * rnd(i, 7), rnd(i, 8), .5 * Math.sin(d.t * .3 + i) * (1 - d.f.h.word.hit)); })],
    [184, 211, (d) => { const o = d.here(mix(19, 11, d.u), 0, -.8); d.put("heart", o, 1.7, 0, d.t * .3, 0); d.lamp({ ...o, x: o.x + 3, y: o.y + 3, z: o.z + 4 }, 20, "#ff2a3a", 9 + 8 * d.f.h.kick); }],
    [211, 237, (d) => { d.fall("blackrose", 26, [30, 24, 30], 1.4, 1.1, .5, 51); d.fall("razor", 34, [30, 24, 30], 1.9, .8, 1.2, 61); }],
  ] },
  // Maria I'm Drunk. Two of everything, and what swims down here is what was swallowed
  tide: { hot: "#ff2f6e", cool: "#2ff0d8", syrup: "#5a0c4a", pill: "#e0a8c0", pours: true, things: ["eyeball", "tablet", "cup", "jaws"], scenes: [
    [30, 71, (d) => many(9, (i) => { const o = d.at(32 + i * 4.4, 17, side(i) * (5 + 4 * rnd(i, 1)), -1.6 + .4 * Math.sin(d.t * .7 + i)); d.put("cup", o, 1.7 + 1.5 * rnd(i, 2), .12 * Math.sin(d.t * .6 + i), i, .14 * Math.sin(d.t * .5 + i * 2)); })],
    [92, 137, (d) => many(150, (i) => { const lane = i % 3, x = i * .137 + d.t * (.32 + .06 * lane), r = 7 + 2.6 * lane + 1.4 * Math.sin(i * 1.7), o = d.here(17 + 5 * lane, Math.cos(x) * r, Math.sin(x * 2) * r * .34 + 1.1 * Math.sin(i * 2.9)); d.put("tablet", o, .42 + .3 * rnd(i, 3), x + i, i, d.t * .6 + i); })],
    [151, 192, (d) => many(22, (i) => { const o = d.at(152 + i * 1.8, 13 + 7 * rnd(i, 4), side(i) * (3 + 6 * rnd(i, 5)), -2 + 7 * rnd(i, 6) + .8 * Math.sin(d.t * .5 + i)); d.stare("eyeball", o, 1 + 1.7 * rnd(i, 7), rnd(i, 8), .5 * Math.sin(d.t * .3 + i)); })],
    [229, 258, (d) => { const o = d.here(26, 8, 9); d.put("cup", o, 5.4, 0, 0, 1.95); d.pour({ ...o, x: o.x - 7, y: o.y - .3 }, 1); d.lamp({ ...o, x: o.x - 6, y: o.y - 4, z: o.z + 8 }, 40, "#ff2f6e", 12); }],
    [297, 339, (d) => { const o = d.here(17, 5.6 * Math.sin(d.t * .11 + 2), -.5); d.put("jaws", o, 4, .1 * Math.sin(d.t * .4), .4 * Math.sin(d.t * .16), .08 * Math.sin(d.t * .3), speaks(d) * .9); d.lamp({ ...o, x: o.x + 5, y: o.y + 5, z: o.z + 8 }, 30, "#2ff0d8", 7); }],
  ] },
  // Flying High. As it says
  wings: { hot: "#ff6a1e", cool: "#a8c4ff", pill: "#a8b0c4", things: ["blunt", "jaws", "tablet", "gasmask"], scenes: [
    [46, 62, (d) => many(3, (i) => { const y = side(i) * .5, o = d.here(26 + i * 9, side(i) * (13 - 3 * i) + 1.5 * Math.sin(d.t * .4 + i), 3.4 - 3 * (i % 2) + .8 * Math.sin(d.t * .5 + i * 2)); d.put("blunt", o, 4.6, 0, y, .1 * Math.sin(d.t * .5 + i)); const a = o.yaw + y; d.puff({ x: o.x + 7.5 * Math.cos(a), y: o.y + .4, z: o.z - 7.5 * Math.sin(a) }, 1.5); if (i < 2) d.lamp({ ...o, x: o.x + 7 * Math.cos(a), z: o.z + 5 }, 24, "#ff7a2a", 7); })],
    [93, 107, (d) => many(12, (i) => { const x = i / 12 * TAU + d.t * .15, o = d.here(16 + 6 * rnd(i, 1), Math.cos(x) * (7 + 3 * rnd(i, 2)), Math.sin(x) * 5.4); d.stare("gasmask", o, 1.7, 0, .3 * Math.sin(d.t + i)); })],
    [152, 168, (d) => { d.fall("tablet", 90, [70, 40, 70], -1.2, 1.7, .5, 71); }],
    [184, 214, (d) => { const o = d.at(200, 70, 0, 6); d.put("jaws", o, 26 * step(184, 194, d.s), -.05, 0, .05 * Math.sin(d.t * .3), .2 + .5 * step(196, 206, d.s) + .25 * d.f.h.word.hit); }],
  ] },
  // I Can Tell. Bone is only china that grew
  vases: { hot: "#ffb43a", cool: "#ff2214", things: ["heart", "ribs", "blackrose", "jaws"], scenes: [
    [125, 140, (d) => many(7, (i) => { const o = d.at(126 + i * 2, 24, 0, 4); d.put("ribs", o, 11, Math.PI / 2, 0, 0, i * .2); })],
    [140, 152, (d) => many(22, (i) => { const o = d.at(141 + i * .55, 14 + 4 * rnd(i, 1), side(i) * (3 + 5 * rnd(i, 2)), -1); d.put("blackrose", o, 1.8 + 1.6 * rnd(i, 3), .1, i, .2 * side(i), rnd(i, 4)); })],
    [153, 176, (d) => many(5, (i) => { const o = d.at(156 + i * 4.4, 22, side(i) * 7.5, 1); d.put("jaws", o, 5, 0, side(i) * -.4, 0, speaks(d, i)); })],
    [177, 210, (d) => { const o = d.here(mix(20, 12, d.u), 0, -1.6); d.put("heart", o, 2.1, 0, d.t * .2, 0); d.lamp({ ...o, x: o.x + 4, y: o.y + 3, z: o.z + 5 }, 24, "#ff5a14", 7 + 7 * d.f.h.kick); }],
  ] },
  // Apple Pie. What was in the apple
  table: { hot: "#ff2618", cool: "#ffae4a", syrup: "#7a0a08", things: ["razor", "coil", "viper", "roll", "line", "spoon", "needle", "cig", "claw"], scenes: [
    [15, 44, (d) => { many(10, (i) => { const o = d.at(17 + i * 2.7, 22, side(i) * (6.5 + 4 * rnd(i, 1)), 0); d.put("razor", o, 3.6 + 2 * rnd(i, 2), -.12, i * .7, Math.PI / 2 * (i % 2) + .1); }); many(5, (i) => { const o = d.at(20 + i * 4.6, 18, side(i) * 3.4, -2.6); d.put("line", o, 2.2, 0, 1.3, 0); }); d.put("roll", d.at(38, 20, -6, -1), 3, 0, .8, .12); }],
    [45, 71, (d) => { many(8, (i) => { const o = d.at(47 + i * 2.8, 26, side(i) * (8 + 4 * rnd(i, 3)), -2); d.put("cig", o, 5 + 2 * rnd(i, 4), 0, 0, 1.2 + .3 * rnd(i, 5)); if (i % 2) d.puff({ x: o.x + 1.4, y: o.y + 6.6, z: o.z }, 1.3); }); d.lamp(d.here(16, 0, 5), 34, "#ff5a1e", 7); }],
    [88, 101, (d) => { d.snake((u) => { const x = u * 24 + d.t * .3, o = d.at(88 + 13 * u, 16, Math.cos(x) * 6.2, Math.sin(x) * 6.2); return [o.x, o.y, o.z]; }, 200, .7, .3 + .5 * d.f.h.word.hit); }],
    [136, 151, (d) => many(30, (i) => { const x = i / 30 * TAU * 3, o = d.at(137 + i * .5, 16, Math.cos(x) * 7, Math.sin(x) * 5.5); d.put("claw", o, 2.2 + rnd(i, 6), 0, 0, x + Math.PI / 2, rnd(i, 7)); })],
    [151, 172, (d) => many(8, (i) => { const o = d.at(153 + i * 2.4, 20, side(i) * 6.4, 6); d.put("needle", o, 2.6, 0, i, side(i) * .12, 1.0 * step(.2, .8, d.u)); d.put("spoon", { ...o, y: o.y - 6 }, 1.8, -.4, i, 0); })],
  ] },
  // Ok Alright. After the garden, the ward
  gates: { hot: "#ff2a3c", cool: "#a8bcff", pill: "#a8a0b0", syrup: "#5a0410", things: ["gasmask", "drip", "heart", "scrip", "tablet", "eyeball", "blackrose"], scenes: [
    [22, 52, (d) => many(26, (i) => { const o = d.at(23 + i * 1.1, 12 + 4 * rnd(i, 1), side(i) * (3 + 5 * rnd(i, 2)), -1.4); d.put("blackrose", o, 1.3 + 1.4 * rnd(i, 3), .1, i, .15 * side(i), rnd(i, 4)); })],
    [210, 250, (d) => { many(12, (i) => { const o = d.at(212 + i * 3.1, 22, side(i) * (6.5 + 3 * rnd(i, 5)), -2); d.put("scrip", o, 3.4 + 2.6 * rnd(i, 6), 0, i, .06 * side(i)); }); d.fall("tablet", 70, [30, 18, 30], 1.1, .6, .7, 81); d.lamp(d.here(14, 5, 3), 26, "#ff7a1e", 6); }],
    [251, 293, (d) => { many(14, (i) => { const o = d.at(253 + i * 2.8, 13, side(i) * 2.5, 2.7); d.put("drip", o, .95, 0, i, .05 * Math.sin(d.t + i), rnd(i, 7)); }); many(7, (i) => { const o = d.at(256 + i * 5.2, 17, side(i) * -5, 1.2); d.stare("gasmask", o, 1.6, 0, .1 * Math.sin(d.t * .7 + i)); }); }],
    [314, 362, (d) => { const o = d.at(340, 90, 14, 20); d.stare("eyeball", o, 20, 0, .3 * Math.sin(d.t * .3) * (1 - d.f.h.word.hit)); many(40, (i) => { const q = d.at(316 + i * 1.1, 24, side(i) * (4 + 12 * rnd(i, 9)), 6 * (rnd(i, 10) - .5) + 4); if (i % 3) d.put("tablet", q, .9, d.t * .3 + i, i, d.t * .2); else d.stare("eyeball", q, 1.5, rnd(i, 11), .5 * Math.sin(d.t * .4 + i)); }); }],
    [386, 420, (d) => { const o = d.at(402, 12, 0, .4); d.put("heart", o, 1.3 * (1 - .4 * step(400, 418, d.s)), 0, d.t * .25, .1 * Math.sin(d.t * .5)); d.lamp({ ...o, x: o.x + 2, y: o.y + 2, z: o.z + 3 }, 16, "#ff2a3c", 6 + 5 * d.f.h.kick); }],
  ] },
  // Never Catch Me. The road goes through all of it
  road: { hot: "#ff3a18", cool: "#ffa23a", syrup: "#4a0a3a", pill: "#c8a890", pours: true, things: ["ribs", "jaws", "cup", "knife", "razor", "coil", "viper", "tablet", "needle"], scenes: [
    [13, 24, (d) => { const o = d.on(22.2, 0, -1.4); d.put("jaws", o, 17, 0, 0, 0, .74 + .08 * d.f.h.kick); d.lamp({ ...o, x: o.x - 9, y: o.y + 9, z: o.z + 22 }, 60, "#ff5a1e", 14); }],
    [25, 38, (d) => { d.snake((u) => { const x = u * 21, o = d.on(26.5 + 11 * u, Math.cos(x) * 8.5, Math.sin(x) * 7.5 - 1); return [o.x, o.y, o.z]; }, 220, 1.3, .3 + .5 * d.f.h.word.hit); }],
    [62, 73, (d) => many(18, (i) => { const o = d.on(63.4 + i * .5, side(i) * (4.8 + 1.5 * rnd(i, 1)), -2.6 + 2.6 * step(62 + i * .5, 63 + i * .5, d.s)); d.put("knife", o, 3 + 1.6 * rnd(i, 2), 0, i % 2 ? 1.57 : -1.57, side(i) * .14); })],
    [81, 98, (d) => { d.fall("tablet", 90, [40, 24, 60], 2.4, .9, 1, 91); }],
    [133.4, 140.4, (d) => many(9, (i) => { const o = d.on(134.4 + i * .72, 0, 5); d.put("ribs", o, 14.5, Math.PI / 2, 0, 0, i * .15); })],
    [140, 147, (d) => { many(14, (i) => { const o = d.on(141.3 + i * .5, side(i) * (8 + 2 * rnd(i, 3)), -4); d.put("cup", o, 5 + 2.4 * rnd(i, 4), 0, i, side(i) * .22); }); const o = d.on(145.6, 9, 16); d.put("cup", o, 5, 0, 0, 1.9); d.pour({ ...o, x: o.x - 7 }, 1.1); d.lamp({ ...o, y: o.y - 8 }, 50, "#a03cff", 14); }],
    [147, 154.5, (d) => many(26, (i) => { const x = i * 2.4, o = d.on(148.2 + i * .28, Math.cos(x) * 10, Math.sin(x) * 8); d.put("razor", o, 3.4, 0, .3 * Math.sin(i), x + d.t * .9); })],
    [154.5, 162, (d) => many(16, (i) => { const o = d.on(155.8 + i * .45, side(i) * 6.6, 7); d.put("needle", o, 3.4, 0, i, side(i) * -.2, .9); if (i % 4 === 0) d.put("jaws", { ...o, y: o.y - 6, x: o.x + (i % 8 ? 9 : 0) }, 5, 0, 0, 0, speaks(d, i)); })],
  ] },
};
