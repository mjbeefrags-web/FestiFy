/**
 * The dark half of every song: what is on the table, what is in the blood, and what comes of it (art/dream/things_g.py). Never anybody using it.
 * A world is written without it; `dose` gives it scenes of its own, laid along the same route, each of them once.
 */
import * as THREE from "three";
import { Path } from "../path";
import { C } from "./glsl";
import { type Flock, type Frame, Kit, type Paint, rnd, step, type Touch, type WorldDef } from "./kit";
import { JOINTS } from "../worlds/lib";

type V3 = [number, number, number];
/** A place, and which way whoever comes along the route will be looking at it from. */
export interface Spot { x: number; y: number; z: number; yaw: number }
/** [from, to, what is there]. Seconds of the story. */
export type Scene = [from: number, to: number, put: (d: Table) => void];
export interface Dose { /** What burns at the edges of things here. */ hot: string; /** What runs under them. */ cool: string; pill?: string; syrup?: string; things: string[]; /** Something is poured. */ pours?: boolean; scenes: Scene[]; paints?: Record<string, Paint> }

/** For those who said they are over 18, and nobody else. */
export const HARD = ["needle", "line", "roll", "spoon"];
const PLUMES = 6;

const PAINTS: Record<string, Paint> = {
  vfoam: { c: "#a49c94", gloss: .3 }, vice: { c: "#8a90b4", gloss: .98 }, vlabel: { c: "#9a9284", gloss: .2 }, vlid: { c: "#a8a29a", gloss: .4 }, vamber: { c: "#8a2c04", gloss: .97 }, vfoil: { c: "#6a6e78", metal: 1, gloss: .7 }, vclear: { c: "#2a3038", gloss: .98 }, vleafwrap: { c: "#241208", gloss: .2 }, vember: { c: "#ff4a10", glow: 3 }, vash: { c: "#5a5652" }, vcork: { c: "#7a4a22" }, vpaper: { c: "#a8a094" },
  vsteel: { c: "#7a8088", metal: 1, gloss: .85 }, vedge: { c: "#c8d0dc", metal: 1, gloss: .98 }, vnote: { c: "#20361e", gloss: .2 }, vpowder: { c: "#d4dcf0", glow: .25 }, vblood: { c: "#6a0206", gloss: .98, glow: .15 }, vink: { c: "#060507", gloss: .85 }, vmeat: { c: "#4a0408", gloss: .95 }, vpipe: { c: "#7a0a0a", gloss: .95 }, vvein: { c: "#180c2c", gloss: .95 }, vbone: { c: "#5e5546", gloss: .35 }, vtooth: { c: "#a89a78", gloss: .8 }, veye: { c: "#ff3018", glow: 5 }, vwhite: { c: "#8e847a", gloss: .98 }, vnerve: { c: "#7a120e", gloss: .9 }, vscale: { c: "#0a100e", gloss: .92 }, vbelly: { c: "#2c2a1c", gloss: .7 }, vtongue: { c: "#a00010", gloss: .9 }, vpetal: { c: "#1a0207", sheen: .8 }, vthorn: { c: "#0a0c08" },
};
/** How a piece moves. iMix.x is always its own: how far a jaw is open, how far a plunger is down, whose turn it is. */
const PARTS: Record<string, string> = {
  jaws: `${JOINTS} void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { if (k > .5) about(p, n, uPiv[1], -m.x); }`,
  viper: `${JOINTS} void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { if (k > .5) about(p, n, uPiv[1], -m.x); }`,
  needle: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { if (k > .5) p.y -= m.x; }",
  heart: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float b = .35 * uBass + uKick * .65; p += n * b * (.05 + .05 * sin(p.y * 4. + 1.)) * (k > .5 ? .4 : 1.); p.xz *= 1. - .05 * b * smoothstep(.2, 1., p.y); }",
  ribs: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float b = .5 + .5 * sin(uT * 1.1 + m.x * 6.); p.x *= 1. + .07 * b; p.z += .06 * b * smoothstep(.2, .6, abs(p.z)); }",
  claw: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float f = max(0., p.y), c = f * f * (.35 + .35 * sin(uT * .9 + m.x * 40.)); p.z += c; p.y -= c * .35; p.x += .05 * p.y * sin(uT * 1.3 + m.x * 20.); }",
  drip: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float d = max(0., -p.y); p.x += .05 * d * d * sin(uT * .8 + m.x * 9.) * .5; p.z += .05 * d * d * cos(uT * .6 + m.x * 7.) * .5; }",
  eyeball: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float d = max(0., -p.z - .4); p.x += .18 * d * d * sin(uT * 1.7 - d * 3. + m.x * 9.); p.y += .16 * d * d * cos(uT * 1.4 - d * 3. + m.x * 5.); }",
  blackrose: "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float u = max(0., p.y), o = 1. + .5 * u * (.5 + .5 * sin(uT * .5 + m.x * 9.)) + .25 * uHit * u; p.xz *= o; p.x += .05 * sin(p.y * 2. + uT + m.x * 9.); }",
};
const skin = (d: Dose) => /* glsl */ `void skin(inout Surf s) { vec3 e_ = normalize(uEye - vW); float fr = pow(1. - abs(dot(normalize(vN), e_)), 2.8), rim = .32; vec3 hot = ${C(d.hot)}, cool = ${C(d.cool)};
  if (IS(P_vsyrup)) { float n = noise(vL.xz * 5. + vec2(sin(uT * .4), cos(uT * .3)) * 2.); s.col = mix(${C(d.syrup ?? "#3a0a6c")}, ${C(d.syrup ?? "#3a0a6c", 3)}, n * n); s.glow = .35 + .5 * n + .4 * uVoice; }
  else if (IS(P_vember)) { float n = noise3(vL * 16. + uT * .8); s.col = mix(${C("#5a0800")}, ${C("#ffa030")}, n * n); s.glow = 1. + 4. * n * n + 1.2 * uVoice; }
  else if (IS(P_vmeat)) { float n = noise3(vL * 6.), v = smoothstep(.07, .0, abs(noise(vL.xy * 5. + vL.z * 3.) - .5)); s.col *= .5 + n; s.col += hot * v * .35; s.glow = v * (.12 + .8 * uBass) + .05; rim = .5; }
  else if (IS(P_vpipe) || IS(P_vnerve)) { s.glow = .10 + .5 * uKick; rim = .45; } else if (IS(P_vvein)) { s.col += cool * .15; s.glow = .10 * uBass; rim = .45; }
  else if (IS(P_vbone)) { float c = cells(vL.xy * 4. + vL.z * 3.).y; s.col *= (.35 + .9 * noise3(vL * 5.)) * (.45 + .55 * smoothstep(.0, .06, c)); rim = .22; }
  else if (IS(P_vscale)) { vec2 q = vec2(atan(vL.x, vL.z) * 5., vL.y * 9.); vec3 c = cells(q); s.col = mix(cool * .10, s.col, smoothstep(.0, .12, c.y)) + hot * step(.86, c.z) * .5; s.glow = step(.86, c.z) * (.15 + .7 * uVoice) + ripple(vW) * .3; rim = .4; }
  else if (IS(P_vwhite)) { vec3 q = normalize(vL); float a = acos(clamp(q.z, -1., 1.)), g = atan(q.y, q.x), pu = .20 + .16 * uVoice + .06 * uHit, f = noise(vec2(g * 8., a * 14.)); float v = smoothstep(.05, .0, abs(noise(vec2(g * 3.5 + noise(vec2(a * 9., g)) * 1.6, a * 1.3)) - .5)) * smoothstep(.55, 1.3, a); s.col = mix(s.col, ${C("#5a0404")}, v * .85); vec3 iris = mix(hot * .35, hot, f); s.col = mix(iris, s.col, smoothstep(.56, .60, a)); s.col *= smoothstep(pu - .02, pu + .03, a); s.glow = (1. - smoothstep(.5, .58, a)) * smoothstep(pu, pu + .06, a) * (.45 + .6 * f); rim = .25; }
  else if (IS(P_vlabel)) { float a = atan(vL.x, vL.z), l = step(.42, fract(vL.y * 9.)) * step(.3, h2(vec2(floor(a * 14.), floor(vL.y * 9.)))) * step(abs(a), .9); s.col *= 1. - .85 * l; }
  else if (IS(P_vfoam)) { s.col *= .8 + .35 * noise3(vL * 34.); rim = .4; } else if (IS(P_vpetal)) { s.col += hot * pow(fr, .7) * .5; s.glow = fr * .25; }
  else if (IS(P_vpill)) { s.col *= .75 + .4 * noise3(vL * 9. + vMix.x * 30.); rim = .45; } else if (IS(P_vamber) || IS(P_vclear)) { s.alpha = .42 + .55 * fr; rim = .5; } else if (IS(P_vedge)) { s.glow = .10 + .5 * fr + ripple(vW) * .5; } else if (IS(P_vpowder)) { float g = step(.94, h2(floor(vW.xz * 40.) + floor(uT * 5.))); s.glow = .18 + g * .9; }
  s.col += hot * fr * rim; s.glow += fr * rim * .8 * (1. + uHit); }`;

