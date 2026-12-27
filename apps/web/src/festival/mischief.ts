/**
 * The things in the chaos bag that aren't people, all of them made in Blender (art/festival/props.py): a rubber duck, a
 * saucer with somebody at the wheel, a moon that sings, stars for sore heads, bottles, a wet floor sign, a whale, and a
 * sky full of lanterns. They cost nothing until they are out.
 */
import * as THREE from "three";
import { loadProps, type Prop } from "./assets";
import type { Palette } from "./fixtures";
import { duckAt, GAG, saucer } from "./gags";
import { lanternAt, whaleAt } from "./scraps";

const PAINTS = 21, LANTERNS = 170, STARS = 5 * 9, THROWN = 7;
const VERT = /* glsl */ `
  attribute vec4 aPaint; uniform float uFit, uT, uSwim, uKick; uniform vec4 uPaint[${PAINTS}]; varying vec3 vN; varying vec3 vW; varying vec4 vCol; varying float vAo; varying float vMat; varying float vSeed;
  void main() {
    vec3 p = position * uFit, n = normal; vMat = aPaint.x; vAo = aPaint.y / 255.0; vCol = uPaint[int(aPaint.x + 0.5)];
    float tail = max(0.0, 2.6 - p.z) / 8.6; p.y += uSwim * (sin(uT * 2.1 + p.z * 0.42) * 1.55 * tail * tail + abs(p.x) * 0.16 * sin(uT * 2.1 - 1.2) * step(1.2, abs(p.x))); // up and down, like a whale; side to side is fish
    vec4 w = vec4(p, 1.0); vSeed = 0.0;
    #ifdef USE_INSTANCING
      w = instanceMatrix * w; n = mat3(instanceMatrix) * n; vSeed = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71);
    #endif
    w = modelMatrix * w; vN = normalize(mat3(modelMatrix) * n); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  }`;
/** Shiny plastic: lit from the stage, bright on purpose, and it takes the colour of the show at the edges. The fourth number of a paint is how much it shines by itself. */
const FRAG = /* glsl */ `
  uniform vec3 uA, uB; uniform float uKick, uT, uMatte, uGlow, uDim; varying vec3 vN; varying vec3 vW; varying vec4 vCol; varying float vAo; varying float vMat; varying float vSeed;
  void main() {
    if (vMat > 4.5 && vMat < 5.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 0.5) discard; // the glass of the saucer: you can see who is driving
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW), key = normalize(vec3(0.3, 0.8, 0.45)); if (dot(n, v) < 0.0) n = -n;
    float d = (0.26 + 0.74 * max(0.0, dot(n, key))) * (0.35 + 0.65 * vAo), back = pow(abs(1.0 - max(0.0, dot(n, v))), 2.6), s = pow(max(0.0, dot(n, normalize(key + v))), 48.0) * (1.0 - uMatte);
    float shine = vCol.a * (vCol.a > 0.8 ? 0.72 + 0.28 * sin(uT * 5.0 + vSeed * 40.0) + uKick * 0.35 : 1.0);
    gl_FragColor = vec4(uDim * (vCol.rgb * d * (0.62 + 0.25 * uKick) + mix(uA, uB, 0.5 + 0.5 * n.x) * back * (0.7 - 0.5 * uMatte) + vec3(0.9) * s * 0.55 + vCol.rgb * (shine + uGlow)), 1.0);
  }`;
const HALO = "uniform float uUp, uKick; uniform vec3 uA; varying vec2 vUv; void main() { float r = length(vUv * 2.0 - 1.0) * 1.9, h = exp(-max(0.0, r - 0.97) * 7.0) * smoothstep(1.9, 1.5, r); gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.6), uA, 0.45) * h * (0.13 + 0.16 * uKick) * uUp, 1.0); }";
const BEAM = "uniform float uOn, uT; varying vec3 vP; void main() { float y = clamp(vP.y + 0.5, 0.0, 1.0), rings = 0.6 + 0.4 * sin(y * 40.0 + uT * 14.0); gl_FragColor = vec4(vec3(0.45, 1.0, 0.62) * uOn * (0.10 + 0.22 * y) * rings, 1.0); }";

