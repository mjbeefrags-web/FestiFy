/**
 * The picture. One world is drawn into a buffer; during a fall two are, and the hole between them is cut in the next
 * one's own shape. Then one glow, one grade, and out. One renderer, however many worlds there are.
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { FlashGuard } from "../../festival/flashguard";
import { SHAPES, type Shape } from "../types";
import { NOISE } from "./glsl";
import { type Look, TALL } from "./kit";

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const HOLE = /* glsl */ `
  uniform sampler2D tA, tB; uniform float uOpen, uAspect, uT, uSoft, uCalm; uniform int uShape; uniform vec3 uRim, uRim2; varying vec2 vUv;
  ${NOISE}
  // how late this bit of the picture is taken: 0 first, 1 last
  float late(vec2 uv, out float edge) {
    vec2 p = (uv - .5) * vec2(uAspect, 1.) * 2.; float L = length(vec2(uAspect, 1.)), r = length(p) / L, a = atan(p.y, p.x); edge = .012;
    if (uShape == 0) { vec2 o = p / max(length(p), 1e-4); float w = .10 * (noise(o * 1.7 + 9.) - .5) + .05 * noise(o * 5.2 + 40.); return max(abs(p.x) * .62, abs(p.y)) / max(uAspect * .62, 1.) * .8 + r * .2 + w * smoothstep(0., .3, r); }
    if (uShape == 1) { float y = p.y + .25, d = y > .2 ? length(vec2(p.x * 1.7, (y - .2) * .9)) : max(abs(p.x) * 1.7, -y * .55); edge = .006; return d / (uAspect * 1.7); }
    if (uShape == 2) { edge = .03; return r + .13 * (noise(vec2(a * 46., r * 3. - uT * .3)) - .5) + .10 * (noise(vec2(a * 9. + r * 4., 1.)) - .5); }
    if (uShape == 3) { return .04 + uv.y * .9 + .03 * sin(p.x * 2.6 + uT * 1.7) + .015 * sin(p.x * 6.1 - uT * 2.3); }
    if (uShape == 4) { edge = .02; return r; }
    if (uShape == 5) { return abs(p.y) / (1. - .62 * p.x * p.x / (uAspect * uAspect)) * .38; }
    if (uShape == 6) { vec3 c = cells(p * 7. + vec2(0., -uT * .5)); return r * .58 + .28 * c.z + .15 * c.x; }
    if (uShape == 7) { edge = .004; return uv.x; }
    if (uShape == 8) { vec2 g = uv * vec2(floor(uAspect * 2.4 + .5), 3.), i = floor(g), f = fract(g); edge = .004; float bar = step(.94, max(abs(f.x - .5), abs(f.y - .5)) * 2.); return .34 * h2(i) + .28 * length((i + .5) / vec2(floor(uAspect * 2.4 + .5), 3.) - .5) + .34 * f.y + bar * .05; }
    if (uShape == 9) { vec2 i = floor(p * 4.5) + .5; vec2 f = abs(fract(p * 4.5) - .5) * 2.; edge = .004; return length(i / 4.5) / L * .66 + .2 * h2(i) + .13 * max(f.x, f.y); }
    if (uShape == 10) { edge = .02; return r + .028 * sin(r * 70. - uT * 5.) * smoothstep(0., .1, r); }
    if (uShape == 11) { float w = abs(fract(a * 8. / 6.2832 + uT * .015) * 2. - 1.); return r * .52 + .46 * w; }
    if (uShape == 12) { vec3 c = cells(vec2(a * 2.2, log(r + .12) * 3.2)); edge = .003; return r * .55 + .33 * c.z + .1 * smoothstep(.12, .0, c.y); }
    if (uShape == 13) { vec2 g = vec2(p.x + p.y, p.x - p.y) * 1.7, f = abs(fract(g) - .5) * 2.; edge = .008; return r * .42 + .56 * max(f.x, f.y); }
    if (uShape == 14) { float f = sin(p.x * 7. + sin(p.x * 3.) * 1.4 + uT * .6); return (1. - uv.y) * .84 + .05 + .045 * f; }
    if (uShape == 15) { return max(abs(p.y) * .94, abs(p.x) / uAspect * .22) + .03 * noise(vec2(p.x * 5., uT * .5)); }
    edge = .005; return max(abs(p.x), abs(p.y)) / uAspect;
  }
  // falling: what is round the hole rushes outwards and up
  vec3 rush(sampler2D t, vec2 at, vec2 way, float n) { vec3 c = vec3(0.); float all = 0.; for (float i = 0.; i < 6.; i++) { float k = (i + n) / 6.; c += texture2D(t, at - way * k).rgb; all += 1.; } return c / all; }
  void main() {
    if (uCalm > .5) { float k = smoothstep(0., 1., uOpen); gl_FragColor = vec4(mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, k), 1.); return; }
    vec2 c = vUv - .5; float e = uOpen, edge, w = e * 1.10 - .03, bell = sin(3.1416 * min(1., e)), f = late(vUv, edge), n = h2(gl_FragCoord.xy + fract(uT) * 61.);
    float in_ = smoothstep(w + edge, w - edge, f), rim = exp(-abs(f - w) * 34.) * smoothstep(0., .05, e) * smoothstep(1., .9, e), lens = exp(-abs(f - w) * 14.);
    vec2 a = .5 + c * (1. - .42 * e * e) - vec2(0., .2 * e * e), b = .5 + c * (1. - .34 * (1. - e) * (1. - e)) + vec2(0., .16 * (1. - e) * (1. - e)); vec2 d = normalize(c + 1e-5);
    a -= d * lens * .035 * bell; b += d * lens * .028 * bell;
    vec3 A = rush(tA, a, (c * .16 + vec2(0., .05)) * bell, n) * (1. - .55 * smoothstep(.16, 0., f - w) * (1. - in_)), B = rush(tB, b, (c * .10 + vec2(0., .04)) * bell * (1. - e * .6), n);
    gl_FragColor = vec4(mix(A, B, in_) + mix(uRim, uRim2, in_) * rim * (.5 + 1.1 * bell), 1.);
  }`;
