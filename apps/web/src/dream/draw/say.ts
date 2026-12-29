/**
 * The words of a song, standing in its world. Each letter is a solid thing with a place and a way of arriving, so you can
 * walk up to a line, through it and past it. Like everything else here it is worked out from the second of the song alone.
 */
import * as THREE from "three";
import type { Path } from "../path";
import { type Block, lastOf, type Layout, set } from "../setting";
import type { Hear } from "../types";
import { type Phrase, spelt, type Word } from "../words";
import { NOISE } from "./glsl";
import { clamp, type Kit, lens, mix, rnd, SPELT, step } from "./kit";
import { type Glyph, Letters } from "./letters";

const LOOKS = ["card", "neon", "paint", "gold", "light", "ember"] as const;
export interface Voice {
  /** From this second of the story on. */ t: number; look?: (typeof LOOKS)[number]; layout?: Layout;
  in?: "slam" | "unfold" | "rise" | "drop" | "swarm" | "write"; out?: "fly" | "fall" | "burst" | "melt" | "fold" | "fade";
  /** In front of you on the way you are going, stuck to your eye, lying on the ground, or at one place in the world. */ where?: "ahead" | "view" | "ground" | "place";
  /** How far off, and how much of the screen's width it takes. */ near?: number; size?: number; x?: number; y?: number; roll?: number; yaw?: number; pitch?: number;
  /** How much it goes along with you: 0 stands still and is walked through. */ carry?: number; at?: [number, number, number]; /** How much of the screen's height it may take. */ most?: number; /** Its width in the world, for the ground and for a place. */ wide?: number;
  c?: string; c2?: string; /** Thickness, in heights of the type. */ deep?: number; /** So many paler copies behind it, sinking away; a held word drags them out. */ echo?: number;
}
/** A moment of the story, and the ways its lines may be said, taken in turn. */
export type Voices = (Voice & { or?: Partial<Voice>[] })[];

const VERT = /* glsl */ `attribute vec4 iPos, iRot, iUv, iBox, iFx, iCol; varying vec2 vUv, vQ; varying vec4 vFx, vCol; varying float vDeep;
  vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() { vec2 q = position.xy + .5; vQ = q; vUv = mix(iUv.xy, iUv.zw, q); vFx = iFx; vCol = iCol; vec2 p = mix(iBox.xy, iBox.zw, q); p.y *= iFx.x; vec4 v = viewMatrix * vec4(iPos.xyz + turn(iRot, vec3(p * iPos.w, 0.)), 1.); vDeep = -v.z; vFx.y *= smoothstep(1.0, 2.1, -v.z / max(iPos.w, .01)); /* a word that comes through the lens is gone before it fills it: no flash */ gl_Position = projectionMatrix * v; }`;
