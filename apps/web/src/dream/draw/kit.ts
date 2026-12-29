/**
 * What a world is built with. A world says what things there are, what they are painted with, what the sky is and how
 * space bends; this makes the meshes. Everything about where things are is worked out each frame from the song, so
 * there is nothing here that remembers.
 */
import * as THREE from "three";
import type { Move } from "../drive";
import type { Path } from "../path";
import type { Hear } from "../types";
import { LIGHT, NOISE, SAID } from "./glsl";
import type { Pack, Thing } from "./pack";
import type { Voices } from "./say";

export interface Paint { c: string; glow?: number; gloss?: number; metal?: number; sheen?: number }
/** One frame, as a world sees it. */
export interface Frame {
  h: Hear; /** The second of the story this is, as it was written: a drop is where it was written to be, whatever the recording. */ s: number; /** The written timeline, right now. */ p: Record<string, number>; /** How far each of the world's own `ways` has come, and how far it will have come by the end. */ way: Record<string, number>; end: Record<string, number>;
  /** 0 to 1 as the world comes apart, at the end of its song. */ undo: number; /** Seconds left of the song. */ left: number; cam: THREE.PerspectiveCamera; aspect: number; /** Reduced motion: the camera stays put. */ gentle: boolean;
}
export interface Look { /** Added to the shadows, and what the lights are multiplied by. */ lift?: string; gain?: string; sat?: number; bloom?: number; exposure?: number; /** What the lines are drawn in when everything turns to lines. */ ink?: string }
export interface WorldDef {
  paints: Record<string, Paint>;
  /** Has to say what `vec3 sky(vec3 d)` is. May say what `vec3 warp(vec3 p)` is, if `bends`. */ glsl: string; bends?: boolean; /** Says what `vec3 inked(vec3 c)` is: how the finished picture is printed, by a world that is printed. HERE is where on the page, in heights of it. */ prints?: boolean;
  /** Distances: how fast, given the timeline and the song. Added up beforehand, so that a seek lands in the right place. */
  ways?: Record<string, (p: Record<string, number>, h: Hear) => number>;
  /** Things of other worlds that stand here too: { hills: ["lamp", "horse:mare"] }. */ borrow?: Record<string, string[]>;
  /** The words that mean something, and how all the others are felt: `jolt` metres the ground jumps, `wave` metres a second it goes out at, `punch` degrees the view closes in. */ moves?: Move[]; feel?: { jolt?: number; wave?: number; punch?: number; smear?: number; ring?: number };
  /** The one way through it, for a world that is a journey. */ route?: Path; /** How its words are said. */ voices?: Voices;
  look?: Look; /** Uniforms of its own, by name. */ says?: Record<string, number | THREE.Vector3 | THREE.Vector4 | THREE.Vector4[] | THREE.Texture>;
  build(kit: Kit): (f: Frame) => void;
}

