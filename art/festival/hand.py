"""Your own hand, coming up with something rolled between two fingers. Modelled straight in the camera's space (metres; x right, y up, -z ahead), so Festi only has to hang it there.

    blender -b --factory-startup -P build.py -- hand"""
import gzip, json, os, struct
import bpy
import numpy as np
from mathutils import Vector
import people as P

SKIN, SLEEVE, PAPER, EMBER, NAIL = range(5)


def build(here):
    v = lambda *a: Vector(a); t = lambda pts, seg=14: P.tube([(v(*p), r, r * .9) for p, r in pts], seg); b = P.ball
    wrist, palm = (.205, -.215, -.300), (.150, -.150, -.345)
    parts = [t([((.330, -.400, -.170), .041), ((.262, -.290, -.245), .034), (wrist, .028), ((.180, -.185, -.322), .031)], 18)]                                              # forearm into wrist
    parts += [b(v(*palm), (.036, .043, .026), 20, rot=(0, .3, .75)), b(v(.128, -.116, -.360), (.030, .030, .020), 18), b(v(.172, -.140, -.326), (.024, .034, .022), 16)]     # palm, knuckles, the heel of the thumb
    parts += [t([((.134, -.098, -.356), .0125), ((.092, -.062, -.372), .0112), ((.054, -.048, -.374), .0102), ((.026, -.046, -.368), .0088)], 12), t([((.122, -.116, -.366), .0128), ((.080, -.082, -.390), .0116), ((.042, -.070, -.394), .0104), ((.014, -.070, -.388), .0090)], 12)]  # two fingers out
    parts += [t([((.118, -.136, -.366), .0125), ((.082, -.118, -.394), .0115), ((.074, -.138, -.376), .0106), ((.096, -.150, -.356), .0095)], 12), t([((.122, -.156, -.360), .0112), ((.092, -.146, -.382), .0102), ((.086, -.162, -.366), .0094), ((.106, -.170, -.350), .0084)], 12)]  # two curled
    parts += [t([((.170, -.128, -.318), .0150), ((.132, -.092, -.322), .0132), ((.098, -.078, -.338), .0118), ((.078, -.076, -.350), .0100)], 12)]                               # the thumb across them
    hand = P.fuse(P.join(parts, "hand"), .0032, 6); P.paint(hand, SKIN); hand.data.shade_smooth()
    cuff = P.tube([(v(.420, -.530, -.090), .075, .070), (v(.345, -.420, -.160), .062, .058), (v(.292, -.338, -.212), .056, .052), (v(.284, -.326, -.220), .058, .054), (v(.270, -.304, -.234), .053, .049), (v(.268, -.301, -.236), .040, .037)], 28); P.grow(cuff, 0, .010, 26, 4); P.paint(cuff, SLEEVE); cuff.data.shade_smooth()
    a, z = v(.052, -.052, -.330), v(-.022, -.030, -.462); roll = P.tube([(a, .0052, .0052), (a.lerp(z, .3), .0068, .0068), (a.lerp(z, .7), .0076, .0074), (z, .0072, .0072)], 14); P.paint(roll, PAPER)
    ash = P.tube([(z, .0073, .0073), (z.lerp(a, -.045), .0070, .0068), (z.lerp(a, -.085), .0040, .0040)], 12); P.paint(ash, EMBER)
    ob = P.join([hand, cuff, roll, ash], "Your hand"); P.fix_normals(ob); ob.data.shade_smooth(); P.daylight(ob, 24); me = ob.data; me.calc_loop_triangles(); n = len(me.vertices); print("HAND", n)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); no = np.empty(n * 3); me.vertices.foreach_get("normal", no); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("vertices", tri); mat, ao = np.empty(n), np.empty(n); me.attributes["mat"].data.foreach_get("value", mat); me.attributes["ao"].data.foreach_get("value", ao)
    pos = np.zeros((n, 4), np.int16); pos[:, :3] = np.rint(np.clip(co.reshape(-1, 3), -1, 1) * 32767); nor = np.zeros((n, 4), np.int8); nor[:, :3] = np.rint(no.reshape(-1, 3) * 127); paint = np.zeros((n, 4), np.uint8); paint[:, 0] = np.rint(mat); paint[:, 1] = np.rint(np.clip(ao, 0, 1) * 255)
    head, blobs, size = {"scale": 1, "vertices": n, "indices": len(tri)}, [], 0
    for k, d in (("position", pos), ("normal", nor), ("paint", paint), ("index", tri.astype(np.uint32))): q = d.tobytes(); head[k] = size; blobs.append(q); size += len(q)
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "festival", "assets", "hand.pack"))
    with open(out, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT hand.pack", os.path.getsize(out) // 1000, "KB")
