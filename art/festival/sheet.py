"""One person from the front, the side, the back and close up:  blender -b --factory-startup -P sheet.py -- rodeo out.png"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix
import look as K
import people as P
import stars
name, out = sys.argv[sys.argv.index("--") + 1:][:2]; bpy.ops.wm.read_factory_settings(use_empty=True)
if name in stars.STARS: P.PREVIEW.update({m: stars.STARS[name]["dye"][k] for m, k in stars.DYE.items() if k in stars.STARS[name]["dye"]})
with bpy.data.libraries.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", name + ".blend")) as (a, b): b.objects = [name]
me = b.objects[0].data; me.materials.clear(); me.materials.append(K.material(name))
for i, turn in enumerate((0, 90, 180)): o = bpy.data.objects.new("v", me); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((-2.1 + i * 1.22, 0, 0)) @ Matrix.Rotation(math.radians(turn), 4, "Z")
o = bpy.data.objects.new("v", me); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((1.55, -1.5, -3.05)) @ Matrix.Rotation(math.radians(-18), 4, "Z") @ Matrix.Diagonal((2.35, 2.35, 2.35, 1))
K.studio(cam=(0, -8.5, 1.05), at=(0, 0, .95), lens=60); bpy.data.objects["floor"].location.z = -.02; K.shoot(os.path.abspath(out))