const DOWN = "uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst; varying vec2 vUv; vec3 g(vec2 o) { vec3 c = min(texture2D(tIn, vUv + o * uPx).rgb, vec3(24.)); return uFirst > .5 ? c * smoothstep(.55, 1.6, max(c.r, max(c.g, c.b))) / (1. + max(c.r, max(c.g, c.b)) * .12) : c; } void main() { gl_FragColor = vec4((g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) * .17 + g(vec2(0)) * .32, 1.); }";
const UP = "uniform sampler2D tIn; uniform vec2 uPx; varying vec2 vUv; vec3 g(vec2 o) { return texture2D(tIn, vUv + o * uPx).rgb; } void main() { gl_FragColor = vec4((g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) * .0625 + (g(vec2(0, -1)) + g(vec2(0, 1)) + g(vec2(-1, 0)) + g(vec2(1, 0))) * .125 + g(vec2(0)) * .25, .72); }";
const LAST = /* glsl */ `
  uniform sampler2D tIn, tGlow; uniform vec3 uLift, uGain, uInk; uniform vec2 uPx; uniform float uSat, uGlow, uExpose, uT, uTwo, uDark, uSwim, uFold, uVein, uXray, uHit, uAge, uAspect; varying vec2 vUv;
  ${NOISE}
  vec3 film(vec3 c) { c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
  void main() {
    vec2 c = vUv - .5; float r2 = dot(c, c); vec2 at = vUv; if (uSwim > .001) at += uSwim * (.010 * vec2(sin(c.y * 7. + uT * .83), cos(c.x * 6. - uT * .71)) - c * (.030 * sin(uT * 1.05) * r2 * 4. + .012));
    vec2 q = c * vec2(uAspect, 1.); float rad = length(q);
    // a word goes out over the picture like a stone in water
    if (uHit > .004) { float w = rad - uAge * 2.2; at -= normalize(c + 1e-5) * uHit * .030 * exp(-w * w * 60.) * smoothstep(.0, .25, rad); }
    // the edges of what you see fold in on themselves; the middle stays where it is, so that you can still read
    if (uFold > .001) { float n = 6.2832 / 8., a = atan(q.y, q.x) + uT * .06, m = abs(mod(a, n) - n * .5) + .35 * sin(uT * .11), w = sat(uFold * 1.6 * smoothstep(.62 - .42 * uFold, .95 - .38 * uFold, rad)); vec2 f = vec2(cos(m), sin(m)) * (rad * (.82 + .1 * sin(uT * .23))) / vec2(uAspect, 1.); at = mix(at, abs(fract((f + .5) * .5) * 2. - 1.), w); }
    vec2 k = c * r2 * (.006 + .012 * uSwim);
    vec3 a = vec3(texture2D(tIn, at + k).r, texture2D(tIn, at).g, texture2D(tIn, at - k).b); if (uTwo > .001) { vec3 l = texture2D(tIn, at + vec2(uTwo * .022, uTwo * .006)).rgb, r = texture2D(tIn, at - vec2(uTwo * .022, -uTwo * .006)).rgb; a = mix(a, (l + r) * .5, sat(uTwo) * .62); }
    vec3 soft = texture2D(tGlow, at).rgb;
    // light draws its own map: thin lines where it is equally bright, and they crawl
    if (uVein > .001) { float b = log2(dot(soft, vec3(.3, .5, .2)) + .004) * 1.5 + .5 * noise(at * 5. + uT * .05) - uT * .16, f = abs(fract(b) - .5), w = fwidth(b) * 1.1 + .012; a += uInk * uVein * smoothstep(w, 0., f) * smoothstep(.0022, .03, dot(soft, vec3(.33))) * .85 / (1. + 6. * w); }
    // nothing left but edges
    if (uXray > .001) { vec3 dx = texture2D(tIn, at + vec2(uPx.x * 1.4, 0.)).rgb - texture2D(tIn, at - vec2(uPx.x * 1.4, 0.)).rgb, dy = texture2D(tIn, at + vec2(0., uPx.y * 1.4)).rgb - texture2D(tIn, at - vec2(0., uPx.y * 1.4)).rgb; float g = length(dx) + length(dy); a = mix(a, mix(uInk, vec3(.5), .10) * min(g * 1.7 / (.25 + g), 1.2) + a * .10, sat(uXray)); }
    vec3 x = (a + soft * uGlow) * uGain * uExpose * uDark; x *= 1. - r2 * .62; float l = dot(x, vec3(.2126, .7152, .0722)); x = max(mix(vec3(l), x, uSat), 0.) + uLift; x = film(x * 1.35);
    x = mix(x * 12.92, 1.055 * pow(max(x, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, x)); gl_FragColor = vec4(x + (h2(gl_FragCoord.xy + fract(uT * 7.) * 91.) - .5) * .022, 1.);
  }`;