// iFx: how stretched, how solid, how lit, how far back in its own thickness (0 is the face)
const FRAG = /* glsl */ `uniform sampler2D tType; uniform float uT, uKick, uGhost; varying vec2 vUv, vQ; varying vec4 vFx, vCol; varying float vDeep; ${NOISE}
  void main() {
    float d = texture2D(tType, vUv).r, w = max(fwidth(d) * .75, .004), body = smoothstep(.5 - w, .5 + w, d), back = vFx.w, a = vFx.y * smoothstep(.35, 1.3, vDeep); int look = int(vCol.w + .5); vec3 c = vCol.rgb; vec2 px = vUv * vec2(2048., 2048.);
    vec2 g = vec2(dFdx(d), dFdy(d)); vec2 slope = length(g) > 1e-5 ? normalize(g) : vec2(0.); float bevel = smoothstep(.72, .5, d);
    if (uGhost > .5) { gl_FragColor = vec4(c * .6, body * a * .07 * step(back, .001)); if (gl_FragColor.a < .004) discard; return; }
    if (look == 1) { if (back > .001) discard; float tube = exp(-pow(abs(d - .60) * 17., 2.)), core = exp(-pow(abs(d - .60) * 46., 2.)), halo = smoothstep(.0, .6, d) * (1. - body * .45); vec3 x = c * (tube * 2.6 + halo * .32) * vFx.z + vec3(1., .95, .9) * core * 2.2 * vFx.z; float k = max(max(tube, halo * .5), body * .55) * a; gl_FragColor = vec4(x, k); if (k < .004) discard; return; }
    if (look == 4) { if (back > .001) discard; float halo = smoothstep(.10, .5, d); halo *= halo; gl_FragColor = vec4(c * (body * .92 + halo * (1. - body) * .16) * vFx.z, max(body, halo * .28) * a); if (gl_FragColor.a < .004) discard; return; }
    if (back > .001) { float k = smoothstep(.5 - w, .5 + w, d + .015); if (k * a < .01) discard; vec3 side = look == 0 ? mix(vec3(.95, .9, .82), c, .15) * mix(.62, .18, back) : look == 5 ? c * vec3(.20, .07, .04) * mix(1., .1, back) : c * mix(.5, .10, back); gl_FragColor = vec4(side, k * a); return; }
    if (look == 0) { c *= .90 + .10 * noise(px * .22) + .05 * noise(px * vec2(.05, .9)); c = mix(c, vec3(1., .97, .92), smoothstep(.60, .55, d) * .9); c *= 1. + .22 * dot(slope, vec2(-.5, .8)) * bevel; }
    if (look == 2) { float worn = noise(px * .06) * .6 + noise(px * .4) * .4; body *= smoothstep(.16, .34, worn); }
    if (look == 3) { float s = dot(slope, vec2(-.55, .83)) * bevel, sweep = .5 + .5 * sin(vUv.x * 90. + vQ.y * 5. - uT * 1.6); c *= .55 + .55 * vQ.y + 1.5 * max(s, 0.) - .35 * max(-s, 0.) + .7 * pow(sweep, 10.); }
    if (look == 5) { float f = noise(px * .05 + vec2(0., -uT * 3.)) * .7 + noise(px * .16 + vec2(0., -uT * 6.)) * .3; c = mix(c * .34, c * .92 + vec3(.10, .03, .0), smoothstep(.22, .62, f + (1. - vQ.y) * .22)); c += vCol.rgb * bevel * .4; }
    if (body * a < .004) discard; gl_FragColor = vec4(c * vFx.z, body * a);
  }`;

/** Seconds a word sets off before it is sung, so that it is there to be read when you hear it and not a moment after. */
const EARLY = { slam: .11, unfold: .19, rise: .19, drop: .25, swarm: .24, write: .17 } as const;
const LAYERS = 7, MOST = 3600, back = (x: number) => { const s = 1.9, y = x - 1; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (s + 1) * y * y * y + s * y * y; }, out3 = (x: number) => 1 - (1 - clamp(x)) ** 3;
interface Line { phrase: Phrase; voice: Voice; block: Block; aside: Block | null; last: number; n: number }

