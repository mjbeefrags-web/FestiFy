import * as THREE from "three";
import { expect, test, vi } from "vitest";
import { Warmer } from "./warm";

const setup = () => {
  const scene = new THREE.Scene(), lamp = new THREE.DirectionalLight(), hidden = new THREE.Group(), tree = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), other = new THREE.Mesh();
  hidden.visible = false; hidden.add(tree); scene.add(lamp, hidden, other);
  const drawn: string[] = [], was = {};
  const renderer = { getRenderTarget: () => was, setRenderTarget: vi.fn(), compileAsync: vi.fn(async () => undefined), render: vi.fn((s: THREE.Scene, c: THREE.Camera) => { s.traverseVisible((o) => { if (o.layers.test(c.layers)) drawn.push(o === tree ? "tree" : o === lamp ? "lamp" : o === other ? "other" : "group"); }); }) };
  return { scene, lamp, hidden, tree, other, drawn, renderer, was, warmer: new Warmer(renderer as unknown as THREE.WebGLRenderer, scene, new THREE.PerspectiveCamera()) };
};

test("something that isn't showing yet is drawn once, on its own, with the lights it will have", async () => {
  const s = setup(); await s.warmer.warm(s.tree);
  expect(s.renderer.compileAsync).toHaveBeenCalledOnce();
  expect(s.drawn).toContain("tree"); expect(s.drawn).toContain("lamp"); expect(s.drawn).not.toContain("other");
});

test("and everything is put back exactly as it was", async () => {
  const s = setup(); s.tree.layers.set(2); const mask = s.tree.layers.mask, lamp = s.lamp.layers.mask;
  await s.warmer.warm(s.tree);
  expect([s.hidden.visible, s.tree.visible, s.tree.frustumCulled, s.tree.layers.mask, s.lamp.layers.mask]).toEqual([false, true, true, mask, lamp]);
  expect(s.renderer.setRenderTarget).toHaveBeenLastCalledWith(s.was);
});

test("nothing is drawn for a festival that has gone, and a card that won't cooperate stops nothing", async () => {
  const s = setup(), p = s.warmer.warm(s.tree); s.warmer.dispose(); await p; expect(s.drawn).toEqual([]);
  const t = setup(); t.renderer.compileAsync.mockRejectedValueOnce(new Error("no")); await expect(t.warmer.warm(t.tree)).resolves.toBeUndefined();
});