/** What the night does to your eyes: a light that moves leaves itself behind. Standing still, it settles on the plain picture. */
const SMEAR = `uniform sampler2D tIn, tPast; uniform vec3 uInk; uniform float uKeep, uMelt, uTunnel, uStep, uT, uAspect; varying vec2 vUv; ${NOISE} void main() { vec2 c = vUv - .5; c *= 1. - (.0035 + .020 * uTunnel) * uStep; if (uTunnel > .001) { c.x *= uAspect; c = rot(.016 * uTunnel * uStep * sin(uT * .21)) * c; c.x /= uAspect; } c += .5;
  // what has just been seen runs down the glass
  if (uMelt > .001) { float n = noise(vec2(vUv.x * 26., vUv.y * 2. + uT * .07)), m = noise(vUv * 5. + vec2(0., uT * .1)); c += uMelt * uStep * vec2((m - .5) * .0032, .0008 + .0085 * n * n * n); }
  vec3 a = texture2D(tIn, vUv).rgb, b = min(texture2D(tPast, c).rgb, vec3(12.)) * uKeep; float l = max(b.r, max(b.g, b.b)); /* what was bright goes dim at once and then stays: a ghost in the ink of the place, so that new words can be read on top of old ones */ b *= pow(mix(1., .62, smoothstep(.16, .9, l)), uStep); b = mix(b, uInk * l, 1. - pow(.955, uStep)); l = max(b.r, max(b.g, b.b)); gl_FragColor = vec4(a + max(b - a, 0.) * smoothstep(mix(.05, .01, uMelt), .3, l), 1.); }`;

/** How far gone you are: seeing double, light that trails, and space that breathes. 0 to 1 each. */
export const HAZE = ["two", "trail", "swim", "melt", "tunnel", "fold", "vein", "xray"] as const;
/** The rest of it: `melt` lights run down the picture, `tunnel` they fall away into the middle of it, `fold` its edges mirror themselves, `vein` light draws lines round itself, `xray` only edges are left. */
export type Haze = Record<(typeof HAZE)[number], number> & { /** A word landing, how long ago, and how silent it is. */ hit: number; age: number; hush: number };
export const calm = (): Haze => ({ two: 0, trail: 0, swim: 0, melt: 0, tunnel: 0, fold: 0, vein: 0, xray: 0, hit: 0, age: 9, hush: 0 });
export interface Shot { scene: THREE.Scene; cam: THREE.PerspectiveCamera; look: Look; /** Drawn over it, in the same buffer: what has drifted in from next door. */ over?: THREE.Scene | null }
export interface Through { to: Shot; open: number; shape: Shape; rim: string; rim2: string }
const pass = (fragmentShader: string, uniforms: Record<string, unknown>, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false, ...more });

