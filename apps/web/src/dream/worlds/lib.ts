/** What the night is made of, in every world: weather, lamps, people, buildings, and a head to see it all from. */
import * as THREE from "three";
import { C } from "../draw/glsl";
import { clamp, type Flock, type Frame, type Kit, mix, step } from "../draw/kit";
import type { Path, Pose, Stop } from "../path";

export type V3 = [number, number, number];
/** Straight lines between [second, value]s, eased. */
export const keys = (...k: [number, number][]) => (t: number): number => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const [a, x] = k[i], [b, y] = k[i + 1]; return mix(x, y, clamp((t - a) / (b - a))); };
/** 1 between a and b, with soft ends. */
export const during = (t: number, a: number, b: number, soft = 1.5): number => step(a - soft, a, t) * (1 - step(b, b + soft, t));
/** A stretch of the way, from a sum: `n` stops from second a to second b. */
export const along = (a: number, b: number, n: number, f: (k: number, t: number) => Omit<Stop, "t">): Stop[] => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), t = mix(a, b, k); return { t, ...f(k, t) }; });

/** Every light in a world, and the four that matter most from here. */
export class Lights {
  private all: [number, number, number, number, string, number][] = [];
  add(x: number, y: number, z: number, reach: number, colour: string, power: number): void { if (power > .01) this.all.push([x, y, z, reach, colour, power]); }
  send(kit: Kit, at: V3): void { const far = (l: number[]) => l[5] as number / (6 + Math.hypot((l[0] as number) - at[0], (l[1] as number) - at[1], (l[2] as number) - at[2])); this.all.sort((a, b) => far(b as unknown as number[]) - far(a as unknown as number[])); for (let i = 0; i < 4; i++) { const l = this.all[i]; if (l) kit.lamp(i, ...l); else kit.lamp(i, 0, -999, 0, 1, "#000000", 0); } this.all = []; }
}
/** Be where the way says, breathing. `hum`: how unsteady. */
export function ride(f: Frame, route: Path, hum = 1, look?: (p: Pose) => void): Pose {
  const p = route.at(f.gentle ? Math.floor(f.s / 9) * 9 + 4 : f.s), t = f.h.t, k = f.gentle ? 0 : hum, c = f.cam; look?.(p);
  c.position.set(p.at[0] + k * .05 * Math.sin(t * .9), p.at[1] + k * .04 * Math.sin(t * 1.3), p.at[2]); c.lookAt(p.to[0], p.to[1], p.to[2]); c.rotateZ(p.roll + k * .014 * Math.sin(t * .7)); c.fov = p.fov - (f.gentle ? 0 : f.h.kick * 1.1); return p;
}
export const done = (...all: (Flock | Flock[])[]): void => { for (const f of all.flat()) f.done(); };

