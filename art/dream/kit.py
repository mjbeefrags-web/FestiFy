"""What every world's things are made with, and how they get to Festi. Metres; x right, z up, -y is the way a thing faces.

Each vertex carries four numbers: what it is made of (the world picks the colours), how much light can get to it, which
moving part it belongs to, and a number of its own so that no two bricks are quite alike."""
import gzip, json, math, os, struct, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

V = lambda *a: Vector(a)
TAU = math.tau
RNG = np.random.default_rng(7)
PAINTS = []


def mat(name):
    if name not in PAINTS: PAINTS.append(name)
    return PAINTS.index(name)


def new(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


def tag(ob, m, part=0):
    me = ob.data; n = len(me.vertices)
    for k, v in (("mat", mat(m)), ("part", part), ("own", float(RNG.random()))):
        a = me.attributes.get(k) or me.attributes.new(k, "FLOAT", "POINT"); a.data.foreach_set("value", np.full(n, v, float))
    return ob


def repaint(ob, m, where):
    a = ob.data.attributes["mat"].data; k = mat(m)
    for v in ob.data.vertices:
        if where(v.co): a[v.index].value = k
    return ob


def turn(rot): return Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
def move(ob, at=(0, 0, 0), rot=(0, 0, 0), size=1): ob.data.transform(Matrix.Translation(at) @ turn(rot) @ Matrix.Diagonal((*(size if isinstance(size, tuple) else (size,) * 3), 1))); return ob


def box(at, size, m, bevel=.02, rot=(0, 0, 0), part=0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Diagonal((*size, 1)))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg, affect="EDGES", profile=.6)
    bm.transform(Matrix.Translation(at) @ turn(rot)); return tag(new("box", bm), m, part)


def ball(at, r, m, seg=20, rot=(0, 0, 0), part=0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=1); bm.transform(Matrix.Translation(at) @ turn(rot) @ Matrix.Diagonal((*(r if isinstance(r, tuple) else (r,) * 3), 1))); return tag(new("ball", bm), m, part)


def spun(line, m, seg=32, at=(0, 0, 0), rot=(0, 0, 0), part=0, wave=None):
    """A line of (radius, height), taken once round. `wave` (angle, height) scales the radius."""
    bm = bmesh.new(); rows = []
    for r, z in line: rows.append([bm.verts.new((r * (wave(a, z) if wave else 1) * math.cos(a), r * (wave(a, z) if wave else 1) * math.sin(a), z)) for a in (TAU * i / seg for i in range(seg))])
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.transform(Matrix.Translation(at) @ turn(rot)); return tag(new("spun", bm), m, part)


def tube(path, r, m, seg=10, part=0, closed=False, up=(0, 0, 1), flat=1.0, caps=True):
    """A pipe along any path. r: one number, or one for each point."""
    p = [Vector(q) for q in path]; n = len(p); bm = bmesh.new(); rows = []; prev = Vector(up)
    for i in range(n):
        a, b = (p[(i - 1) % n], p[(i + 1) % n]) if closed else (p[max(i - 1, 0)], p[min(i + 1, n - 1)]); d = (b - a).normalized(); u = prev - d * prev.dot(d)
        if u.length < 1e-3: u = d.orthogonal()
        u.normalize(); prev = u; w = d.cross(u); q = r[i] if isinstance(r, (list, tuple)) else r
        rows.append([bm.verts.new(p[i] + u * math.cos(t) * q * flat + w * math.sin(t) * q) for t in (TAU * k / seg for k in range(seg))])
    pairs = list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if closed else [])
    for a, b in pairs:
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    if caps and not closed: bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return tag(new("tube", bm), m, part)


