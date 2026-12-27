/** The things nobody planned: flares, flags, inflatables, glowing balls, smoke rings. Cheap props that come out of a drawer and go back in. */
import * as THREE from "three";
import type { Palette } from "./fixtures";
import type { Particles } from "./particles";

const FLAG_VERT = /* glsl */ `
  uniform float uT, uUp; varying vec2 vUv; varying float vLit;
  void main() { vUv = uv; vec3 p = position; float w = uv.x; float a = sin(w * 7.0 - uT * 6.0 + uv.y * 1.5) * 0.45 * w + sin(w * 13.0 - uT * 9.0) * 0.12 * w; p.z += a; p.y += sin(uT * 1.6) * 0.4 * w - w * w * 0.5; p.y += (uUp - 1.0) * 9.0; vLit = 0.6 + cos(w * 7.0 - uT * 6.0) * 0.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const FLAG_FRAG = /* glsl */ `
  uniform vec3 uA, uB, uC; uniform float uLevel; varying vec2 vUv; varying float vLit;
  void main() { vec2 q = (vUv - 0.5) * vec2(1.55, 1.0); float r = length(q); vec3 c = mix(uA * 0.3, uB * 0.55, step(0.5, fract((atan(q.y, q.x) / 6.28318) * 12.0))); c = mix(c, vec3(0.03), smoothstep(0.24, 0.23, r)); c = mix(c, uC, smoothstep(0.2, 0.19, r) * smoothstep(0.13, 0.14, r)); gl_FragColor = vec4(c * vLit * uLevel, 1.0); }`;

interface Ball { mesh: THREE.Mesh; x: number; z: number; y: number; vx: number; vy: number; vz: number }

export class Wild {
  readonly group = new THREE.Group();
  private flag: THREE.Mesh; private flagU: Record<string, THREE.IUniform>; private pole: THREE.Mesh; private flagFor = 0; private up = 0;
  private balls: Ball[] = []; private ballsFor = 0;
  private thrown: Ball[] = []; private next = 0; private lit: THREE.MeshBasicMaterial[] = []; private shine: THREE.Sprite[] = [];
  private flares: { x: number; z: number; left: number }[] = []; private light: THREE.Sprite; private flareLight = 0;
  private rings: { mesh: THREE.Mesh; age: number }[] = [];
  /** Seconds of searchlight left. */
  search = 0;

  /** The ones you hit are beach balls, made in Blender; the ones that get loose over the field glow. Until the first kind arrives they all glow. */
  private dress: { shape: THREE.BufferGeometry; paint: THREE.Material } | null = null; private plain: { shape: THREE.BufferGeometry; paint: THREE.Material }[] = [];
  beachWear(shape: THREE.BufferGeometry, paint: THREE.Material): void { this.dress = { shape, paint }; }
  private wear(beach: boolean): void { this.balls.forEach((b, i) => { const w = beach && this.dress ? this.dress : this.plain[i]; b.mesh.geometry = w.shape; b.mesh.material = w.paint; }); }

  constructor(pal: Palette, private particles: Particles, soft: THREE.Texture) {
    this.flagU = { uT: { value: 0 }, uUp: { value: 0 }, uLevel: { value: 1 }, uA: { value: pal.a }, uB: { value: pal.b }, uC: { value: pal.c } };
    this.flag = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6, 28, 8).translate(2.8, 0, 0), new THREE.ShaderMaterial({ vertexShader: FLAG_VERT, fragmentShader: FLAG_FRAG, uniforms: this.flagU, side: THREE.DoubleSide }));
    this.pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 7, 6), new THREE.MeshBasicMaterial({ color: 0x111118 }));
    this.flag.visible = this.pole.visible = false; this.group.add(this.flag, this.pole);
    const ball = new THREE.SphereGeometry(1, 20, 14);
    for (let i = 0; i < 7; i++) {
      const col = [pal.a, pal.b, pal.c][i % 3];
      const mesh = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: { uC: { value: col }, uL: this.flagU.uLevel }, vertexShader: "varying vec3 vN; varying vec3 vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform vec3 uC; uniform float uL; varying vec3 vN; varying vec3 vP; void main() { float s = step(0.5, fract(atan(vP.x, vP.z) * 0.9549)); vec3 c = mix(uC, vec3(0.8), s) * (0.12 + 0.6 * max(0.0, dot(vN, normalize(vec3(0.1, 0.6, -0.8)))) + 0.25 * max(0.0, vN.y)); gl_FragColor = vec4(c * uL, 1.0); }" }));
      mesh.scale.setScalar(0.6 + (i % 3) * 0.45); mesh.visible = false; this.group.add(mesh); this.plain.push({ shape: ball, paint: mesh.material }); this.balls.push({ mesh, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
    }
    for (let i = 0; i < 14; i++) { // what he throws to them
      const mat = new THREE.MeshBasicMaterial(), mesh = new THREE.Mesh(ball, mat), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(5); mesh.add(glow);
      mesh.scale.setScalar(0.17); mesh.visible = false; this.group.add(mesh); this.lit.push(mat); this.shine.push(glow); this.thrown.push({ mesh, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
    }
    this.colours = [pal.a, pal.b, pal.c]; this.light = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xff2a18, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.light.scale.setScalar(13); this.group.add(this.light);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 8, 48), new THREE.MeshBasicMaterial({ color: 0xb8bcd0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; this.group.add(m); this.rings.push({ mesh: m, age: 9 }); }
  }

  private colours: THREE.Color[];
  /** One in his hand, before it goes. */
  hold(at: { x: number; y: number; z: number } | null): void { const b = this.thrown[this.next]; if (at) { Object.assign(b, at); b.vy = 0; b.mesh.position.set(at.x, at.y, at.z); b.mesh.visible = true; (b.mesh.children[0] as THREE.Sprite).scale.setScalar(2.4); this.held = true; } else if (this.held) { this.held = false; b.mesh.visible = false; } }
  private held = false;
  /** Gone: out over their heads, from here, that way. */
  toss(at: { x: number; y: number; z: number }, face: number, n = 3): void {
    for (let i = 0; i < n; i++) { const b = this.thrown[this.next], a = face + (i - (n - 1) / 2) * 0.42 + (Math.random() - 0.5) * 0.12, v = 9.5 + Math.random() * 5; this.next = (this.next + 1) % this.thrown.length; Object.assign(b, at); b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = 6.5 + Math.random() * 2; b.mesh.visible = true; (b.mesh.children[0] as THREE.Sprite).scale.setScalar(5); } this.held = false;
  }

  /** Where the red light is and how strong, so the crowd round it glows too. */
  get heat(): number { return this.flareLight; }

  go(kind: string, seed: number): void {
    const r = (k: number) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, side = r(1) > 0.5 ? 1 : -1;
    switch (kind) {
      case "flare": this.flares.push({ x: side * (7 + r(2) * 14), z: 20 + r(3) * 22, left: 11 }); break;
      case "flag": this.flagFor = 13; this.flag.position.set(side * (8 + r(2) * 8), 5.4, 27 + r(3) * 12); this.pole.position.set(this.flag.position.x, 3.6, this.flag.position.z); break;
      case "beach": this.ballsFor = 15; this.wear(true); this.balls.forEach((b, i) => { const a = (i / this.balls.length) * Math.PI * 2; b.x = 11 + Math.cos(a) * 5.5; b.z = 26 + Math.sin(a) * 6; b.y = 13 + i * 1.7; b.vx = (r(i + 4) - 0.5) * 2; b.vy = 0; b.vz = (r(i + 20) - 0.5) * 2; b.mesh.visible = true; }); break;
      case "balls": this.ballsFor = 18; this.wear(false); this.balls.forEach((b, i) => { b.x = side * (6 + i * 2.2); b.z = 58 - i * 2; b.y = 4 + i; b.vx = (r(i + 4) - 0.5) * 4; b.vy = 5; b.vz = -2.2 - r(i + 20) * 1.6; b.mesh.visible = true; }); break;
      case "ring": { const o = this.rings.reduce((a, b) => (b.age > a.age ? b : a)); o.age = 0; o.mesh.position.set(0, 7, 5); break; }
      case "search": this.search = 7; break;
    }
  }

  /** You got a hand to one: how many so far. */ hits = 0;
  update(t: number, dt: number, o: { level: number; kick: number; /** Where your hands are, which way you are looking, and whether you are swinging. */ you?: { x: number; y: number; z: number; fx: number; fz: number; up: boolean } | null }): void {
    this.flagU.uT.value = t; this.flagU.uLevel.value = Math.max(0.12, o.level);
    this.search = Math.max(0, this.search - dt);
    this.flagFor = Math.max(0, this.flagFor - dt); this.up += ((this.flagFor > 1 ? 1 : 0) - this.up) * (1 - Math.exp(-dt / 0.35)); this.flagU.uUp.value = this.up;
    this.flag.visible = this.pole.visible = this.up > 0.03; this.pole.position.y = 3.6 + (this.up - 1) * 7; this.pole.rotation.z = Math.sin(t * 1.6) * 0.06;
    if (this.ballsFor > 0) {
      this.ballsFor -= dt;
      for (const b of this.balls) {
        b.vy -= 4.2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const floor = 2.3 + b.mesh.scale.x;
        if (b.y < floor) { b.y = floor; b.vy = 3.6 + Math.random() * 3 + o.kick * 2; b.vx += (Math.random() - 0.5) * 3; b.vz += (Math.random() - 0.62) * 2; }
        const me = o.you, dx = me ? b.x - me.x : 9, dz = me ? b.z - me.z : 9, reach = b.mesh.scale.x + 1.5; if (me && me.up && dx * dx + dz * dz < reach * reach && Math.abs(b.y - me.y - 1.6) < reach + 0.4 && b.vy < 6) { b.vx = me.fx * 9 + dx * 1.5; b.vz = me.fz * 9 + dz * 1.5; b.vy = 9; this.hits++; }
        b.vx *= 1 - dt * 0.3; b.vz = Math.max(-10, Math.min(9, b.vz)) * (Math.abs(b.vz) > 4 ? 1 - dt * 0.8 : 1); b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += dt * 1.3; b.mesh.rotation.z += b.vx * dt * 0.4;
        b.mesh.visible = this.ballsFor > 0 && b.z > 13;
      }
    }
    this.thrown.forEach((b, i) => {
      const c = this.colours[i % 3], k = 0.55 + o.kick * 0.7; this.lit[i].color.copy(c).multiplyScalar(1.3 * k).addScalar(0.12); (this.shine[i].material as THREE.SpriteMaterial).color.copy(c).multiplyScalar(0.26 * k); if (!b.mesh.visible || (this.held && i === this.next)) return;
      b.vy -= 8.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z > 10.5 && b.y < 2.35 && b.vy < 0) { b.y = 2.35; b.vy = 3.2 + Math.random() * 3 + o.kick * 1.5; b.vx = b.vx * 0.5 + (Math.random() - 0.5) * 4; b.vz = b.vz * 0.45 + (Math.random() - 0.45) * 3; } // somebody knocks it back up
      b.mesh.position.set(b.x, b.y, b.z); if (b.y < 0 || b.z > 74 || Math.abs(b.x) > 46) b.mesh.visible = false;
    });
    let heat = 0;
    for (const f of this.flares) {
      f.left -= dt; const on = Math.min(1, f.left / 2) * Math.min(1, (11 - f.left) * 2); heat = Math.max(heat, on);
      this.light.position.set(f.x, 3.1, f.z);
      if (Math.random() < dt * 60) this.particles.spawn({ x: f.x, y: 2.5, z: f.z, vx: 0.8 + (Math.random() - 0.5) * 0.8, vy: 2 + Math.random(), vz: (Math.random() - 0.5) * 0.9, r: 0.5 * on, g: 0.05 * on, b: 0.03 * on, life: 3, size: 1.1, gravity: -0.3, drag: 0.5, grow: 1.6 });
      if (Math.random() < dt * 40) this.particles.spawn({ x: f.x, y: 2.5, z: f.z, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 2, vz: (Math.random() - 0.5) * 3, r: 1, g: 0.35, b: 0.2, life: 0.4, size: 0.12, gravity: 6 });
    }
    this.flares = this.flares.filter((f) => f.left > 0); this.flareLight = heat * (0.85 + 0.15 * Math.sin(t * 7)); (this.light.material as THREE.SpriteMaterial).opacity = this.flareLight * 0.75;
    for (const g of this.rings) { g.age += dt; g.mesh.visible = g.age < 6; if (!g.mesh.visible) continue; g.mesh.position.z += dt * 7; g.mesh.position.y += dt * 1.1; g.mesh.scale.setScalar(1.4 + g.age * 1.3); g.mesh.rotation.z += dt; (g.mesh.material as THREE.MeshBasicMaterial).opacity = 0.22 * Math.min(1, g.age * 3) * (1 - g.age / 6); }
  }
}