/** Turning a part of something about a joint: `about` nods, `side` leans, `yaw` turns. */
export const JOINTS = "void about(inout vec3 p, inout vec3 n, vec3 c, float a) { mat2 m = rot(-a); p.yz = m * (p.yz - c.yz) + c.yz; n.yz = m * n.yz; } void side(inout vec3 p, inout vec3 n, vec3 c, float a) { mat2 m = rot(a); p.xy = m * (p.xy - c.xy) + c.xy; n.xy = m * n.xy; } void yaw(inout vec3 p, inout vec3 n, vec3 c, float a) { mat2 m = rot(a); p.xz = m * (p.xz - c.xz) + c.xz; n.xz = m * n.xz; }";
/** Somebody walking. iMix.x: where in the stride, iMix.y: how hard. */
export const WALK = `${JOINTS} void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { int i = int(k + .5); float s = sin(m.x * 6.2832) * m.y; if (i == 1) about(p, n, uPiv[1], s * .55); if (i == 2) about(p, n, uPiv[2], -s * .55); if (i == 3) about(p, n, uPiv[3], s * .18); if (i == 0) { p.x += .02 * s * smoothstep(1.6, .4, p.y); p.z -= .05 * abs(s) * smoothstep(1.2, .4, p.y); } p.y += .03 * abs(cos(m.x * 6.2832)) * m.y; }`;
/** An arm out of the ground, swaying: iMix.x is whose. */
export const SWAY = "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float b = p.y + 2.4; p.x += b * b * .035 * sin(uBeat * 3.1416 + m.x * 1.2); p.z += b * b * .02 * cos(uBeat * 1.5708 + m.x * 5.); }";
/** Black, with a burning edge: whatever is between you and the light. */
export const edged = (rim: string, body = "#050406", k = 2, power = .9): string => `void skin(inout Surf s) { float r = pow(1. - abs(dot(normalize(vN), normalize(uEye - vW))), ${k.toFixed(1)}); s.col = ${C(body)} + ${C(rim)} * r; s.glow = r * ${power.toFixed(2)} * (1. + .5 * uHit); s.gloss = .6; }`;
/** An animal of smoke and fire: veins of light that run up it. */
export const burning = (hot: string, body = "#050305"): string => `void skin(inout Surf s) { float f = noise3(vL * 3.5 + vec3(0., -uT * 1.4, uT * 2.)), r = pow(1. - abs(dot(normalize(vN), normalize(uEye - vW))), 2.), v = max(smoothstep(.54, .8, f), r); s.col = mix(${C(body)}, ${C(hot)}, v); s.glow = 2.1 * max(smoothstep(.54, .8, f), r * .9) * (1. + uHit); s.gloss = .5; }`;
export const GALLOP2 = `${JOINTS} void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { float s = m.x * 6.2832, g = m.y; int i = int(k + .5); if (i >= 2 && i <= 9) { int leg = i > 5 ? i - 4 : i; float o = leg == 2 ? 0. : leg == 3 ? .9 : leg == 4 ? 2.7 : 3.5; if (i > 5) about(p, n, uPiv[i], (leg < 4 ? 1. : -1.) * g * max(0., cos(s + o)) * 1.15); about(p, n, uPiv[leg], g * sin(s + o) * .78); } else if (i == 1) about(p, n, uPiv[1], g * .14 * sin(s + .5)); about(p, n, vec3(0., 1., 0.), g * .07 * sin(s + 1.2)); p.y += g * .16 * (.5 + .5 * sin(s + 2.2)); }`;
/** A building's skin. iMix: which one, how many windows are lit, how far gone to `mad`. Its windows answer the words, from you outwards. */
export const facade = (warm: string, other: string, mad: string, power = 1): string => `void skin(inout Surf s) { if (IS(P_win)) { vec2 g = floor(vec2(abs(vN.x) > .5 ? vL.z + 31. : vL.x, vL.y) * 1.05 + vMix.x * 40.); float k = h2(g), on = max(step(1. - vMix.y, k), step(.35, ripple(vW)) * step(.45, h2(g + uWord))), f = h2(g + 5.); vec3 a = f < .8 ? ${C(warm)} : f < .93 ? ${C(other)} : ${C(mad)}; a = mix(a, ${C(mad)}, vMix.z); s.col = on > .5 ? a : vec3(.010); s.gloss = .9; float tv = f > .8 && f < .93 ? .55 + .45 * noise(vec2(uT * 3.5, k * 99.)) : 1.; s.glow = on * (.3 + 1.0 * h2(g + 11.)) * tv * ${power.toFixed(2)}; } if (IS(P_wall)) s.col *= .7 + .6 * noise(vL.xy * 1.7 + vL.z); if (IS(P_tail)) s.glow = 1. + 4. * step(.5, fract(uT * .5 + vMix.x)); }`;

