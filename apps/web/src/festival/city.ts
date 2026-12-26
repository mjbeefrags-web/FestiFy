/**
 * The city round the giant (art/festival/city.py): model buildings, put together window by window. He puts his fists through
 * them, the pieces fly, lie there, and go back the way they came. The water tank is one he can pick up. One draw call; every
 * piece is thrown by the graphics card.
 */
import * as THREE from "three";
import { loadCity } from "./assets";
import type { Palette } from "./fixtures";
import { NOISE } from "./glsl";
import { type At, Wreck } from "./wreck";

const COUNT = 12;
/** Where the water tank lives. */
export const TUB = new THREE.Vector3(17.5, 12.4, -25);
const VERT = /* glsl */ `
  attribute vec4 aAt, aCore, aNormal, aPaint; uniform float uFit, uUp, uT, uQuake, uAge[${COUNT}]; uniform vec3 uHit[${COUNT}]; uniform mat4 uTub;
  varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vAo; flat varying float vKind; flat varying float vSeed; varying float vDown;
  vec3 spun(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
  void main() {
    int id = int(floor(aAt.w * 32.767 + 0.5)); float seed = aCore.w, age = -1.0; vec3 hit = vec3(0.0), c = aCore.xyz * uFit, p = aAt.xyz * uFit, n = aNormal.xyz; vL = p; vDown = 0.0;
    for (int i = 0; i < ${COUNT}; i++) if (i == id) { age = uAge[i]; hit = uHit[i]; }
    if (id == 15) { p = (uTub * vec4(p - c, 1.0)).xyz; n = mat3(uTub) * n; }
    else if (age >= 0.0) {                                       // what is near the fist goes first and furthest; what was standing on it follows
      float d = distance(c, hit), over = c.y - hit.y, wait = d < 7.5 ? d * 0.018 : over > -4.0 ? 0.30 + (d - 7.5) * 0.05 + seed * 0.30 : 1000.0, t = age - wait;
      if (t > 0.0) {
        float near = smoothstep(15.0, 0.0, d), flat_ = -8.6 + seed * 3.2; vec3 r = fract(vec3(seed * 13.7, seed * 71.3, seed * 37.9)) - 0.5, away = normalize(c - hit + vec3(0.0, 1.5, 5.0) + r * 3.0), v = away * (1.5 + 21.0 * near * (0.45 + 0.8 * seed)) + vec3(r.x * 3.0, 5.0 * near, 2.0 + r.z * 3.0);
        float land = (v.y + sqrt(max(0.0, v.y * v.y + 30.0 * (c.y - flat_)))) / 15.0, s = min(t, land); vec3 k = normalize(r + vec3(0.001, 0.002, 0.003)); float turn = s * (0.6 + 4.5 * near * seed + 1.4 * seed);
        p = c + v * s - vec3(0.0, 7.5 * s * s, 0.0) + spun(p - c, k, turn); n = spun(n, k, turn); vDown = min(1.0, t * 3.0);
      }
    }
    p.y -= (1.0 - uUp) * 58.0; float sway = uQuake * (p.y + 9.0) * 0.006; p.x += sin(uT * 23.0 + float(id) * 2.1) * sway; p.z += cos(uT * 19.0 + float(id)) * sway;
    vN = n; vW = p; vC = aPaint.rgb * aPaint.rgb; vAo = aPaint.w; vKind = floor(aNormal.w * 127.0 / 40.0 + 0.5); vSeed = seed; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    if (uUp < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAG = /* glsl */ `
  uniform float uT, uKick, uLevel, uUp; uniform vec3 uA, uB, uC; varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vAo; flat varying float vKind; flat varying float vSeed; varying float vDown; ${NOISE}
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n; vec3 c; float far = distance(cameraPosition, vW);
    vec3 cold = mix(uB, vec3(0.12, 0.30, 1.0), 0.72), warm = mix(uA, vec3(1.0, 0.42, 0.14), 0.5);
    if (vKind > 1.5) { float w = n3(vec3(vW.xz * 1.6, uT * 1.8)); c = vec3(0.02, 0.10, 0.24) + cold * w * w * w * w * 3.0; }
    else {
      float close = smoothstep(70.0, 25.0, far), grime = 0.62 + 0.55 * n3(vL * 0.35) * (0.5 + n3(vL * 1.7)), row = abs(fract(vL.y * 1.9) - 0.5), joint = smoothstep(0.40, 0.49, row) * step(abs(n.y), 0.5); // courses of brick, and years of rain
      vec3 base = vC * mix(1.0, grime, 0.85) * (1.0 - 0.35 * joint * close); float low = smoothstep(26.0, -8.0, vW.y);
      c = base * vAo * (vec3(0.16, 0.20, 0.34) + vec3(0.55, 0.70, 1.15) * max(0.0, dot(n, normalize(vec3(-0.45, 0.62, 0.64)))) * 0.95 + cold * max(0.0, dot(n, normalize(vec3(-0.9, 0.1, 0.35)))) * 1.9 + warm * max(0.0, dot(n, normalize(vec3(0.85, -0.15, 0.5)))) * 1.7 + warm * low * max(0.0, dot(n, normalize(vec3(0.0, -0.25, 1.0)))) * (0.8 + uKick * 1.6));
      if (vKind > 0.5) { float on = step(vSeed, 0.86) + step(0.86, vSeed) * (0.15 + uKick); c = mix(vC * (0.62 + 0.35 * vAo) * on, c, vDown); }   // somebody is in; a few of them have the song on
    }
    float haze = 1.0 - exp(-far * 0.0052); vec3 air = mix(vec3(0.012, 0.014, 0.034), warm * 0.075 + cold * 0.02, smoothstep(24.0, -10.0, vW.y)) * (0.7 + uKick * 0.4);
    c = mix(c, air, min(0.88, haze + smoothstep(4.0, -11.0, vW.y + n3(vW * 0.12 + uT * 0.12) * 7.0) * 0.55)); gl_FragColor = vec4(c * max(uLevel, 0.45), 1.0);
  }`;

export class City {
  readonly group = new THREE.Group(); readonly wreck = new Wreck(COUNT); /** Where the tank is, and which way up. */ readonly tub = new THREE.Matrix4().makeTranslation(TUB.x, TUB.y, TUB.z);
  private mat: THREE.ShaderMaterial; private asked = false; private gone = false; private quake = 0;
  constructor(pal: Palette) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uFit: { value: 1 }, uUp: { value: 0 }, uT: { value: 0 }, uKick: { value: 0 }, uLevel: { value: 1 }, uQuake: { value: 0 }, uAge: { value: this.wreck.age }, uHit: { value: this.wreck.at.map((a) => new THREE.Vector3(...a)) }, uTub: { value: this.tub }, uA: { value: pal.a }, uB: { value: pal.b }, uC: { value: pal.c } } });
    this.group.visible = false;
  }
  /** Ask for it before it is needed: it takes a moment to arrive. */
  prepare(): void {
    if (this.asked) return; this.asked = true;
    void loadCity().then((s) => {
      if (this.gone) return; const g = new THREE.BufferGeometry(), at = (n: string, a: Int16Array | Int8Array | Uint8Array) => g.setAttribute(n, new THREE.BufferAttribute(a, 4, true));
      at("aAt", s.position); g.setAttribute("position", g.getAttribute("aAt")); at("aCore", s.core); at("aNormal", s.normal); at("aPaint", s.paint); g.setIndex(new THREE.BufferAttribute(s.index, 1));
      this.mat.uniforms.uFit.value = s.scale; const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.layers.enable(1); this.group.add(m);
    }).catch((e: unknown) => { this.asked = false; console.warn("The city didn't load.", e); });
  }
  /** Something goes through a wall. */
  hit(building: number, at: At): void { this.wreck.hit(building, at); (this.mat.uniforms.uHit.value as THREE.Vector3[])[building].set(...this.wreck.at[building]); }
  /** The ground moves. */
  shake(much: number): void { this.quake = Math.max(this.quake, much); }
  update(o: { t: number; dt: number; up: number; kick: number; level: number; calm: boolean }): void {
    this.group.visible = o.up > 0.01; this.wreck.step(o.dt); this.quake *= Math.exp(-o.dt / 0.5); const u = this.mat.uniforms, q = Math.max(0, Math.min(1, o.up));
    u.uUp.value = q * q * (3 - 2 * q); u.uT.value = o.t; u.uKick.value = o.kick; u.uLevel.value = Math.min(1.25, o.level); u.uQuake.value = o.calm ? 0 : this.quake;
  }
  dispose(): void { this.gone = true; this.mat.dispose(); this.group.traverse((x) => { if (x instanceof THREE.Mesh) (x.geometry as THREE.BufferGeometry).dispose(); }); }
}