/** A head that has been hit, and how fresh that is, 1 to 0. */
export interface Dazed { x: number; y: number; z: number; k: number }
interface Out { duck: number; ufo: number; moon: number; whale: number; lanterns: number; kick: number; vocal: number; big: boolean; eye: THREE.Vector3; dazed: readonly Dazed[]; /** Where somebody is about to slip, or has. */ wet: { x: number; y: number; z: number } | null }

export class Mischief {
  readonly group = new THREE.Group();
  /** Get something ready before anybody sees it. Set by the festival. */ ready: (o: THREE.Object3D) => Promise<void> = () => Promise.resolve();
  /** They have arrived from the server. */ onProps: ((shape: (name: Prop) => THREE.BufferGeometry, paint: (own?: Record<string, number>) => THREE.ShaderMaterial) => void) | null = null;
  private u: Record<string, THREE.IUniform>; private mats: THREE.ShaderMaterial[] = []; private geos: THREE.BufferGeometry[] = []; private gone = false;
  private duck = new THREE.Group(); private little = new THREE.Group(); private ship = new THREE.Group(); private moon = new THREE.Group(); private lids: THREE.Mesh | null = null; private mouth: THREE.Mesh | null = null; private whale = new THREE.Group(); private sign = new THREE.Group();
  private lamps: THREE.MeshBasicMaterial[] = []; private beam: THREE.Mesh; private beamU = { value: 0 }; private halo: THREE.Mesh; private haloU = { value: 0 }; private up = 0; private sings = 0;
  private lanterns: THREE.InstancedMesh | null = null; private stars: THREE.InstancedMesh | null = null; private bottles: THREE.InstancedMesh | null = null; private thrown: { x: number; y: number; z: number; vx: number; vy: number; vz: number; on: boolean }[] = Array.from({ length: THROWN }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: false })); private next = 0;
  /** Seconds until the little one is back on somebody's hands. */ private away = 6; private o = new THREE.Object3D();
  /** A bottle that was thrown has come down. */ onSmash: ((x: number, y: number, z: number) => void) | null = null;

  constructor(private pal: Palette) {
    this.u = { uT: { value: 0 }, uKick: { value: 0 }, uA: { value: pal.a }, uB: { value: pal.b }, uPaint: { value: Array.from({ length: PAINTS }, () => new THREE.Vector4()) } };
    const plain = "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", ball = new THREE.SphereGeometry(0.2, 12, 8); this.geos.push(ball);
    for (let i = 0; i < 10; i++) { const m = new THREE.MeshBasicMaterial(), o = new THREE.Mesh(ball, m), a = (i / 10) * Math.PI * 2; o.position.set(Math.cos(a) * 3.75, 0.0, Math.sin(a) * 3.75); this.lamps.push(m); this.ship.add(o); }
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.6, 1, 32, 1, true), new THREE.ShaderMaterial({ vertexShader: plain, fragmentShader: BEAM, uniforms: { uOn: this.beamU, uT: this.u.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: HALO, uniforms: { uUp: this.haloU, uKick: this.u.uKick, uA: this.u.uA }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.halo.position.z = -0.6; this.moon.add(this.halo);
    for (const g of [this.duck, this.little, this.ship, this.beam, this.moon, this.whale, this.sign]) { g.visible = false; this.group.add(g); } this.little.scale.setScalar(0.2); this.whale.scale.setScalar(2.3); this.sign.scale.setScalar(1.35);
    void loadProps().then((p) => { if (!this.gone) this.arrive(p); }).catch((e: unknown) => console.warn("The props didn't load.", e));
  }
  private arrive(p: Awaited<ReturnType<typeof loadProps>>): void {
    (this.u.uPaint.value as THREE.Vector4[]).forEach((v, i) => v.fromArray(p.paint, i * 4));
    const shape = (name: Prop) => { const s = p.things[name], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s.position, 4, true)); g.setAttribute("normal", new THREE.BufferAttribute(s.normal, 4, true)); g.setAttribute("aPaint", new THREE.BufferAttribute(s.paint, 4)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); g.userData.fit = s.scale; this.geos.push(g); return g; };
    const paint = (own: Record<string, number> = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...this.u, uFit: { value: own.uFit ?? 1 }, uSwim: { value: own.uSwim ?? 0 }, uMatte: { value: own.uMatte ?? 0 }, uGlow: { value: own.uGlow ?? 0 }, uDim: { value: own.uDim ?? 1 } } }); this.mats.push(m); return m; };
    const put = (g: THREE.Object3D, name: Prop, own: Record<string, number> = {}) => { const s = shape(name), m = new THREE.Mesh(s, paint({ ...own, uFit: s.userData.fit as number })); m.frustumCulled = false; g.add(m); return m; };
    const many = (name: Prop, n: number, own: Record<string, number> = {}) => { const s = shape(name), m = new THREE.InstancedMesh(s, paint({ ...own, uFit: s.userData.fit as number }), n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; this.group.add(m); return m; };
    put(this.duck, "duck"); put(this.little, "duck"); put(this.ship, "ship"); put(this.moon, "moon", { uMatte: 1, uGlow: 0.1, uDim: 0.42 }); this.lids = put(this.moon, "moon.lids", { uMatte: 1, uGlow: 0.1, uDim: 0.42 }); this.mouth = put(this.moon, "moon.mouth", { uMatte: 1, uGlow: 0.1, uDim: 0.6 }); put(this.whale, "whale", { uSwim: 1, uGlow: 0.35 }); put(this.sign, "sign", { uGlow: 0.25 });
    this.lanterns = many("lantern", LANTERNS, { uMatte: 1 }); this.stars = many("star", STARS); this.bottles = many("bottle", THROWN, { uGlow: 0.25 }); this.onProps?.(shape, paint); void this.ready(this.group);
  }

  /** Where the little duck is, if it is out. */
  get found(): THREE.Vector3 | null { return this.little.visible ? this.little.position : null; }
  /** Somebody got to it: it is gone for a while. */
  take(): void { this.away = 75; this.little.visible = false; }
  /** A bottle, from one place to another, over everybody. */
  toss(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): void { const T = 0.55 + Math.hypot(to.x - from.x, to.z - from.z) * 0.075, b = this.thrown[this.next = (this.next + 1) % THROWN]; Object.assign(b, from, { vx: (to.x - from.x) / T, vz: (to.z - from.z) / T, vy: (to.y - from.y) / T + 4.9 * T, on: true }); }

  /** `duck`, `ufo`, `moon` and so on: seconds since each came out, or -1. */
  update(dt: number, t: number, o: Out): void {
    this.u.uT.value = t; this.u.uKick.value = o.kick; const at = this.o;
    const D = o.duck >= 0 ? duckAt(o.duck) : null; this.duck.visible = !!D && D.size > 0.01; if (D && this.duck.visible) { const s = 4.4 * D.size, q = 1 + o.kick * 0.07; this.duck.position.set(D.x, D.y, D.z); this.duck.rotation.set(Math.sin(o.duck * 1.7) * 0.05, D.face, Math.sin(o.duck * 2.3) * 0.09); this.duck.scale.set(s * q, s / q, s * q); }
    this.away -= dt; const near = o.big && this.away <= 0 && !D; this.little.visible = near; if (near) { this.little.position.set(11 + Math.cos(t * 0.13) * 6, 2.3 + Math.abs(Math.sin(t * 3.4)) * 0.3, 26 + Math.sin(t * 0.1) * 6.5); this.little.rotation.y = t * 0.6; }
    const U = o.ufo >= 0 ? saucer(o.ufo) : null; this.ship.visible = !!U; this.beamU.value = U?.beam ?? 0; this.beam.visible = !!U && U.beam > 0.01;
    if (U) { this.ship.position.set(U.x, U.y, U.z); this.ship.rotation.set(0.10 + Math.sin(o.ufo * 2.1) * 0.12, Math.sin(o.ufo * 0.8) * 0.9, Math.sin(o.ufo * 1.7) * 0.14); this.beam.position.set(U.x, U.y / 2, U.z); this.beam.scale.set(1, U.y, 1); this.lamps.forEach((m, i) => { const on = (i + Math.floor(t * 9)) % 3 === 0; m.color.copy([this.pal.a, this.pal.b, this.pal.c][i % 3]).multiplyScalar(on ? 1.8 : 0.2); }); }
    const M = o.moon >= 0 ? Math.min(1, o.moon / 1.6, (GAG.moon.seconds - o.moon) / 1.6) : 0; this.up += (Math.max(0, M) - this.up) * (1 - Math.exp(-dt / 0.35)); this.moon.visible = this.up > 0.01;
    if (this.moon.visible) {
      this.haloU.value = Math.min(1, this.up * 1.3); this.sings += (o.vocal - this.sings) * (1 - Math.exp(-dt / 0.06)); const open = 0.35 + 1.15 * this.sings, blink = Math.max(0, 1 - Math.abs((t * 0.23) % 1 - 0.5) / 0.03); this.moon.scale.setScalar(31 * (1 + o.kick * 0.012)); this.moon.position.set(-75, -42 + 114 * this.up, -50); this.moon.lookAt(o.eye); this.moon.rotateZ(Math.sin(t * 0.9) * 0.07);
      if (this.mouth) { this.mouth.scale.y = open; this.mouth.position.y = -0.42 * (1 - open); } if (this.lids) this.lids.position.y = 0.05 * o.kick - 0.17 * blink;
    }
    const W = o.whale >= 0 ? whaleAt(o.whale) : null; this.whale.visible = !!W; if (W) { this.whale.position.set(W.x, W.y, W.z); this.whale.rotation.set(W.pitch, W.face, W.roll, "YXZ"); }
    if (this.lanterns) { const on = o.lanterns >= 0; this.lanterns.visible = on; if (on) { let n = 0; for (let i = 0; i < LANTERNS; i++) { const q = lanternAt(o.lanterns, i); if (!q) continue; at.position.set(q.x, q.y, q.z); at.rotation.set(Math.sin(t * 0.9 + i) * 0.13, i, Math.cos(t * 0.8 + i * 2) * 0.13); at.scale.setScalar(q.size); at.updateMatrix(); this.lanterns.setMatrixAt(n++, at.matrix); } this.lanterns.count = n; this.lanterns.instanceMatrix.needsUpdate = true; } }
    if (this.stars) { let n = 0; for (const h of o.dazed.slice(0, STARS / 5)) for (let i = 0; i < 5; i++) { const a = t * 5.2 + (i / 5) * Math.PI * 2, r = 0.44; at.position.set(h.x + Math.cos(a) * r, h.y + 0.05 * Math.sin(a * 2 + t * 3), h.z + Math.sin(a) * r); at.rotation.set(0, -a * 1.5, 0.3); at.scale.setScalar(0.115 * Math.min(1, h.k * 5, (1 - h.k) * 12 + 0.2)); at.updateMatrix(); this.stars.setMatrixAt(n++, at.matrix); } this.stars.count = n; this.stars.visible = n > 0; if (n) this.stars.instanceMatrix.needsUpdate = true; }
    if (this.bottles) { let n = 0; for (const b of this.thrown) { if (!b.on) continue; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 1.75 && b.vy < 0) { b.on = false; this.onSmash?.(b.x, b.y, b.z); continue; } at.position.set(b.x, b.y, b.z); at.rotation.set(t * 13, b.vx, 0); at.scale.setScalar(1.5); at.updateMatrix(); this.bottles.setMatrixAt(n++, at.matrix); } this.bottles.count = n; this.bottles.visible = n > 0; if (n) this.bottles.instanceMatrix.needsUpdate = true; }
    this.sign.visible = !!o.wet; if (o.wet) { this.sign.position.set(o.wet.x, o.wet.y, o.wet.z); this.sign.rotation.y = 0.35; }
  }
  dispose(): void { this.gone = true; this.geos.forEach((g) => g.dispose()); this.mats.forEach((m) => m.dispose()); this.lamps.forEach((m) => m.dispose()); for (const m of [this.beam, this.halo]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