/** Anywhere round you, whatever you do: a box of it `b` big that you are always in the middle of. */
export const ROUND = "vec3 about_(vec3 s, vec3 b, vec3 v) { return uEye + (fract(s - (uEye - v) / b) - .5) * b; }";
export const rain = (kit: Kit, colour: string, much: string, n = 1500, up = false): THREE.Mesh => kit.motes(n, { mote: `${ROUND} void mote(float i, vec4 s, inout vec3 p, inout float size, inout vec3 tail, inout vec4 c) { p = about_(s.xyz, vec3(26., 20., 26.), vec3(0., ${up ? "" : "-"}uT * 21., 0.)); tail = vec3(.05, .75, 0.); size = .008; c = vec4(${C(colour)}, .24 * (${much})); }` });
export const embers = (kit: Kit, colour: string, much: string, n = 700, rise = 1.4): THREE.Mesh => kit.motes(n, { mote: `${ROUND} void mote(float i, vec4 s, inout vec3 p, inout float size, inout vec3 tail, inout vec4 c) { p = about_(s.xyz, vec3(60., 40., 60.), vec3(sin(uT * .3 + s.w * 6.) * 2., uT * (${rise.toFixed(2)} + s.w * ${rise.toFixed(2)}), 0.)); size = .02 + .04 * s.w; tail = vec3(0., (.12 + .25 * s.w) * ${rise > 0 ? "1." : "-1."}, 0.); c = vec4(${C(colour, 2.2)}, .8 * (${much}) * (.5 + .5 * sin(uT * 5. * s.w + s.x * 40.))); }` });
/** Lights far out of focus. */
export const bokeh = (kit: Kit, a: string, b: string, much: string, n = 150): THREE.Mesh => kit.motes(n, { order: 24, mote: `${ROUND} void mote(float i, vec4 s, inout vec3 p, inout float size, inout vec3 tail, inout vec4 c) { p = about_(s.xyz, vec3(70., 26., 70.), vec3(uT * .3, uT * .15, 0.)); size = .35 + .9 * s.w; c = vec4(s.w < .6 ? ${C(a)} : ${C(b)}, .11 * (${much}) * (.6 + .8 * uKick) * smoothstep(7., 16., length(p - uEye))); }`, spark: "vec4 spark(vec2 q, vec4 c) { float d = length(q); return vec4(c.rgb, c.a * smoothstep(1., .93, d) * (.55 + .45 * smoothstep(.6, .95, d))); }" });
/** Soft banks of it, hanging where you are going, lit from inside when somebody sings. */
export const smoke = (kit: Kit, colour: string, much: string, n = 60, size = 5): THREE.Mesh => kit.motes(n, { add: false, order: 19, mote: `${ROUND} void mote(float i, vec4 s, inout vec3 p, inout float size, inout vec3 tail, inout vec4 c) { p = about_(s.xyz, vec3(64., 20., 64.), vec3(uT * .5, uT * .12, uT * .2)); size = ${size.toFixed(1)} * (.6 + s.w); c = vec4(${C(colour)} * (.5 + .7 * uVoice + .8 * uHit), .17 * (${much}) * smoothstep(3., 12., length(p - uEye))); }`, spark: "vec4 spark(vec2 q, vec4 c) { float r = length(q), f = fbm(q * 1.6 + vS.xy * 30. + uT * .05); return vec4(c.rgb * (.4 + f), c.a * smoothstep(1., .2, r) * smoothstep(.25, .7, f)); }" });

/** Shader words more than one world uses. */
export const STUFF = /* glsl */ `
  /** An eye on a flat place, about 1 wide. x and y across it; w how open; look where it looks. rgb, and how much of it there is. */
  vec4 eye(vec2 q, float w, vec2 look, vec3 iris) { float lid = w * (.52 - .52 * q.x * q.x), in_ = smoothstep(.0, .035, lid - abs(q.y)), line = smoothstep(.05, .0, abs(abs(q.y) - lid)) * step(abs(q.x), 1.); vec2 d = q - look; float r = length(d), a = atan(d.y, d.x), pupil = .13 + .10 * uVoice + .06 * uHit, f = noise(vec2(a * 9., r * 9. - uT * .4)); vec3 c = mix(vec3(.55, .48, .44), mix(vec3(.02), iris, .25 + f), smoothstep(.40, .37, r)); c *= smoothstep(pupil - .015, pupil + .03, r); c += vec3(1.1) * smoothstep(.05, .03, length(d - vec2(-.10, .12))); c *= .35 + .65 * smoothstep(.0, .35, lid - abs(q.y)); return vec4(mix(iris * line * .5, c, in_), max(in_, line)); }
  /** Cloth in folds: how bright, from how far across it is. */
  float folds(float x, float y) { float f = x + .35 * noise(vec2(x * .6, y * .25)) + .10 * sin(y * .7 + x * 2.); return .5 + .5 * sin(f * 6.2832) * (.7 + .3 * noise(vec2(x * 3., 1.))); }
  /** Lines of light that crawl, where a slow noise is halfway. */
  float veins(vec2 p, float w) { float n = noise(p) * .65 + noise(p * 2.7 + 9.) * .35; return smoothstep(w, 0., abs(n - .5)); }
  /** Bricks: where the mortar isn't. */
  float bricks(vec2 p, out vec2 id) { p.x += .5 * mod(floor(p.y), 2.); id = floor(p); vec2 f = fract(p); return smoothstep(.0, .05, min(f.x, 1. - f.x)) * smoothstep(.0, .12, min(f.y, 1. - f.y)); }
  /** A set with nothing on. */
  float snow(vec2 p) { return h2(floor(p * 90.) + floor(uT * 14.)) * (.7 + .3 * sin(p.y * 160.)) + .35 * smoothstep(.1, .0, abs(fract(p.y * .5 + uT * .13) - .5)); }
  /** The light on the bottom of a pool. */
  float ripples(vec2 p) { float a = 0.; for (int i = 0; i < 3; i++) { p = rot(1.1) * p * 1.35; a += abs(sin(p.x + uT * .8 + sin(p.y * 1.3 + uT * .6))); } return pow(1. - a / 3., 3.); }`;