def slab(outline, thick, m, bevel=.01, at=(0, 0, 0), rot=(0, 0, 0), part=0, holes=(), seg=2):
    """An outline in x and z, given a thickness in y. `holes` are outlines cut right through."""
    from mathutils.geometry import tessellate_polygon
    loops = [list(outline)] + [list(h) for h in holes]; flat = [q for l in loops for q in l]; tris = tessellate_polygon([[Vector((x, z, 0)) for x, z in l] for l in loops]); bm = bmesh.new()
    f = [bm.verts.new((x, -thick / 2, z)) for x, z in flat]; b = [bm.verts.new((x, thick / 2, z)) for x, z in flat]
    for t in tris:
        try: bm.faces.new([f[i] for i in t]); bm.faces.new([b[i] for i in reversed(t)])
        except ValueError: pass
    k = 0
    for l in loops:
        for i in range(len(l)): a, c = k + i, k + (i + 1) % len(l); bm.faces.new((f[a], f[c], b[c], b[a]))
        k += len(l)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .6], offset=bevel, segments=seg, affect="EDGES", clamp_overlap=True)
    bm.transform(Matrix.Translation(at) @ turn(rot)); return tag(new("slab", bm), m, part)


def pick(obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def join(obs, name="joined"):
    obs = [o for o in obs if o]; pick(obs)
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; return o


def solid(ob):
    """Apply whatever modifiers it has."""
    pick([ob]); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me; return ob


def fuse(obs, voxel, m, rounds=6, tris=None, part=0):
    """Separate lumps, melted into one skin."""
    o = join(obs); r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    if rounds: s = o.modifiers.new("s", "SMOOTH"); s.iterations = rounds; s.factor = .5
    solid(o); have = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris and tris < have: d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / have; solid(o)
    for a in list(o.data.attributes):
        if a.name in ("mat", "part", "own"): o.data.attributes.remove(a)
    return tag(o, m, part)


def cut(ob, other):
    b = ob.modifiers.new("b", "BOOLEAN"); b.operation = "DIFFERENCE"; b.object = other; b.solver = "EXACT"; solid(ob); bpy.data.objects.remove(other); return ob


def copy(ob, **k): c = ob.copy(); c.data = ob.data.copy(); bpy.context.scene.collection.objects.link(c); return move(c, **k)


def light(ob, rays=36, reach=None):
    """How much sky each vertex sees, within a third of the thing's own size: what makes a corner read as a corner."""
    me = ob.data; dg = bpy.context.evaluated_depsgraph_get(); tree = BVHTree.FromObject(ob, dg); size = max(max(abs(c) for c in v.co) for v in me.vertices); reach = reach or size * .5; z = 1 - (np.arange(rays) + .5) / rays; a = np.pi * (1 + 5 ** .5) * np.arange(rays)
    dirs = [Vector((math.sqrt(1 - q * q) * math.cos(b), math.sqrt(1 - q * q) * math.sin(b), q)) for q, b in zip(z, a)]; out = np.empty(len(me.vertices)); lift = size * .002
    for v in me.vertices:
        q = v.normal.to_track_quat("Z", "Y"); o = v.co + v.normal * lift; hit = 0.0
        for d in dirs:
            h = tree.ray_cast(o, q @ d, reach)
            if h[0] is not None: hit += 1 - (h[3] / reach) * .8
        out[v.index] = 1 - hit / rays
    at = me.attributes.get("ao") or me.attributes.new("ao", "FLOAT", "POINT"); at.data.foreach_set("value", np.clip(out, 0, 1) ** 1.4)


OUT = []


def made(name, obs, angle=35, pivots=None, ao=True, reach=None, round_=False):
    o = join(obs if isinstance(obs, list) else [obs], name); t = o.modifiers.new("t", "TRIANGULATE"); solid(o); o.data.shade_smooth()
    if angle < 180: o.data.set_sharp_from_angle(angle=math.radians(angle))
    if ao: light(o, reach=reach)
    else: a = o.data.attributes.get("ao") or o.data.attributes.new("ao", "FLOAT", "POINT"); a.data.foreach_set("value", np.ones(len(o.data.vertices)))
    if pivots: o["pivots"] = json.dumps(pivots)
    OUT.append(o); return o


def pack(name, here):
    """Everything made so far, in one file. One point for every corner whose normal differs."""
    head, blobs, size = {"paint": PAINTS, "things": {}}, [], 0
    for ob in OUT:
        me = ob.data; n = len(me.vertices); get = lambda k: (lambda a: (me.attributes[k].data.foreach_get("value", a), a)[1])(np.empty(n)); m, ao, part, own = get("mat"), get("ao"), get("part"), get("own")
        seen, pos, nor, paint, idx = {}, [], [], [], []; cn = me.corner_normals; fit = max(abs(c) for v in me.vertices for c in v.co)
        for p in me.polygons:
            for li in p.loop_indices:
                v = me.loops[li].vertex_index; q = tuple(round(x * 127) for x in cn[li].vector); k = (v, q)
                if k not in seen:
                    c = me.vertices[v].co; seen[k] = len(pos); pos.append((round(c.x / fit * 32767), round(c.z / fit * 32767), round(-c.y / fit * 32767), 0)); nor.append((q[0], q[2], -q[1], 0)); paint.append((int(m[v] + .5), int(ao[v] * 255), int(part[v] + .5), int(own[v] * 255)))
                idx.append(seen[k])
        t = head["things"][ob.name] = {"scale": fit, "vertices": len(pos), "indices": len(idx)}
        if ob.get("pivots"): t["pivots"] = [[round(x, 4), round(z, 4), round(-y, 4)] for x, y, z in json.loads(ob["pivots"])]
        if len(pos) >= 65536: raise SystemExit(f"{ob.name}: too many points")
        for k, d in (("position", np.array(pos, np.int16)), ("normal", np.array(nor, np.int8)), ("paint", np.array(paint, np.uint8)), ("index", np.array(idx, np.uint16))):
            # each number as the step from the one before it: half the size once it is zipped
            d = np.diff(d, axis=0, prepend=np.zeros_like(d[:1])); b = d.tobytes(); b += b"\0" * (-len(b) % 4); t[k] = size; blobs.append(b); size += len(b)
        print("THING", ob.name, len(pos), "points", len(idx) // 3, "tris")
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "dream", "assets", name + ".pack")); os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT", name, os.path.getsize(out) // 1000, "KB")