/** 0 to 1, always the same for the same two numbers. */
export function rnd(i: number, k = 0): number { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 11, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
export const wrap = (x: number, n: number): number => ((x % n) + n) % n;
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A tall screen sees as much from side to side as it can without a fish eye. */
export const lens = (fov: number, aspect: number): number => aspect < 1.25 ? Math.min(88, fov * (1 + (1.25 - aspect) * .55)) : fov;
export const step = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** How many pixels tall the picture is. The same for every world. */
export const TALL = { value: 720 };
/** The most colours any world has. */
export const MAX_PAINTS = 60;
const e = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion();
const PLAIN_PART = "void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) {}", PLAIN_SKIN = "void skin(inout Surf s) {}";

/** Many of one thing. */
export class Flock {
  readonly mesh: THREE.Mesh; private pos: THREE.InstancedBufferAttribute; private turn: THREE.InstancedBufferAttribute; private own: THREE.InstancedBufferAttribute; private n = 0; private twin: THREE.Mesh | null = null;
  constructor(geo: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial, readonly max: number, mirror?: THREE.ShaderMaterial) {
    const at = (name: string) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
    this.pos = at("iPos"); this.turn = at("iRot"); this.own = at("iMix"); this.mesh = new THREE.Mesh(geo, material); this.mesh.frustumCulled = false;
    if (mirror) { this.twin = new THREE.Mesh(geo, mirror); this.twin.frustumCulled = false; this.mesh.add(this.twin); }
  }
  /** The next one goes here: where, how big, turned how (tipped, facing, rolled), and up to four numbers of its own. */
  put(x: number, y: number, z: number, s = 1, rx = 0, ry = 0, rz = 0, a = 0, b = 0, c = 0, d = 0): void { if (s > 0) { q.setFromEuler(e.set(rx, ry, rz)); this.putQ(x, y, z, s, q, a, b, c, d); } }
  putQ(x: number, y: number, z: number, s: number, r: THREE.Quaternion, a = 0, b = 0, c = 0, d = 0): void {
    if (this.n >= this.max || s <= 0) return; const i = this.n++ * 4, p = this.pos.array, t = this.turn.array, o = this.own.array;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = s; t[i] = r.x; t[i + 1] = r.y; t[i + 2] = r.z; t[i + 3] = r.w; o[i] = a; o[i + 1] = b; o[i + 2] = c; o[i + 3] = d;
  }
  /** That was all of them. */
  done(): void {
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n; this.mesh.visible = this.n > 0;
    for (const a of [this.pos, this.turn, this.own]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = this.n > 0; } this.n = 0;
  }
}

export interface Touch { /** `part(p, n, k, m, own)`: how its pieces move. */ part?: string; /** `skin(s)`: last word on how it looks. Knows vL (where on the thing), vW (where in the world), vMix, vOwn, vPart, vPaint. */ skin?: string; clear?: boolean; add?: boolean; both?: boolean; order?: number; depth?: boolean; mirror?: boolean; /** Space doesn't bend it. */ stiff?: boolean }

/** How many letters a thing may be made of: the last ones said. */
export const SPELT = 32;
let none: THREE.DataTexture | null = null; const blank = () => { if (!none) { none = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); none.needsUpdate = true; } return none; };
// spell(p): over .5 inside a letter. One letter to a square of p, reading along x and then down, over and over
const TYPE = /* glsl */ `uniform sampler2D uType; uniform vec4 uGlyph[${SPELT}]; uniform float uGlyphs; float spell(vec2 p) { if (uGlyphs < .5) return 0.; vec2 c = floor(p), f = fract(p), px = fwidth(p); vec4 b = uGlyph[int(mod(c.x - c.y * 7., uGlyphs))]; if (b.z <= 0.) return 0.; vec2 k = (b.zw - b.xy) * vec2(textureSize(uType, 0)); return textureLod(uType, mix(b.xy, b.zw, f), max(0., log2(max(px.x * k.x, px.y * k.y)))).r; }\n`;

export class Kit {
  readonly scene = new THREE.Scene(); readonly u: Record<string, THREE.IUniform>;
  private head: string; private made: { dispose(): void }[] = []; private coats: { colour: THREE.Vector3[]; coat: THREE.Vector4[] }; private quad: THREE.BufferGeometry | null = null;

