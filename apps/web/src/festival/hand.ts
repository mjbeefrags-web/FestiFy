/** Your own hand (art/festival/hand.py), hung in front of the camera: comes up, you pull on it, it goes down again. Only with the 18+ scenes on. */
import * as THREE from "three";
import { loadHand } from "./assets";
import type { Palette } from "./fixtures";
import { NOISE } from "./glsl";

export class Hand {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial; private asked = false;
  constructor(pal: Palette) {
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uPull: { value: 0 }, uT: { value: 0 }, uKick: { value: 0 }, uA: { value: pal.a }, uB: { value: pal.b } },
      vertexShader: "attribute vec4 aPaint; varying vec3 vN; varying vec3 vP; flat varying float vMat; varying float vAo; void main() { vN = normal; vP = position; vMat = aPaint.x; vAo = aPaint.y / 255.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `uniform float uPull, uT, uKick; uniform vec3 uA, uB; varying vec3 vN; varying vec3 vP; flat varying float vMat; varying float vAo; ${NOISE}
        void main() { vec3 n = normalize(vN); float m = floor(vMat + 0.5), back = pow(abs(1.0 - abs(n.z)), 2.0), key = max(0.0, dot(n, normalize(vec3(-0.35, 0.7, -0.6)))); vec3 c = m < 0.5 ? vec3(0.16, 0.085, 0.055) : m < 1.5 ? vec3(0.012) : m < 2.5 ? vec3(0.30, 0.24, 0.15) * (0.8 + 0.4 * n3(vP * 420.0)) : vec3(0.10);
          c = c * (0.16 + key * 1.5 * mix(uA, vec3(1.0), 0.45)) * vAo + c * back * uB * (1.6 + uKick) * vAo; if (m > 2.5) c += vec3(1.0, 0.30, 0.05) * (0.35 + uPull * 2.2) * (0.6 + 0.6 * n3(vP * 700.0 + uT)); gl_FragColor = vec4(c, 1.0); }` });
    this.group.visible = false; this.group.matrixAutoUpdate = false;
  }
  private load(): void {
    if (this.asked) return; this.asked = true;
    void loadHand().then((s) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s.position, 4, true)); g.setAttribute("normal", new THREE.BufferAttribute(s.normal, 4, true)); g.setAttribute("aPaint", new THREE.BufferAttribute(s.paint, 4)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.group.add(m); }).catch((e: unknown) => { this.asked = false; console.warn("The hand didn't load.", e); });
  }
  private at = new THREE.Matrix4();
  /** up: 0..1. Follows the camera exactly, with a little life in it. */
  update(camera: THREE.PerspectiveCamera, up: number, t: number, kick: number): void {
    if (up > 0) this.load(); this.group.visible = up > 0.004; if (!this.group.visible) return;
    const u = this.mat.uniforms, k = Math.tan((camera.fov * Math.PI) / 360) / 0.70; u.uPull.value = Math.max(0, up - 0.8) * 5 * (0.6 + 0.4 * Math.sin(t * 1.9)); u.uT.value = t * 9; u.uKick.value = kick; camera.updateMatrixWorld();
    this.at.makeRotationZ((1 - up) * -0.5).setPosition(0.02 + Math.sin(t * 1.3) * 0.004 + (1 - up) * 0.10, -0.01 + Math.sin(t * 1.9) * 0.004 - (1 - up) * 0.42 - kick * 0.006, 0); this.at.scale(new THREE.Vector3(k, k, 1)); this.group.matrix.multiplyMatrices(camera.matrixWorld, this.at); this.group.matrixWorldNeedsUpdate = true;
  }
}
