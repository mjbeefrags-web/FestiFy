/** The DJ's booth (art/festival/desk.py) on the riser at the back: two turntables that turn, and a front that shows what the screens show. Somebody plays it, and now and then somebody stands on it. */
import * as THREE from "three";
import { loadDesk } from "./assets";
import type { Palette } from "./fixtures";

/** Where it stands, how high its top is, and where the DJ is. `riser`: the step it stands on, above the deck. */
export const DESK = { x: 0, y: 3.9, z: -5.45, w: 3.2, d: 0.95, h: 1.16, riser: 1.7, dj: { x: 0, z: -6.35 } } as const;
const ease = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); };
/** How far off the deck you are when you are here: on the riser, up on the desk, or on the way. */
export const rises = (x: number, z: number): number => DESK.riser * ease((4.9 - Math.abs(x)) / 0.4) * ease((-2.9 - z) / 1.15) + DESK.h * ease((DESK.w / 2 + 0.35 - Math.abs(x - DESK.x)) / 0.4) * ease((DESK.d / 2 + 0.85 - Math.abs(z - DESK.z)) / 0.85);

const VERT = /* glsl */ `
  attribute vec4 aPaint; uniform float uFit, uB; varying vec3 vN; varying vec3 vL; varying vec3 vW; flat varying float vMat; varying float vAo;
  void main() {
    vec3 p = position * uFit, n = normal; vMat = aPaint.x; vAo = aPaint.y / 255.0; vL = p;
    if (vMat == 3.0 || vMat == 4.0) { vec2 c = vec2(vMat == 3.0 ? -0.965 : 0.875, -0.02); float a = uB * 1.75 + (vMat == 4.0 ? sin(uB * 3.14159) * 0.45 : 0.0), s = sin(a), k = cos(a); mat2 r = mat2(k, -s, s, k); p.xz = r * (p.xz - c) + c; n.xz = r * n.xz; }
    vec4 w = modelMatrix * vec4(p, 1.0); vN = n; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */ `
  uniform sampler2D uNow; uniform float uKick, uLevel, uB, uFogDensity; uniform vec3 uA, uB2, uC, uFog; varying vec3 vN; varying vec3 vL; varying vec3 vW; flat varying float vMat; varying float vAo;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW), h = normalize(v + normalize(vec3(-0.3, 0.8, 0.5))); if (dot(n, v) < 0.0) n = -n; float m = floor(vMat + 0.5);
    vec3 base = m == 5.0 ? vec3(0.030, 0.030, 0.036) : m == 6.0 ? vec3(0.26, 0.26, 0.29) : m == 8.0 ? vec3(0.04) : vec3(0.012, 0.012, 0.016);
    vec3 c = base * (0.25 + 1.6 * max(0.0, dot(n, normalize(vec3(-0.3, 0.8, 0.5)))) * mix(uB2, vec3(1.0), 0.5)) + uA * pow(abs(1.0 - max(0.0, dot(n, v))), 3.0) * 0.16 + pow(max(0.0, dot(n, h)), 40.0) * (m == 6.0 ? 0.9 : 0.22) * mix(uA, vec3(1.0), 0.4);
    if (m == 3.0 || m == 4.0) c += pow(max(0.0, dot(n, h)), 14.0) * 0.10 * (0.6 + 0.4 * sin(length(vL.xz - vec2(m == 3.0 ? -0.965 : 0.875, -0.02)) * 900.0));
    c *= vAo;
    if (m == 1.0) { vec2 uv = vec2((vL.x + 1.6) / 3.2, (vL.y - 0.14) / 0.87), cell = fract(vec2(vL.x / 0.028, vL.y / 0.028)) - 0.5; c = texture2D(uNow, vec2(uv.x, 0.36 + uv.y * 0.28)).rgb * smoothstep(0.52, 0.25, length(cell)) * 1.7 + 0.004; }
    if (m == 2.0) c = uC * (0.35 + uKick * 1.1); if (m == 7.0) c = mix(uC, vec3(1.0), 0.35) * (0.30 + 0.55 * pow(abs(sin((vL.x * 1.4 - uB * 0.5) * 3.14159)), 6.0) + uKick * 0.3);
    if (m == 1.0 || m == 2.0 || m == 7.0) c *= max(0.05, uLevel); else c *= 0.4 + 0.6 * uLevel;
    float d = length(cameraPosition - vW), f = 1.0 - exp(-d * d * uFogDensity * uFogDensity); gl_FragColor = vec4(mix(c, uFog, f), 1.0);
  }`;

export class Desk {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial; private gone = false;
  constructor(pal: Palette, private picture: () => THREE.Texture, fog: THREE.FogExp2) {
    const n = (value: unknown) => ({ value });
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uNow: n(null), uFit: n(1), uB: n(0), uKick: n(0), uLevel: n(1), uA: n(pal.a), uB2: n(pal.b), uC: n(pal.c), uFog: n(fog.color), uFogDensity: n(fog.density) } });
    this.group.position.set(DESK.x, DESK.y, DESK.z);
    void loadDesk().then((s) => { if (this.gone) return; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s.position, 4, true)); g.setAttribute("normal", new THREE.BufferAttribute(s.normal, 4, true)); g.setAttribute("aPaint", new THREE.BufferAttribute(s.paint, 4)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); this.mat.uniforms.uFit.value = s.scale; const m = new THREE.Mesh(g, this.mat); m.layers.enable(1); m.frustumCulled = false; this.group.add(m); }).catch((e: unknown) => console.warn("The booth didn't load.", e));
  }
  update(o: { beat: number; kick: number; level: number }): void { const u = this.mat.uniforms; u.uNow.value = this.picture(); u.uB.value = o.beat; u.uKick.value = o.kick; u.uLevel.value = Math.max(0, Math.min(1.2, o.level)); }
  dispose(): void { this.gone = true; this.mat.dispose(); }
}