  /** Whoever is watching said they are over 18. */ adult = false;
  constructor(readonly def: WorldDef, readonly pack: Pack | null, params: string[], /** 1 on a computer, about half on a phone. */ readonly plenty: number) {
    this.u = { uType: { value: blank() }, uGlyph: { value: Array.from({ length: SPELT }, () => new THREE.Vector4()) }, uGlyphs: { value: 0 }, uTall: TALL, uT: { value: 0 }, uGo: { value: 0 }, uKick: { value: 0 }, uBass: { value: 0 }, uHigh: { value: 0 }, uVoice: { value: 0 }, uEnergy: { value: 0 }, uBeat: { value: 0 }, uUndo: { value: 0 }, uFog: { value: .01 }, uAspect: { value: 1.7 }, uHit: { value: 0 }, uHeld: { value: 0 }, uRush: { value: 0 }, uHush: { value: 0 }, uWord: { value: 0 }, uSide: { value: 0 }, uRip: { value: new THREE.Vector4(99, 0, 60, 6) }, uEye: { value: new THREE.Vector3() }, uKey: { value: new THREE.Vector3(.4, .8, .4).normalize() }, uKeyCol: { value: new THREE.Color(1, 1, 1) }, uDome: { value: new THREE.Color(.4, .4, .5) }, uGround: { value: new THREE.Color(.1, .1, .12) }, uLamp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uLampCol: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) } };
    for (const k of params) this.u["p_" + k] = { value: 0 };
    const says = Object.entries(def.says ?? {}); for (const [k, v] of says) this.u[k] = { value: v };
    this.head = `${NOISE}\n${SAID} uniform float uTall;\n#define JOLT ${(def.feel?.jolt ?? .35).toFixed(3)}\n${params.map((k) => `uniform float p_${k};`).join(" ")}\n${says.map(([k, v]) => `uniform ${typeof v === "number" ? "float" : v instanceof THREE.Texture ? "sampler2D" : Array.isArray(v) || v instanceof THREE.Vector4 ? "vec4" : "vec3"} ${k}${Array.isArray(v) ? `[${v.length}]` : ""};`).join(" ")}\n${def.glsl}\n${def.bends ? "#define WARP" : ""}\n${def.prints ? "" : "#define inked(c) (c)"}\n`;
    const names = pack?.paints ?? []; const of = (n: string): Paint => def.paints[n] ?? { c: "#8a8a8a" };
    const colour = (c: string) => { const k = new THREE.Color(c); return new THREE.Vector3(k.r, k.g, k.b); };
    this.coats = { colour: names.map((n) => colour(of(n).c)), coat: names.map((n) => { const p = of(n); return new THREE.Vector4(p.glow ?? 0, p.gloss ?? .2, p.metal ?? 0, p.sheen ?? 0); }) };
    if (names.length > MAX_PAINTS) throw new Error(`${names.length} colours, and room for ${MAX_PAINTS}.`);
    while (this.coats.colour.length < MAX_PAINTS) { this.coats.colour.push(new THREE.Vector3(.5, .5, .5)); this.coats.coat.push(new THREE.Vector4(0, .2, 0, 0)); }
  }

  /** Light: a sun of some sort, what comes from above and from below, and how thick the air is. */
  light(key: [number, number, number], colour: string, power: number, dome: string, up: number, ground: string, down: number, fog: number): void {
    (this.u.uKey.value as THREE.Vector3).set(...key).normalize(); (this.u.uKeyCol.value as THREE.Color).set(colour).multiplyScalar(power); (this.u.uDome.value as THREE.Color).set(dome).multiplyScalar(up); (this.u.uGround.value as THREE.Color).set(ground).multiplyScalar(down); this.u.uFog.value = fog;
  }
  lamp(i: number, x: number, y: number, z: number, reach: number, colour: string, power: number): void { (this.u.uLamp.value as THREE.Vector4[])[i].set(x, y, z, reach); (this.u.uLampCol.value as THREE.Color[])[i].set(colour).multiplyScalar(power); }
  say(name: string, v: number): void { this.u[name].value = v; }

  private material(vert: string, frag: string, t: Touch, own: Record<string, THREE.IUniform> = {}, defines: Record<string, string> = {}): THREE.ShaderMaterial {
    const m = new THREE.ShaderMaterial({ vertexShader: "#define HERE vec2(0.)\n" + this.head + vert, fragmentShader: "#define HERE (gl_FragCoord.xy / uTall)\n" + this.head + LIGHT + TYPE + frag, uniforms: { ...this.u, ...own }, defines: t.stiff ? { ...defines, STIFF: "" } : defines, side: t.both ? THREE.DoubleSide : THREE.FrontSide, transparent: !!(t.clear || t.add), depthWrite: t.depth ?? !(t.clear || t.add), blending: t.add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
    this.made.push(m); return m;
  }
  private place<T extends THREE.Mesh>(m: T, order = 0): T { m.renderOrder = order; m.frustumCulled = false; this.scene.add(m); return m; }

  /** Up to `max` of something Blender made. */
  things(name: string, max: number, t: Touch = {}): Flock {
    const it: Thing | undefined = this.pack?.things[name]; if (!it) throw new Error(`There is no ${name} in this world.`);
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(it.position, 4, true)); geo.setAttribute("normal", new THREE.BufferAttribute(it.normal, 4, true)); geo.setAttribute("paint", new THREE.BufferAttribute(it.paint, 4)); geo.setIndex(new THREE.BufferAttribute(it.index, 1)); this.made.push(geo);
    const pivots = (it.pivots.length ? it.pivots : [[0, 0, 0]]).map((p) => new THREE.Vector3(...p)), own = { uScale: { value: it.scale }, uPiv: { value: pivots }, uCol: { value: this.coats.colour }, uCoat: { value: this.coats.coat } };
    const vert = `attribute vec4 paint, iPos, iRot, iMix; uniform float uScale; uniform vec3 uPiv[${pivots.length}]; flat varying float vPaint, vOwn, vPart; flat varying vec4 vMix; varying float vAo; varying vec3 vN, vW, vL;
      ${t.part ?? PLAIN_PART}
      void main() { vec3 p = position * uScale, n = normal; float own = paint.w / 255.; vec4 m = iMix; vPart = paint.z; vL = p; part(p, n, paint.z, m, own); vMix = m; vOwn = own; vPaint = paint.x; vAo = paint.y / 255.;
        vec3 w = turn(iRot, p * iPos.w) + iPos.xyz; n = normalize(turn(iRot, n));
        #ifdef MIRROR
          w.y = -w.y; n.y = -n.y;
        #endif
        #if defined(WARP) && !defined(STIFF)
          vec3 a = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, a), w0 = warp(w); n = normalize(cross(warp(w + a * .05) - w0, warp(w + b * .05) - w0)); w = w0;
        #endif
        #ifndef STIFF
          w.y += ripple(w) * JOLT;
        #endif
        vN = n; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
    const frag = `uniform vec3 uCol[${MAX_PAINTS}]; uniform vec4 uCoat[${MAX_PAINTS}]; flat varying float vPaint, vOwn, vPart; flat varying vec4 vMix; varying float vAo; varying vec3 vN, vW, vL;
      #define IS(k) (int(vPaint + .5) == k)
      ${this.named()}
      ${t.skin ?? PLAIN_SKIN}
      void main() { int k = int(vPaint + .5); vec4 c = uCoat[k]; Surf s = Surf(uCol[k], c.x, c.y, c.z, c.w, normalize(vN), vAo, 1.); skin(s); gl_FragColor = vec4(inked(fogged(lit(s, vW), vW)), s.alpha); }`;
    const f = new Flock(geo, this.material(vert, frag, t, own), max, t.mirror ? this.material(vert, frag, { ...t, both: true }, own, { MIRROR: "" }) : undefined); this.place(f.mesh, t.order); return f;
  }
  /** `#define GLASS 3`, so that a shader can say IS(P_glass). */
  private named(): string { return Object.keys(this.def.paints).map((n) => `#define P_${n} ${this.pack?.paints.indexOf(n) ?? -1}`).join("\n"); }

  /** A sheet, `x` by `y`: `vec3 shape(vec2 uv, float i)` says where it goes and `skin(s)` how it looks. Knows vUv, vI (which copy) and vW. */
  sheet(x: number, y: number, t: Touch & { shape: string; copies?: number; flatShade?: boolean }): THREE.Mesh<THREE.InstancedBufferGeometry> {
    const grid = new THREE.PlaneGeometry(1, 1, x, y), geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", grid.getAttribute("position")); geo.setAttribute("uv", grid.getAttribute("uv")); geo.setIndex(grid.getIndex()); const n = t.copies ?? 1; geo.instanceCount = n; geo.setAttribute("iId", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); this.made.push(geo, grid);
    const vert = `attribute float iId; varying vec2 vUv; flat varying float vI; varying vec3 vN, vW; const float COPIES = ${n.toFixed(1)};
      ${t.shape}
      #if defined(WARP) && !defined(STIFF)
        #define PUT(a) warp(shape(a, iId))
      #else
        #define PUT(a) shape(a, iId)
      #endif
      void main() { vUv = uv; vI = iId; vec2 d = vec2(${(.25 / x).toFixed(6)}, ${(.25 / y).toFixed(6)}); vec3 w = PUT(uv); vN = cross(PUT(uv + vec2(d.x, 0.)) - PUT(uv - vec2(d.x, 0.)), PUT(uv + vec2(0., d.y)) - PUT(uv - vec2(0., d.y)));
        #ifndef STIFF
          w.y += ripple(w) * JOLT;
        #endif
        vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
    const frag = `varying vec2 vUv; flat varying float vI; varying vec3 vN, vW; const float COPIES = ${n.toFixed(1)};
      ${t.skin ?? PLAIN_SKIN}
      void main() { Surf s = Surf(vec3(.5), 0., .2, 0., 0., ${t.flatShade ? "cross(dFdx(vW), dFdy(vW))" : "vN"}, 1., 1.); skin(s); gl_FragColor = vec4(inked(fogged(lit(s, vW), vW)), s.alpha); }`;
    return this.place(new THREE.Mesh(geo, this.material(vert, frag, { both: true, ...t })), t.order);
  }

  /** Specks: `mote(i, s, p, size, tail, col)` says where each is (s is four numbers of its own); `spark(q, c)` what one looks like, from -1 to 1 across. */
  motes(n: number, t: { mote: string; spark?: string; add?: boolean; order?: number }): THREE.Mesh<THREE.InstancedBufferGeometry> {
    const geo = new THREE.InstancedBufferGeometry(); if (!this.quad) { this.quad = new THREE.PlaneGeometry(2, 2); this.made.push(this.quad); }
    n = Math.max(1, Math.round(n * this.plenty)); geo.setAttribute("position", this.quad.getAttribute("position")); geo.setIndex(this.quad.getIndex()); geo.instanceCount = n; geo.setAttribute("iSeed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => rnd(i >> 2, i & 3)), 4)); geo.setAttribute("iId", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); this.made.push(geo);
    const vert = `attribute vec4 iSeed; attribute float iId; varying vec2 vQ; varying vec4 vC; flat varying vec4 vS;
      ${t.mote}
      void main() { vec3 p = vec3(0.), tail = vec3(0.); float size = .1; vec4 c = vec4(1.); mote(iId, iSeed, p, size, tail, c); vQ = position.xy; vS = iSeed; vec4 v = viewMatrix * vec4(p, 1.); float d = max(-v.z, .01); c.a *= exp(-pow(d * uFog, 1.6)) * smoothstep(.15, .8, d); vC = c;
        if (dot(tail, tail) > 0.) { vec4 b = viewMatrix * vec4(p + tail, 1.); vec2 along = b.xy - v.xy; float l = length(along); vec2 a = l > 1e-4 ? along / l : vec2(0., 1.); v = mix(v, b, position.y * .5 + .5); v.xy += vec2(-a.y, a.x) * position.x * size + a * position.y * size; } else v.xy += position.xy * size;
        gl_Position = c.a <= .002 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`;
    const frag = `varying vec2 vQ; varying vec4 vC; flat varying vec4 vS;
      ${t.spark ?? "vec4 spark(vec2 q, vec4 c) { float r = dot(q, q); return vec4(c.rgb, c.a * exp(-r * 4.) * (1. - r)); }"}
      void main() { vec4 c = spark(vQ, vC); if (c.a <= .003) discard; gl_FragColor = c; }`;
    return this.place(new THREE.Mesh(geo, this.material(vert, frag, { add: t.add ?? true, clear: !(t.add ?? true), both: true })), t.order ?? 20);
  }

  /** Behind everything. Drawn after the solid things, so that only the bits that show cost anything. */
  dome(): void {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.made.push(geo);
    this.place(new THREE.Mesh(geo, this.material(`varying vec3 vD; void main() { vec4 v = vec4(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1., 0.); vD = (v * viewMatrix).xyz; gl_Position = vec4(position.xy, 1., 1.); }`, "varying vec3 vD; void main() { gl_FragColor = vec4(inked(sky(normalize(vD))), 1.); }", { depth: false })), 10);
  }
  dispose(): void { for (const d of this.made) d.dispose(); this.scene.clear(); }
}
