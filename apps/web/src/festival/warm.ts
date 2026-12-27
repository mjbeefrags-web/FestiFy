/**
 * Everything ready before it is seen. A graphics card is given a shape, its pictures and its program the first time it
 * has to draw them, and the frame that happens on is late. So each thing is drawn once as soon as it has arrived, on
 * its own, into a picture nobody looks at.
 */
import * as THREE from "three";

/** A layer nothing else uses. */
const ALONE = 31;
const breath = () => new Promise<void>((done) => setTimeout(done, 16)); // let a frame go by

export class Warmer {
  private aside = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  private eye = new THREE.PerspectiveCamera(); private gone = false; private due = new Set<THREE.Object3D>();
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera) { this.eye.layers.set(ALONE); }

  /** Its pictures one at a time, then its programs in the background, then once for real. Never throws. */
  async warm(root: THREE.Object3D, pictures: readonly THREE.Texture[] = []): Promise<void> {
    const r = this.renderer;
    try {
      for (const p of pictures) { await breath(); if (this.gone) return; r.initTexture(p); }
      const to = r.getRenderTarget(); r.setRenderTarget(this.aside);
      const ready = r.compileAsync(root, this.camera, root === this.scene ? null : this.scene); r.setRenderTarget(to);
      await ready; if (!this.gone) this.draw(root);
    } catch (e) { if (!this.gone) console.warn("Couldn't get something ready early.", e); }
  }
  /** Warm whatever is added to this from now on. */
  watch(group: THREE.Object3D): void {
    group.addEventListener("childadded", () => {
      if (!this.due.size) setTimeout(() => { const all = [...this.due]; this.due.clear(); if (!this.gone) for (const g of all) void this.warm(g); });
      this.due.add(group);
    });
  }

  private draw(root: THREE.Object3D): void {
    const r = this.renderer, undo: (() => void)[] = [], to = r.getRenderTarget();
    const show = (o: THREE.Object3D) => { const { visible, frustumCulled } = o; o.visible = true; o.frustumCulled = false; undo.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; }); };
    const see = (o: THREE.Object3D) => { const { mask } = o.layers; o.layers.enable(ALONE); undo.push(() => { o.layers.mask = mask; }); };
    root.traverseAncestors(show);
    root.traverse((o) => { show(o); if (!(o as { isReflector?: boolean }).isReflector) see(o); }); // a mirror would draw the whole place again
    this.scene.traverseVisible((o) => { if ((o as THREE.Light).isLight) see(o); }); // how many lights there are is part of a program
    try { r.setRenderTarget(this.aside); r.render(this.scene, this.eye); } finally { r.setRenderTarget(to); while (undo.length) undo.pop()!(); }
  }
  dispose(): void { this.gone = true; this.due.clear(); this.aside.dispose(); }
}
