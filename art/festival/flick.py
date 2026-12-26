"""A strip of frames from some moves:  blender -b --factory-startup -P flick.py -- rodeo out.png a.swing a.duck …   (six moments of each, left to right)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import look as K, moves as M, people as P, rig as R, stars
name, out, *want = sys.argv[sys.argv.index("--") + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 24
if name in stars.STARS: P.PREVIEW.update({m: stars.STARS[name]["dye"][k] for m, k in stars.DYE.items() if k in stars.STARS[name]["dye"]})
r = R.armature("Rig")
with bpy.data.libraries.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", name + ".blend")) as (a, b): b.objects = [name]
ob = b.objects[0]; bpy.context.scene.collection.objects.link(ob); ob.modifiers.clear(); ob.parent = None; ob.modifiers.new("Armature", "ARMATURE").object = r; m = P.thin(ob, 14000, "lo"); m.modifiers.clear(); m.modifiers.new("Armature", "ARMATURE").object = r
K.material(name) if name in stars.STARS else K.material(); every = {n: (f, b) for n, f, b in M.MOVES}
for j, n in enumerate(want):
    f, beats = every[n]; pose, T = M.frames(f, beats, n); act = R.action(r, n, R.solve(pose, T))
    for i in range(6): K.posed(m, r, act, 1 + int(T * i / 6), (-5.0 + i * 1.75 + (.0), 0, -j * 2.3), 0, "mic" if n[0] == "a" and n != "a.toss" else None)
ob.hide_render = m.hide_render = True; h = len(want) * 2.3; K.studio(cam=(-.6, -30, .95 - (len(want) - 1) * 1.15), at=(-.6, 0, .95 - (len(want) - 1) * 1.15), lens=50, size=(1500, int(1500 * h / 10.8))); bpy.data.objects["floor"].hide_render = True
c = bpy.context.scene.camera.data; c.type = "ORTHO"; c.ortho_scale = max(10.8, h); K.shoot(os.path.abspath(out))