export class Say {
  readonly group = new THREE.Group(); private geo = new THREE.InstancedBufferGeometry(); private a: THREE.InstancedBufferAttribute[]; private mat: THREE.ShaderMaterial; private ghost: THREE.ShaderMaterial; private n = 0; /** How hard the voice is holding on. */ private pull = 0; private lines: Line[] = []; private wide = 0; private cols = new Map<string, THREE.Color>();
  private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private m = new THREE.Matrix4(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private o = new THREE.Vector3(); private R = new THREE.Vector3(); private U = new THREE.Vector3(); private F = new THREE.Vector3();
  constructor(private letters: Letters, private phrases: Phrase[], private voices: Voices, private route: Path | null, /** Story seconds from song seconds. */ private story: (t: number) => number) {
    const quad = new THREE.PlaneGeometry(1, 1); this.geo.setAttribute("position", quad.getAttribute("position")); this.geo.setIndex(quad.getIndex()); this.a = ["iPos", "iRot", "iUv", "iBox", "iFx", "iCol"].map((k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(k, b); return b; });
    const make = (ghost: number) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tType: { value: letters.texture }, uT: { value: 0 }, uKick: { value: 0 }, uGhost: { value: ghost } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, depthFunc: ghost ? THREE.GreaterDepth : THREE.LessEqualDepth }); this.mat = make(0); this.ghost = make(1);
    for (const [mat, order] of [[this.ghost, 60], [this.mat, 61]] as const) { const x = new THREE.Mesh(this.geo, mat); x.frustumCulled = false; x.renderOrder = order; this.group.add(x); }
  }
  /** Set every line for a screen of this shape. */
  private lay(aspect: number): void {
    const ruler = { wide: (c: number, g: string) => this.letters.glyph(c, g)?.wide ?? .4, kern: (c: number, a: string, b: string) => this.letters.kern(c, a, b) }; let was: Voices[number] | null = null, turn = 0;
    this.lines = this.phrases.map((phrase, n) => {
      const s = this.story(phrase.t) + .05; let i = this.voices.length - 1; while (i > 0 && this.voices[i].t > s) i--; const v = this.voices[i]; turn = v === was ? turn + 1 : 0; was = v; const ways: Partial<Voice>[] = [{}, ...(v.or ?? [])], voice = { ...v, ...ways[turn % ways.length] };
      return { phrase, voice, n, last: lastOf(phrase), block: set(phrase.words, voice.layout ?? "poster", ruler, voice.where === "ground" ? .8 : aspect), aside: phrase.aside.length ? set(phrase.aside, phrase.aside.length > 4 ? "poster" : "line", ruler, 1.4) : null };
    });
  }
  private colour(c: string): THREE.Color { let k = this.cols.get(c); if (!k) this.cols.set(c, (k = new THREE.Color(c))); return k; }

  at(t: number, h: Hear, cam: THREE.PerspectiveCamera, aspect: number, gentle: boolean): void {
    if (Math.abs(aspect - this.wide) > .02) { this.wide = aspect; this.lay(aspect); } this.n = 0; this.pull = h.word.held; this.mat.uniforms.uT.value = this.ghost.uniforms.uT.value = t % 600; this.mat.uniforms.uKick.value = h.kick;
    for (const l of this.lines) { if (t < l.phrase.t - .5 || t > l.phrase.end + .75) continue; this.one(l, t, h, cam, aspect, gentle); }
    this.geo.instanceCount = this.n; this.group.visible = this.n > 0; if (this.n) for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; }
  }
  private basis(at: THREE.Vector3, to: THREE.Vector3, roll: number): void { this.F.copy(to).sub(at).normalize(); this.R.crossVectors(this.F, this.v.set(0, 1, 0)); if (this.R.lengthSq() < 1e-4) this.R.set(1, 0, 0); this.R.normalize(); this.U.crossVectors(this.R, this.F); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r = this.R.clone(); this.R.multiplyScalar(c).addScaledVector(this.U, s); this.U.multiplyScalar(c).addScaledVector(r, -s); } }
  private one(l: Line, t: number, h: Hear, cam: THREE.PerspectiveCamera, aspect: number, gentle: boolean): void {
    const v = l.voice, where = gentle && this.route ? "view" : v.where ?? (this.route ? "ahead" : "view"), near = v.near ?? 7, eye = this.o; let fov = cam.fov, wide: number;
    if (where === "ahead" || where === "ground") {
      const s = this.story(l.last), carry = aspect < 1 ? Math.max(.96, v.carry ?? 0) : v.carry ?? .7, p = this.route!.at(s + (this.story(Math.min(t, l.phrase.end + .7)) - s) * carry), a = new THREE.Vector3(...p.at), b = new THREE.Vector3(...p.to); fov = lens(p.fov, aspect);
      if (where === "ground") { b.y = a.y; this.basis(a, b, 0); eye.copy(a).addScaledVector(this.F, near).addScaledVector(this.R, v.x ?? 0); eye.y = v.y ?? .03; const f = this.F.clone(); this.F.set(0, -1, 0); this.U.copy(f); wide = v.wide ?? 6; }
      else { this.basis(a, b, p.roll); eye.copy(a).addScaledVector(this.F, near); }
    } else if (where === "place") { const y = v.yaw ?? 0, x = v.pitch ?? 0; this.R.set(Math.cos(y), 0, -Math.sin(y)); this.F.set(-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)); this.U.crossVectors(this.R, this.F); eye.set(...v.at!); wide = v.wide ?? 8; }
    else { const e = cam.matrixWorld.elements; this.R.set(e[0], e[1], e[2]); this.U.set(e[4], e[5], e[6]); this.F.set(-e[8], -e[9], -e[10]); eye.set(e[12], e[13], e[14]).addScaledVector(this.F, near + (gentle ? 0 : .35 * near * (.5 - step(l.phrase.t - .3, l.phrase.end + .5, t)))); }
    const high = 2 * near * Math.tan(fov * Math.PI / 360), across = high * aspect, fits = (b: Block, size: number) => Math.min(size * across, (aspect < 1 ? Math.min(.36, v.most ?? .5) : v.most ?? .5) * high / Math.max(.05, b.tall));
    if (where === "ahead" || where === "view") { eye.addScaledVector(this.R, aspect < 1 ? 0 : (v.x ?? 0) * across).addScaledVector(this.U, (aspect < 1 ? Math.max(.12, v.y ?? 0) : v.y ?? .04) * high); wide = l.block.letters.length ? fits(l.block, aspect < 1 ? Math.min(.88, (v.size ?? .66) * 1.6) : v.size ?? .66) : across * .5; }
    const turn = (v.roll ?? 0) + (where === "ahead" ? (v.yaw ?? 0) * 0 : 0); if (turn) { const c = Math.cos(turn), s = Math.sin(turn), r = this.R.clone(); this.R.multiplyScalar(c).addScaledVector(this.U, s); this.U.multiplyScalar(c).addScaledVector(r, -s); }
    if (where === "ahead" && v.yaw) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), r = this.R.clone(); this.R.multiplyScalar(c).addScaledVector(this.F, s); this.F.multiplyScalar(c).addScaledVector(r, -s); }
    this.m.makeBasis(this.R, this.U, this.v.copy(this.F).negate()); this.q.setFromRotationMatrix(this.m);
    this.block(l, l.block, l.phrase.words, wide!, 0, 0, t, h, v, gentle);
    if (l.aside) { const side = l.n % 2 ? 1 : -1, only = !l.phrase.words.length, w = only ? wide! * (aspect < 1 ? 1 : .62) : Math.min(across * (aspect < 1 ? .6 : .3), wide! * .55), y = only ? 0 : -(l.block.tall * wide! / 2 + l.aside.tall * w * .8 + .03 * high); this.block(l, l.aside, l.phrase.aside, w, only ? 0 : side * wide! * .22, y, t, h, { ...v, c: v.c2 ?? v.c, deep: 0, in: "write", look: v.look === "neon" ? "neon" : v.look === "paint" ? "paint" : "light" }, gentle); }
  }
  /** A block of letters, `W` wide, its middle at `ox`, `oy` from where the line stands. */
  private block(l: Line, b: Block, words: Word[], W: number, ox: number, oy: number, t: number, h: Hear, v: Voice, gentle: boolean): void {
    if (!b.letters.length) return; const look = LOOKS.indexOf(v.look ?? "card"), col = this.colour(v.c ?? "#ffffff"), col2 = this.colour(v.c2 ?? v.c ?? "#ffffff"), end = l.phrase.end, gone = clamp((t - end) / .6), way = gentle ? "fade" : v.out ?? "fly", come = gentle ? "write" : v.in ?? "unfold", beat = v.layout === "beat", deep = v.deep ?? .22, LN = deep > 0 && (look === 0 || look === 3 || look === 5) ? LAYERS : 0;
    // every word that lands knocks the ones already standing
    let knock = 0; if (!gentle) for (const w of words) if (t >= w.t && t < w.t + .5) knock += Math.exp(-(t - w.t) * 11) * (.02 + .06 * w.loud); let zNow = 0; if (b.letters.some((g) => g.z !== undefined)) { const first = (n: number) => b.letters.find((g) => g.word === n)?.z ?? 0; let k = 0; while (k + 1 < words.length && words[k + 1].t <= t) k++; const z0 = first(k), z1 = k + 1 < words.length ? first(k + 1) : z0 + .22, span = (words[k + 1]?.t ?? end + .4) - words[k].t; zNow = mix(z0, z1, step(.25, 1, (t - words[k].t) / Math.max(.05, span))); }
    const E = this.e, order: number[] = []; for (let k = LN; k >= 0; k--) order.push(k);
    for (const layer of order) for (const g of b.letters) {
      const glyph = this.letters.glyph(g.cut, g.c); if (!glyph) continue; const i = g.word * 31 + g.k, held = g.for > .62, lag = g.k / Math.max(1, g.n) * (come === "slam" ? 0 : Math.min(.14, g.for * .3)), a = (t - g.t + EARLY[come] - lag) / (come === "slam" ? .16 : come === "drop" ? .38 : .26); if (a <= 0) continue; if (beat) { const next = words[g.word + 1]?.t ?? Infinity; if (t >= next) continue; }
      const s = g.s * W, half = glyph.wide / 2; let x = g.x * W, y = g.y * W, z = g.z === undefined ? 0 : (zNow - g.z) * W, size = .94 + .12 * g.loud, tall = 1, rx = 0, ry = 0, rz = g.a ?? 0, alpha = clamp(a * 3), lit = 1;
      if (come === "slam") { const k = out3(a); size *= mix(2.5, 1, k) + .10 * Math.exp(-Math.max(0, a - 1) * 2.2) * Math.sin(Math.max(0, a - 1) * 9); x *= mix(1.5, 1, k); z += mix(1.1, 0, k) * W * .5; lit += 1.6 * Math.exp(-(t - g.t) * 7); }
      else if (come === "unfold") { rx = -(1 - back(a)) * 1.55; tall = 1; lit = mix(.35, 1, clamp(a)) + .7 * Math.exp(-(t - g.t) * 6); }
      else if (come === "rise") { y -= (1 - back(a)) * s * .9; tall = mix(.2, 1, back(a)); }
      else if (come === "drop") { const k = clamp(a), f = k < .55 ? (k / .55) ** 2 : 1 - .16 * Math.sin((k - .55) / .45 * Math.PI) ; y += (1 - f) * W * .7; tall = k > .55 ? 1 - .28 * Math.sin((k - .55) / .45 * Math.PI) : 1.15; rz += (1 - f) * (rnd(i, 3) - .5) * 1.2; }
      else if (come === "swarm") { const k = out3(a * .55), r = (1 - k) * W * .6; x += Math.cos(rnd(i, 1) * 6.28 + k * 4) * r; y += Math.sin(rnd(i, 1) * 6.28 + k * 4) * r; z += (rnd(i, 2) - .3) * r * 1.6; rz += (1 - k) * (rnd(i, 3) - .5) * 9; ry = (1 - k) * (rnd(i, 4) - .5) * 9; }
      else { size *= mix(.6, 1, back(a)); }
      // a word that is held for a long time breathes and drifts apart
      if (held && !gentle) { const on = clamp((t - g.t) / 1.6) * clamp(1.6 - (t - g.t - g.for) * 1.4), wave = Math.sin(t * 4.2 - g.k * .75); y += wave * s * .10 * on; x *= 1 + .14 * on * on; tall *= 1 + .22 * on * h.voice * (.6 + .4 * wave); rz += .05 * wave * on; }
      size *= 1 + h.kick * .035; if (look === 1) lit *= .8 + .35 * h.kick + (rnd(i, 9) > .93 ? .3 * Math.sin(t * 5 + i) : 0) + (a < 2 ? .5 * Math.sin(a * 9) * Math.exp(-a) : 0); else lit *= 1 + .22 * h.kick;
      if (gone > 0) { const k = clamp(gone * 1.25 - rnd(i, 5) * .25), e2 = k * k; alpha *= 1 - k ** 3; if (way === "fly") { z += e2 * W * .55; x *= 1 + e2 * .5; } else if (way === "fall") { y -= e2 * W * .8 * (.6 + rnd(i, 6)); rz += k * (rnd(i, 7) - .5) * 3; rx += k * (rnd(i, 8) - .5) * 3; } else if (way === "burst") { const an = rnd(i, 1) * 6.28; x += Math.cos(an) * k * W * .45; y += (Math.sin(an) * .7 + .2) * k * W * .45; z += (rnd(i, 2) - .2) * k * W * .6; rz += k * (rnd(i, 3) - .5) * 7; ry += k * (rnd(i, 4) - .5) * 7; } else if (way === "melt") { tall *= 1 + 2.4 * e2; y -= e2 * s * 2; } else if (way === "fold") { rx += k * 1.5; } }
      if (alpha < .004) continue; const thick = layer / Math.max(1, LN); z += knock * W * (g.t + .02 < t ? -1 : 0) * .5; z -= thick * deep * s * size;
      this.q2.setFromEuler(E.set(rx, ry, rz)).premultiply(this.q); for (let ec = layer ? 0 : v.echo ?? 0; ec >= 0; ec--) { if (this.n >= MOST) return; const zz = z - ec * (.20 + .5 * this.pull) * W * (1 + ec * .15), al = ec ? alpha * .42 ** ec * (1 - gone) : alpha, n = this.n++ * 4, [P, Q, UV, B, FX, CO] = this.a, c = g.word % 2 && v.c2 && words.length > 2 ? col2 : col;
      const X = x + ox, Y = y + oy, wx = this.o.x + this.R.x * X + this.U.x * Y - this.F.x * zz, wy = this.o.y + this.R.y * X + this.U.y * Y - this.F.y * zz, wz = this.o.z + this.R.z * X + this.U.z * Y - this.F.z * zz;
      P.array[n] = wx; P.array[n + 1] = wy; P.array[n + 2] = wz; P.array[n + 3] = s * size; Q.array[n] = this.q2.x; Q.array[n + 1] = this.q2.y; Q.array[n + 2] = this.q2.z; Q.array[n + 3] = this.q2.w; put(UV, n, glyph.uv); put(B, n, [glyph.box[0] - half, glyph.box[1], glyph.box[2] - half, glyph.box[3]]); FX.array[n] = tall; FX.array[n + 1] = al; FX.array[n + 2] = lit; FX.array[n + 3] = thick; CO.array[n] = c.r; CO.array[n + 1] = c.g; CO.array[n + 2] = c.b; CO.array[n + 3] = look; }
    }
  }
  private said: ReturnType<typeof spelt> | null = null;
  /** Hand what has been said so far to a world that has things made of letters. */
  spell(t: number, kit: Kit): void { const u = kit.u, box = u.uGlyph.value as THREE.Vector4[], s = (this.said ??= spelt(this.phrases)).at(t, SPELT); if (s.length < SPELT) for (const b of box) b.set(0, 0, 0, 0); for (const { c, k } of s) { const g = this.letters.glyph(0, c); if (g) box[k].set(...g.uv); else box[k].set(0, 0, 0, 0); } u.uGlyphs.value = s.length ? SPELT : 0; u.uType.value = this.letters.texture; }
  dispose(): void { this.geo.dispose(); this.mat.dispose(); this.ghost.dispose(); this.letters.dispose(); this.group.removeFromParent(); }
}
function put(a: THREE.InstancedBufferAttribute, n: number, v: Glyph["uv"]): void { a.array[n] = v[0]; a.array[n + 1] = v[1]; a.array[n + 2] = v[2]; a.array[n + 3] = v[3]; }

/** For a world that says nothing about its words: the five colours it has, and six ways of coming and going. */
export const voicesOf = (palette: readonly string[]): Voices => [{ t: 0, look: "light", layout: "poster", in: "rise", out: "fly", c: palette[4], c2: palette[3], or: [{ look: "card", in: "unfold", out: "fall", c: palette[3], c2: palette[4] }, { look: "neon", in: "write", out: "fade", c: palette[3], layout: "line", size: .8, y: -.12 }, { look: "gold", in: "slam", out: "burst", c: palette[3], c2: palette[4] }, { look: "light", in: "swarm", out: "melt", c: palette[4], x: aside(-1), size: .5 }, { look: "card", in: "drop", out: "fly", c: palette[4], c2: palette[3], x: aside(1), size: .5 }] }];
const aside = (s: number) => s * .14;