const E = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
/** Where the pieces are laid out, one frame at a time. */
export class Table {
  f!: Frame; /** The second of the story, and the song's own. */ s = 0; t = 0; /** 0 to 1 as the scene comes, and back as it goes. */ k = 1; /** How far through the scene it is. */ u = 0; private flocks: Record<string, Flock> = {}; private plumes: THREE.Vector4[]; private n = 0; private lamps = 0;
  constructor(readonly kit: Kit, dose: Dose, private route: Path | null, plumes: THREE.Vector4[], private flow: THREE.Vector4) {
    const face = skin(dose); this.plumes = plumes; for (const n of dose.things) { const t: Touch = { part: PARTS[n], skin: face }; if (n === "scrip" || n === "drip" || n === "needle" || n === "blister") Object.assign(t, { clear: true, depth: true, order: 6 }); this.flocks[n] = kit.things(n, kit.plenty > .7 ? 240 : 120, t); }
    kit.sheet(6, 30, { copies: PLUMES, clear: true, order: 21, stiff: true, shape: `vec3 shape(vec2 uv, float i) { vec4 b = uPlume[int(i + .5)]; vec3 r = normalize(cross(vec3(0., 1., 0.), uEye - b.xyz + vec3(.001, 0., 0.))); float y = uv.y, h = b.w * 9.; return b.xyz + vec3(0., y * h, 0.) + r * ((uv.x - .5) * b.w * (.5 + 4.4 * y) + b.w * y * (1.2 * sin(y * 7. - uT * .9 + i) + .6 * sin(y * 15. - uT * 1.6))); }`, skin: `void skin(inout Surf s) { float x = abs(vUv.x - .5) * 2., n = fbm(vec2(vUv.x * 3. + vI * 7., vUv.y * 5. - uT * .5)), w = smoothstep(.10, .0, abs(n - .47 - .08 * sin(vUv.y * 9.))) + .45 * n; s.col = mix(${C(dose.hot)}, vec3(.5, .46, .44), smoothstep(.0, .25, vUv.y)); s.glow = .18 + .25 * uVoice; s.alpha = smoothstep(1., .35, x) * w * smoothstep(0., .04, vUv.y) * smoothstep(1., .35, vUv.y) * .5; }` });
    if (dose.pours) kit.sheet(18, 40, { order: 4, stiff: true, shape: "vec3 shape(vec2 uv, float i) { float a = uv.x * 6.2832, y = uv.y, r = uFlow.w * (.55 + .45 * exp(-y * 5.) + .10 * sin(y * 40. - uT * 9.) + .12 * noise(vec2(a * 2., y * 9. - uT * 3.))); return uFlow.xyz + vec3(cos(a) * r, -y * uFlow.w * 26., sin(a) * r); }", skin: `void skin(inout Surf s) { float f = pow(1. - abs(dot(normalize(vN), normalize(uEye - vW))), 2.), n = noise(vec2(vUv.x * 14., vUv.y * 9. - uT * 2.4)); s.col = mix(${C(dose.syrup ?? "#3a0a6c")}, ${C(dose.hot)}, f * .5); s.gloss = .98; s.glow = .2 + .5 * n * n + f * .5; }` });
  }
  /** Beside the way: `ahead` of where you are at second `t`, so far to the right, and so far up. It stays there. */
  at(t: number, ahead: number, side = 0, rise = 0): Spot { const p = this.route!.at(t), dx = p.to[0] - p.at[0], dy = p.to[1] - p.at[1], dz = p.to[2] - p.at[2], l = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz) || 1e-3, rx = -dz / flat, rz = dx / flat; return { x: p.at[0] + dx / l * ahead + rx * side, y: p.at[1] + dy / l * ahead + rise, z: p.at[2] + dz / l * ahead + rz * side, yaw: Math.atan2(-dx, -dz) }; }
  /** Where you will be at second `t`: right on the way, so that you go through it. */
  on(t: number, side = 0, rise = 0): Spot { return this.at(t, 0, side, rise); }
  /** The same, from where you are now: it comes along. */
  here(ahead: number, side = 0, rise = 0): Spot { const c = this.f.cam; a.set(side, rise, -ahead).applyQuaternion(c.quaternion).add(c.position); b.set(0, 0, -1).applyQuaternion(c.quaternion); return { x: a.x, y: a.y, z: a.z, yaw: Math.atan2(-b.x, -b.z) }; }
  /** Size, tipped, turned (0 is facing you), rolled, and its own number. */
  put(name: string, o: Spot, size: number, rx = 0, ry = 0, rz = 0, own = 0): void { if (HARD.includes(name) && !this.kit.adult) return; this.flocks[name].put(o.x, o.y, o.z, size * this.k, rx, o.yaw + ry, rz, own); }
  /** Looking straight at you, wherever you go. */
  stare(name: string, o: Spot, size: number, own = 0, off = 0): void { const c = this.f.cam.position; a.set(c.x - o.x, c.y - o.y, c.z - o.z); E.set(-Math.atan2(a.y, Math.hypot(a.x, a.z)) + off * .4, Math.atan2(a.x, a.z) + off, 0); q.setFromEuler(E); this.flocks[name].putQ(o.x, o.y, o.z, size * this.k, q, own); }
  /** All round you, falling: a box of it that you are always in the middle of. */
  fall(name: string, n: number, box: V3, speed: number, size: number, spin = 1, seed = 1): void {
    if (HARD.includes(name) && !this.kit.adult) return; const c = this.f.cam.position; n = Math.round(n * this.kit.plenty); for (let i = 0; i < n; i++) { const w = (j: number, v: number, o: number) => { const x = rnd(i, seed + j) - (o - v * this.t) / box[j]; return o + (x - Math.floor(x) - .5) * box[j]; }, x = w(0, 0, c.x), y = w(1, -speed * (.6 + .8 * rnd(i, seed + 7)), c.y), z = w(2, 0, c.z), d = Math.hypot(x - c.x, y - c.y, z - c.z), edge = step(box[2] * .5, box[2] * .36, Math.abs(z - c.z)) * step(box[0] * .5, box[0] * .4, Math.abs(x - c.x)) * step(1.6, 3.4, d); this.flocks[name].put(x, y, z, size * (.6 + .8 * rnd(i, seed + 8)) * edge * this.k, this.t * spin * (.4 + rnd(i, seed + 9)) + i, i * 2.4 + this.t * spin * .3, i, rnd(i, seed + 10)); }
  }
  /** A snake along a line, `n` lengths of it, its head at the end of it. */
  snake(line: (u: number) => V3, n: number, r: number, bite = .3): void {
    n = Math.min(n, 230); let p = line(0); for (let i = 1; i <= n; i++) { const u = i / n, o = line(u); a.set(o[0] - p[0], o[1] - p[1], o[2] - p[2]); const l = a.length(); a.normalize(); q.setFromUnitVectors(up, a); if (i < n) this.flocks.coil.putQ((o[0] + p[0]) / 2, (o[1] + p[1]) / 2, (o[2] + p[2]) / 2, Math.max(r * 2 * step(0, .35, u) + .02, l * .82 * step(0, .1, u)) * this.k, q, u); else { E.set(-Math.asin(a.y), Math.atan2(a.x, a.z), 0); q.setFromEuler(E); this.flocks.viper.putQ(o[0], o[1], o[2], r * 3.1 * this.k, q, bite); } p = o; }
  }
  /** Smoke off the end of something. */
  puff(o: { x: number; y: number; z: number }, size: number): void { if (this.n < PLUMES) this.plumes[this.n++].set(o.x, o.y, o.z, size * this.k); }
  /** Poured, from here down. */
  pour(o: Spot, thick: number): void { this.flow.set(o.x, o.y, o.z, thick * this.k); }
  /** A light of its own: it takes the place of the world's faintest. */
  lamp(o: Spot, reach: number, colour: string, power: number): void { if (this.lamps < 2) this.kit.lamp(3 - this.lamps++, o.x, o.y, o.z, reach, colour, power * this.k); }
  frame(f: Frame, scenes: Scene[]): void {
    this.f = f; this.s = f.s; this.t = f.h.t; this.n = 0; this.lamps = 0; this.flow.set(0, -9999, 0, 0);
    for (const [from, to, put] of scenes) { if (f.s < from || f.s > to) continue; const soft = Math.min(1.6, (to - from) * .2); this.k = step(from, from + soft, f.s) * step(to, to - soft, f.s); this.u = (f.s - from) / (to - from); put(this); }
    while (this.n < PLUMES) this.plumes[this.n++].set(0, -9999, 0, 0); for (const k in this.flocks) this.flocks[k].done();
  }
}
/** The same world, and what is really going on in it. */
export function dose(w: WorldDef, d: Dose): WorldDef {
  const plumes = Array.from({ length: PLUMES }, () => new THREE.Vector4(0, -9999, 0, 0)), flow = new THREE.Vector4(0, -9999, 0, 0);
  return { ...w, paints: { ...PAINTS, vsyrup: { c: d.syrup ?? "#3a0a6c", gloss: .98, glow: .4 }, vpill: { c: d.pill ?? "#b8aea0", gloss: .75 }, ...d.paints, ...w.paints }, borrow: { ...w.borrow, vice: d.things }, says: { ...w.says, uPlume: plumes, ...(d.pours ? { uFlow: flow } : {}) }, build: (kit) => { const run = w.build(kit), table = new Table(kit, d, w.route instanceof Path ? w.route : null, plumes, flow); return (f) => { run(f); table.frame(f, d.scenes); }; } };
}
