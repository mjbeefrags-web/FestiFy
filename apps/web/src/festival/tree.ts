/** The tree of life (art/festival/tree.py): comes up through the stage from nothing, root by root, and flowers when it is done. One draw call. */
import * as THREE from "three";
import { loadTree } from "./assets";
import type { Palette } from "./fixtures";
import { NOISE } from "./glsl";
import { TREE } from "./marks";

export { TREE };

const VERT = /* glsl */ `
  attribute vec3 aCore; attribute vec4 aFull, aPaint; uniform float uFit, uGrow, uT, uKick; varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vAo; varying float vFlower; varying float vTip;
  void main() {
    float born = aFull.w, age = (uGrow * 1.12 - born) / 0.12, s = clamp(age, 0.0, 1.0); vFlower = step(200.5, aPaint.w * 255.0); vTip = smoothstep(0.0, 0.6, s) * (1.0 - smoothstep(0.6, 1.4, age));
    s = s * s * (3.0 - 2.0 * s); if (vFlower > 0.5) s *= 1.0 + 0.35 * sin(clamp(age * 0.5, 0.0, 1.0) * 3.14159) + uKick * 0.10;
    vec3 c = aCore * uFit, p = mix(c, aFull.xyz * uFit, s); float up = max(0.0, c.y - 3.0) * 0.012; p.x += sin(uT * 0.9 + c.y * 0.4 + c.z) * up; p.z += cos(uT * 0.7 + c.x * 0.5) * up;
    vec4 w = modelMatrix * vec4(p, 1.0); vN = normal; vW = w.xyz; vC = aPaint.rgb * aPaint.rgb; vAo = min(1.0, (aPaint.w * 255.0 - vFlower * 55.0) / 200.0); gl_Position = projectionMatrix * viewMatrix * w; if (age <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAG = /* glsl */ `
  uniform float uT, uKick, uLevel, uGrow; uniform vec3 uA, uB, uC; varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vAo; varying float vFlower; varying float vTip; ${NOISE}
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float bark = n3(vW * vec3(9.0, 2.6, 9.0)) - 0.5; n = normalize(n + (1.0 - vFlower) * 0.5 * vec3(bark, 0.0, n3(vW * vec3(9.0, 2.6, 9.0) + 5.0) - 0.5));
    float back = pow(abs(1.0 - max(0.0, dot(n, v))), 2.6), key = max(0.0, dot(n, normalize(vec3(0.3, 0.55, 0.8))));
    vec3 c = vC * (0.10 + key * 1.25) * vAo * (0.7 + bark * 0.6) + vC * uA * max(0.0, dot(n, normalize(vec3(-0.8, 0.1, 0.5)))) * 2.2 * vAo;
    c += vec3(1.0, 0.66, 0.16) * (back * 0.55 + max(0.0, dot(n, normalize(vec3(0.2, 0.2, -1.0)))) * 0.35) * vAo * (0.5 + 0.5 * uGrow);      // the yellow light behind it
    c += vC * vFlower * (0.55 + uKick * 0.8) + vec3(1.0, 0.8, 0.35) * vTip * 0.55; gl_FragColor = vec4(c * uLevel, 1.0);                      // flowers have some light of their own; so does whatever is just coming out
  }`;

export class Tree {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial; private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private asked = false; private gone = false;
  constructor(pal: Palette) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uFit: { value: 1 }, uGrow: { value: 0 }, uT: { value: 0 }, uKick: { value: 0 }, uLevel: { value: 1 }, uA: { value: pal.a }, uB: { value: pal.b }, uC: { value: pal.c } } });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(24, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uUp: { value: 0 } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uUp; varying vec2 vUv; void main() { float d = length(vUv * vec2(1.0, 1.15)); gl_FragColor = vec4(vec3(1.0, 0.60, 0.12) * pow(max(0.0, 1.0 - d * 2.0), 2.2) * uUp, 1.0); }" }));
    this.glow.position.set(0, 6, -2.6); this.group.add(this.glow); this.group.position.set(TREE.x, 2.2, TREE.z); this.group.visible = false;
  }
  /** Ask for it before it is needed: it takes a moment to arrive. */
  prepare(): void {
    if (this.asked) return; this.asked = true;
    void loadTree().then((s) => {
      if (this.gone) return; const g = new THREE.BufferGeometry(), at = (n: string, a: Int16Array | Int8Array | Uint8Array) => g.setAttribute(n, new THREE.BufferAttribute(a, 4, true)); at("position", s.position); g.setAttribute("aFull", g.getAttribute("position")); at("aCore", s.core); at("normal", s.normal); at("aPaint", s.paint); g.setIndex(new THREE.BufferAttribute(s.index, 1));
      this.mat.uniforms.uFit.value = s.scale; const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.layers.enable(1); this.group.add(m);
    }).catch((e: unknown) => { this.asked = false; console.warn("The tree didn't load.", e); });
  }
  update(o: { t: number; grow: number; kick: number; level: number }): void {
    const u = this.mat.uniforms; this.group.visible = o.grow > 0.004; u.uGrow.value = o.grow; u.uT.value = o.t; u.uKick.value = o.kick; u.uLevel.value = Math.max(0.12, Math.min(1.25, o.level)); this.glow.material.uniforms.uUp.value = o.grow * (0.34 + o.kick * 0.10) * Math.min(1, o.level);
  }
  dispose(): void { this.gone = true; this.mat.dispose(); }
}