/** The next frame, or soon after if there are none (a hidden page). */
export const soon = (): Promise<void> => new Promise((r) => { const done = () => { clearTimeout(t); cancelAnimationFrame(f); r(); }, t = setTimeout(done, 60), f = requestAnimationFrame(done); });
export class Stage {
  readonly renderer: THREE.WebGLRenderer; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget | null = null; private c: THREE.WebGLRenderTarget; private out: THREE.WebGLRenderTarget; private chain: THREE.WebGLRenderTarget[] = [];
  private hole = pass(HOLE, { tA: null, tB: null, uOpen: 0, uAspect: 1, uT: 0, uSoft: .01, uCalm: 0, uShape: 0, uRim: new THREE.Color(), uRim2: new THREE.Color() });
  private down = pass(DOWN, { tIn: null, uPx: new THREE.Vector2(), uFirst: 0 }); private up = pass(UP, { tIn: null, uPx: new THREE.Vector2() }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor });
  private last = pass(LAST, { tIn: null, tGlow: null, uLift: new THREE.Color(0, 0, 0), uGain: new THREE.Color(1, 1, 1), uSat: 1, uGlow: .5, uExpose: 1, uT: 0, uTwo: 0, uDark: 1, uSwim: 0, uFold: 0, uVein: 0, uXray: 0, uHit: 0, uAge: 9, uAspect: 1, uInk: new THREE.Color(), uPx: new THREE.Vector2() }); private smear = pass(SMEAR, { tIn: null, tPast: null, uKeep: 0, uMelt: 0, uTunnel: 0, uStep: 1, uT: 0, uAspect: 1, uInk: new THREE.Color(1, .3, .2) }); private past: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad(this.last); private guard = new FlashGuard(true);
  private w = 2; private h = 2; private samples: number; photosafe = true; calm = false;

  constructor(canvas: HTMLCanvasElement, phone: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" }); this.renderer.autoClear = false; this.renderer.info.autoReset = false; this.samples = phone ? 2 : 4;
    this.a = this.buffer(true); this.c = this.buffer(false); this.out = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); this.guard.renderToScreen = true;
  }
  private buffer(deep: boolean): THREE.WebGLRenderTarget { return new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: deep, samples: deep ? this.samples : 0 }); }
  size(w: number, h: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.w = Math.max(2, Math.round(w * ratio)); this.h = Math.max(2, Math.round(h * ratio)); TALL.value = this.h; this.a.setSize(this.w, this.h); this.b?.setSize(this.w, this.h); this.c.setSize(this.w, this.h); this.out.setSize(this.w, this.h); for (const p of this.past) p.dispose(); this.past = [];
    for (const t of this.chain) t.dispose(); this.chain = []; for (let i = 0, x = this.w >> 1, y = this.h >> 1; i < 6 && Math.min(x, y) > 6; i++, x >>= 1, y >>= 1) this.chain.push(new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, depthBuffer: false }));
  }
  get aspect(): number { return this.w / this.h; }
  /** Get a world's shaders ready while something else is on the screen. */
  async ready(scene: THREE.Scene, cam: THREE.Camera): Promise<void> {
    const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(this.a); const done = this.renderer.compileAsync(scene, cam); this.renderer.setRenderTarget(was); await done;
  }
  /** Its buffers, up to the graphics card: a few pixels of it, off to one side, and one thing a frame, so that nobody feels it. */
  async warm(scene: THREE.Scene, cam: THREE.Camera, stop: () => boolean): Promise<void> {
    const all: THREE.Object3D[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) all.push(o); }); const seen = all.map((o) => o.visible), culled = all.map((o) => o.frustumCulled), t = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: this.samples });
    for (const o of all) o.visible = false;
    for (const [i, o] of all.entries()) { await soon(); if (stop()) break; o.visible = true; o.frustumCulled = false; const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(t); this.renderer.render(scene, cam); this.renderer.setRenderTarget(was); o.visible = false; o.frustumCulled = culled[i]; }
    all.forEach((o, i) => { o.visible = seen[i]; }); t.dispose();
  }

  private take(s: Shot, into: THREE.WebGLRenderTarget): void { const r = this.renderer; r.setRenderTarget(into); r.clear(true, true, false); r.render(s.scene, s.cam); if (s.over) r.render(s.over, s.cam); }
  private run(m: THREE.ShaderMaterial, into: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.renderer.setRenderTarget(into); this.quad.render(this.renderer); }

  draw(from: Shot, through: Through | null, t: number, dt: number, haze: Haze = calm(), dark = 1): void {
    const r = this.renderer, L = this.last.uniforms; r.info.reset(); this.take(from, this.a); let pic = this.a; const look = from.look, k = through ? Math.min(1, Math.max(0, through.open)) : 0, to = through?.to.look ?? look;
    if (through && through.open > .001) {
      this.b ??= this.buffer(true); this.take(through.to, this.b); const u = this.hole.uniforms; u.tA.value = this.a.texture; u.tB.value = this.b.texture; u.uOpen.value = k; u.uAspect.value = this.aspect; u.uT.value = t; u.uCalm.value = this.calm ? 1 : 0; u.uShape.value = SHAPES.indexOf(through.shape); (u.uRim.value as THREE.Color).set(through.rim); (u.uRim2.value as THREE.Color).set(through.rim2);
      this.run(this.hole, this.c); pic = this.c;
    } else if (this.b && !through) { this.b.dispose(); this.b = null; }
    const keep = Math.min(1, haze.trail + .5 * haze.melt + .55 * haze.tunnel + .9 * haze.hush * Math.min(1, haze.trail * 3)); if (keep > .01) {
      const fresh = !this.past.length; if (fresh) this.past = [this.buffer(false), this.buffer(false)]; const [was, now] = this.past, u = this.smear.uniforms; u.tIn.value = pic.texture; u.tPast.value = was.texture; u.uKeep.value = fresh ? 0 : Math.pow(.62 + .345 * keep, dt * 60); u.uMelt.value = Math.min(1.5, haze.melt); u.uTunnel.value = Math.min(1.5, haze.tunnel); u.uStep.value = Math.min(3, dt * 60); u.uT.value = t % 500; u.uAspect.value = this.aspect; (u.uInk.value as THREE.Color).copy(this.last.uniforms.uInk.value as THREE.Color); this.run(this.smear, now); this.past = [now, was]; pic = now;
    } else if (this.past.length) { for (const p of this.past) p.dispose(); this.past = []; }
    for (let i = 0; i < this.chain.length; i++) { const src = i ? this.chain[i - 1] : pic; this.down.uniforms.tIn.value = src.texture; (this.down.uniforms.uPx.value as THREE.Vector2).set(1 / src.width, 1 / src.height); this.down.uniforms.uFirst.value = i ? 0 : 1; this.run(this.down, this.chain[i]); }
    for (let i = this.chain.length - 1; i > 0; i--) { this.up.uniforms.tIn.value = this.chain[i].texture; (this.up.uniforms.uPx.value as THREE.Vector2).set(1 / this.chain[i].width, 1 / this.chain[i].height); this.run(this.up, this.chain[i - 1]); }
    const c1 = new THREE.Color(), c2 = new THREE.Color(), n = (a: number | undefined, b: number | undefined, d: number) => (a ?? d) + ((b ?? d) - (a ?? d)) * k;
    (L.uLift.value as THREE.Color).copy(c1.set(look.lift ?? "#000")).lerp(c2.set(to.lift ?? "#000"), k).multiplyScalar(.12); (L.uGain.value as THREE.Color).copy(c1.set(look.gain ?? "#fff")).lerp(c2.set(to.gain ?? "#fff"), k);
    L.uSat.value = n(look.sat, to.sat, 1.06); L.uGlow.value = n(look.bloom, to.bloom, .55); L.uExpose.value = n(look.exposure, to.exposure, 1); L.uT.value = t % 100; L.uTwo.value = haze.two; L.uSwim.value = haze.swim; L.uDark.value = dark; L.uFold.value = Math.min(1, haze.fold); L.uVein.value = haze.vein; L.uXray.value = Math.min(1, haze.xray); L.uHit.value = haze.hit; L.uAge.value = haze.age; L.uAspect.value = this.aspect; (L.uInk.value as THREE.Color).copy(c1.set(look.ink ?? "#ff2a10")).lerp(c2.set(to.ink ?? "#ff2a10"), k); (L.uPx.value as THREE.Vector2).set(1 / this.w, 1 / this.h); L.tIn.value = pic.texture; L.tGlow.value = this.chain[0]?.texture ?? pic.texture;
    if (this.photosafe) { this.run(this.last, this.out); this.guard.tick(dt); this.guard.render(r, this.out, this.out); } else this.run(this.last, null);
  }
  dispose(): void { this.a.dispose(); this.b?.dispose(); this.c.dispose(); this.out.dispose(); for (const t of this.past) t.dispose(); for (const t of this.chain) t.dispose(); for (const m of [this.hole, this.down, this.up, this.last, this.smear]) m.dispose(); this.quad.dispose(); this.guard.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
