"""The DJ's booth: an angular LED-fronted desk with two turntables, a mixer, a laptop and a pair of monitors. Metres; x right, z up, the crowd is at -y. Strong enough to stand on.

    blender -b --factory-startup -P build.py -- desk"""
import gzip, json, math, os, struct
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
import people as P

BODY, LED, RIM, DECK_L, DECK_R, GEAR, KNOB, GLOW, CONE = range(9)
W, D, H = 3.2, .95, 1.16


def mesh(name, make, mat, bevel=.0, seg=2):
    bm = bmesh.new(); make(bm); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if bevel:
        m = ob.modifiers.new("b", "BEVEL"); m.width = bevel; m.segments = seg; m.limit_method = "ANGLE"; bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="b")
    P.paint(ob, mat); return ob


def box(c, s, mat, bevel=.008, rot=None):
    def make(bm):
        bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
        if rot: bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=rot, verts=bm.verts)
        bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    return mesh("box", make, mat, bevel)


def drum(c, r, h, mat, seg=48, r2=None, rot=None, bevel=0):
    def make(bm):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
        if rot: bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=rot, verts=bm.verts)
        bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    return mesh("drum", make, mat, bevel)


def prism(points, z0, z1, mat, bevel=.01, lean=0.0):
    """An outline in plan, pulled up; `lean` pushes the bottom of the front out toward the crowd."""
    def make(bm):
        a = [bm.verts.new((x, y - (lean if y < 0 else 0), z0)) for x, y in points]; b = [bm.verts.new((x, y, z1)) for x, y in points]; n = len(points)
        bm.faces.new(a[::-1]); bm.faces.new(b)
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return mesh("prism", make, mat, bevel)


def build(here):
    w, d = W / 2, D / 2; plan = [(-w, d), (-w, -d * .35), (-w * .62, -d), (w * .62, -d), (w, -d * .35), (w, d)]; out = []
    out += [prism([(x * .985, y * .94) for x, y in plan], .06, H - .10, BODY, .012, .05), prism([(x * 1.03, y * 1.06) for x, y in plan], H - .10, H - .02, BODY, .012), prism([(x * 1.0, y * 1.0) for x, y in plan], 0, .07, BODY, .01, .05)]
    # the front: three panels of light, each in its own frame
    def panel(a, b, z0, z1):
        ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy); n = (dy / L, -dx / L); lean = lambda z: .05 * (1 - (z - .06) / (H - .16)); p = lambda u, z, o: (ax + dx * u + n[0] * (o + lean(z)), ay + dy * u + n[1] * (o + lean(z)), z)
        def face(bm):
            nx, nz = 24, 14; g = [[bm.verts.new(p(.025 + .95 * i / nx, z0 + (z1 - z0) * j / nz, .012)) for i in range(nx + 1)] for j in range(nz + 1)]
            for j in range(nz):
                for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        r = [mesh("led", face, LED)]
        for u0, u1, a0, a1 in ((0, 1, z1, z1 + .022), (0, 1, z0 - .022, z0), (0, .018, z0, z1), (.982, 1, z0, z1)):
            def bar(bm):
                v = [bm.verts.new(p(u, z, o)) for o in (0, .022) for z in (a0, a1) for u in (u0, u1)]
                for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bm.faces.new([v[i] for i in f])
            r.append(mesh("bar", bar, RIM))
        return r
    f = [(x * .985, y * .94) for x, y in plan]
    for i in (1, 2, 3): out += panel(f[i], f[i + 1], .14, H - .15)
    # strips of light under the top and along the floor
    top = [(x * 1.03, y * 1.06) for x, y in plan]
    for i in (1, 2, 3):
        a, b = Vector((*top[i], H - .062)), Vector((*top[i + 1], H - .062)); m = (a + b) / 2; t = b - a; n = Vector((t.y, -t.x, 0)).normalized(); out.append(box(m + n * .001, (t.length * .985, .012, .016), GLOW, 0, Matrix.Rotation(math.atan2(t.y, t.x), 3, "Z")))
    top_z = H - .02
    for s, mat in ((-1, DECK_L), (1, DECK_R)):                                                                                              # the turntables
        x = s * .92; out += [box((x, .02, top_z + .035), (.56, .46, .07), GEAR, .012), drum((x - .045, .02, top_z + .078), .185, .018, GEAR, 56), drum((x - .045, .02, top_z + .093), .172, .008, mat, 56)]
        out += [mesh("mark", lambda bm, x=x: (bmesh.ops.create_cube(bm, size=1), bmesh.ops.scale(bm, vec=(.010, .070, .003), verts=bm.verts), bmesh.ops.translate(bm, vec=(x - .045, .02 + .105, top_z + .098), verts=bm.verts)), mat), drum((x - .045, .02, top_z + .099), .052, .003, mat, 32), drum((x - .045, .02, top_z + .106), .006, .016, KNOB, 12)]
        out += [drum((x + .205, .175, top_z + .095), .032, .05, GEAR, 24, bevel=.004), P.tube([(Vector((x + .205, .175, top_z + .118)), .007, .007), (Vector((x + .200, .02, top_z + .118)), .007, .007), (Vector((x + .165, -.075, top_z + .114)), .007, .007), (Vector((x + .118, -.110, top_z + .105)), .011, .008)], 10), box((x + .235, -.03, top_z + .073), (.016, .20, .010), KNOB, .002), drum((x - .225, -.165, top_z + .076), .020, .014, KNOB, 20)]
        P.paint(out[-3], KNOB)
    out.append(box((0, .02, top_z + .045), (.42, .46, .09), GEAR, .012))                                                                    # the mixer
    for c in range(4):
        x = -.138 + c * .092
        for r in range(4): out.append(drum((x, .205 - r * .056, top_z + .100), .0125, .022, KNOB if (r + c) % 3 else GLOW, 14, .0105))
        out += [box((x, -.075, top_z + .091), (.007, .12, .003), KNOB, 0), box((x, -.045 - .02 * ((c * 7) % 4), top_z + .102), (.026, .016, .020), GLOW, .003)]
    out += [box((0, -.170, top_z + .091), (.13, .007, .003), KNOB, 0), box((.02, -.170, top_z + .101), (.016, .028, .020), KNOB, .003)]
    out += [box((1.40, .10, top_z + .012), (.30, .22, .018), GEAR, .004), box((1.40, -.045, top_z + .115), (.30, .012, .205), GEAR, .004, Matrix.Rotation(.22, 3, "X")), box((1.40, -.036, top_z + .116), (.275, .003, .178), GLOW, 0, Matrix.Rotation(.22, 3, "X"))]  # the laptop
    for s in (-1, 1):                                                                                                                       # what they hear themselves through
        x = s * (w + .36); out += [prism([(x - .24, .22), (x - .24, -.20), (x + .24, -.20), (x + .24, .22)], 0, .98, BODY, .02)]
        for z, r in ((.36, .165), (.70, .115)): out += [drum((x, .215, z), r + .02, .03, GEAR, 40, rot=Matrix.Rotation(math.pi / 2, 3, "X")), drum((x, .228, z), r, .02, CONE, 40, r * .35, rot=Matrix.Rotation(-math.pi / 2, 3, "X"))]
        out.append(box((x, -.205, .50), (.30, .012, .62), RIM, .003))
    for i in range(7): x = -1.2 + i * .4; out.append(P.tube([(Vector((x, .42, top_z - .05)), .009, .009), (Vector((x + .05, .50, .60)), .009, .009), (Vector((x * .8, .47, .25)), .009, .009), (Vector((x * .6, .52, .012)), .009, .009)], 8)); P.paint(out[-1], KNOB)   # cables
    ob = P.join(out, "The booth"); ob.data.shade_flat(); P.daylight(ob, 32)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "festival-booth.blend")); pack(ob, "desk.pack", here)


