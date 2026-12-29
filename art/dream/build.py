"""Builds the things in the dream (RODEO, docs/dream/RODEO-BIBLE.md). Run it with Blender, from this folder:

    blender -b --factory-startup -P build.py -- velvet city       these worlds' things: into dream-velvet.blend and so on, and out to Festi
    blender -b --factory-startup -P build.py -- all

Add --look FOLDER for a picture of everything it made. Change a shape in things_*.py, or open the .blend and look around."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import kit, things_a, things_b, things_c, things_d, things_e, things_f, things_g
sys.stdout.reconfigure(line_buffering=True)
args = sys.argv[sys.argv.index("--") + 1:]; look = None
if "--look" in args: i = args.index("--look"); look = args[i + 1]; del args[i:i + 2]
ALL = {**things_a.WORLDS, **things_b.WORLDS, **things_c.WORLDS, **things_d.WORLDS, **things_e.WORLDS, **things_f.WORLDS, **things_g.WORLDS}
for name in ALL if args == ["all"] else args:
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.OUT.clear(); kit.PAINTS.clear(); kit.RNG = kit.np.random.default_rng(7); ALL[name]()
    for o in list(bpy.data.objects):
        if o not in kit.OUT: bpy.data.objects.remove(o)
    kit.pack(name, HERE); x = 0
    if look: kit.sheet(name, look)
    for o in kit.OUT: o.scale = (1, 1, 1); w = max(abs(v.co.x) for v in o.data.vertices); o.location = (x + w, 0, 0); x += w * 2.3
    bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, f"dream-{name}.blend"), compress=True)