def sheet(name, folder):
    """A picture of everything, side by side, to look at."""
    x = 0; cols = {}
    for o in OUT:
        lo = [min(v.co[i] for v in o.data.vertices) for i in range(3)]; hi = [max(v.co[i] for v in o.data.vertices) for i in range(3)]; s = 2 / max(hi[i] - lo[i] for i in range(3)); o.scale = (s,) * 3; o.location = (x + 1 - s * (lo[0] + hi[0]) / 2, 0, -s * lo[2]); o.rotation_euler = (0, 0, 0); x += 2.25
        c = o.data.color_attributes.new("show", "FLOAT_COLOR", "POINT"); m = o.data.attributes["mat"].data; ao = o.data.attributes["ao"].data
        for i in range(len(o.data.vertices)):
            k = int(m[i].value + .5); h = (k * .381966) % 1; r = [abs((h * 6 + s_) % 6 - 3) - 1 for s_ in (0, 4, 2)]; c.data[i].color = (*[(.35 + .5 * min(1, max(0, q))) * (.25 + .75 * ao[i].value) for q in r], 1)
        o.data.color_attributes.active_color = c
    sc = bpy.context.scene; cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = "ORTHO"; cam.data.ortho_scale = max(x, 3); cam.location = (x / 2 - .125 - 5, -20, 9); cam.rotation_euler = (Vector((x / 2 - .125, 0, .95)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "VERTEX"; sc.display.shading.show_cavity = True; sc.render.resolution_x = min(2400, int(420 * x / 2.25)); sc.render.resolution_y = max(420, int(sc.render.resolution_x / max(x, 3) * 2.9)); sc.render.filepath = os.path.join(folder, name + ".png"); bpy.ops.render.render(write_still=True)