def pack(ob, name, here):
    """One vertex for every corner whose normal differs, the same layout as the hand."""
    me = ob.data; bpy.context.view_layer.objects.active = ob; m = ob.modifiers.new("t", "TRIANGULATE"); bpy.ops.object.modifier_apply(modifier="t"); me = ob.data
    mat, ao = np.empty(len(me.vertices)), np.empty(len(me.vertices)); me.attributes["mat"].data.foreach_get("value", mat); me.attributes["ao"].data.foreach_get("value", ao); seen, pos, nor, paint, idx = {}, [], [], [], []; cn = me.corner_normals
    fit = max(abs(c) for v in me.vertices for c in v.co)
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.loops[li].vertex_index; n = tuple(round(c * 127) for c in cn[li].vector); k = (v, n)
            if k not in seen: seen[k] = len(pos); c = me.vertices[v].co; pos.append((round(c.x / fit * 32767), round(c.z / fit * 32767), round(-c.y / fit * 32767), 0)); nor.append((n[0], n[2], -n[1], 0)); paint.append((int(round(mat[v])), int(round(max(0, min(1, ao[v])) * 255)), 0, 0))
            idx.append(seen[k])
    head, blobs, size = {"scale": fit, "vertices": len(pos), "indices": len(idx)}, [], 0
    for k, d in (("position", np.array(pos, np.int16)), ("normal", np.array(nor, np.int8)), ("paint", np.array(paint, np.uint8)), ("index", np.array(idx, np.uint32))): q = d.tobytes(); head[k] = size; blobs.append(q); size += len(q)
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "festival", "assets", name))
    with open(out, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT", name, len(pos), "points", len(idx) // 3, "tris", os.path.getsize(out) // 1000, "KB")
