"""Artists as toys: hard, glossy, jointed figures a foot high that somebody has painted by hand. Finer than stars.py, and drawn by Festi
from a sheet of their own: colour, bumps and gloss, baked here from a much heavier version.

They start from "Human Base Meshes" by Blender Studio and the community (public domain, CC0), which is not kept here: download
human-base-meshes-bundle-v1.4.1.zip from download.blender.org/demo/asset-bundles/human-base-meshes/ and point FESTI_BODY at the .blend.
What is done to it: posed to rig.py, slimmed, given a face of its own (nobody's portrait), hands that hold a microphone, clothes."""
import math
import os
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
import people as P
import rig as R

V = Vector
# where the joints of the downloaded body are, on its left side: (from, to)
def _src():
    b = {"hips": ((0, -.010, .900), (0, -.010, 1.000)), "spine": ((0, -.010, 1.000), (0, -.014, 1.130)), "chest": ((0, -.014, 1.130), (0, .004, 1.375)), "neck": ((0, .004, 1.375), (0, -.050, 1.460)), "head": ((0, -.050, 1.460), (0, -.058, 1.684))}
    arm = [(.185, .016, 1.335), (.2941, .004, 1.0905), (.3758, -.0635, .8816), (.4192, -.100, .790)]; leg = [(.0924, -.008, .855), (.1330, .012, .465), (.1719, .0560, .070), (.2268, -.0526, .0220), (.250, -.105, .012)]
    f = {"index": [(.4035, -.119, .822), (.4194, -.1476, .7833), (.4200, -.1605, .7598), (.4227, -.1720, .7440)], "middle": [(.4115, -.103, .815), (.4296, -.1235, .7688), (.4322, -.1362, .7394), (.4360, -.1490, .7200)],
         "ring": [(.4110, -.083, .808), (.4302, -.0983, .7593), (.4279, -.1063, .7332), (.4300, -.1160, .7150)], "small": [(.4030, -.064, .802), (.4213, -.0631, .7579), (.4236, -.0626, .7395), (.4290, -.0620, .7230)], "thumb": [(.3720, -.090, .858), (.3673, -.1341, .8413), (.3697, -.1581, .8175), (.3690, -.1770, .8060)]}
    for n, s in (("L", 1), ("R", -1)):
        m = lambda p: (p[0] * s, p[1], p[2])
        b[f"clav.{n}"] = (m((.022, -.030, 1.345)), m(arm[0]))
        for k, i in (("arm", 0), ("fore", 1), ("hand", 2)): b[f"{k}.{n}"] = (m(arm[i]), m(arm[i + 1]))
        for k, i in (("thigh", 0), ("shin", 1), ("foot", 2), ("toe", 3)): b[f"{k}.{n}"] = (m(leg[i]), m(leg[i + 1]))
        for k, q in f.items():
            for i in range(3): b[f"{k}{i}.{n}"] = (m(q[i]), m(q[i + 1]))
    return {k: (V(a), V(z)) for k, (a, z) in b.items()}


SRC = _src(); FINGERS = ("index", "middle", "ring", "small", "thumb")
EYE = V((.0329, -.1218, 1.5737)); EYE_R = .0140


def parent(n):
    if n in R.PARENT: return R.PARENT[n]
    k, i, s = n[:-3], int(n[-3]), n[-1]; return f"{k}{i - 1}.{s}" if i else f"hand.{s}"


def frame(d, pole):
    d = d.normalized(); p = (pole - d * pole.dot(d)).normalized(); return Matrix((d, p, d.cross(p))).transposed()


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def push(co, at, r, by, both=True, squash=(1, 1, 1)):
    """A soft thumb on the clay: everything within r of a point moves with it."""
    for s in ((1, -1) if both else (1,)):
        d = (co - np.array([at[0] * s, at[1], at[2]])) / np.array(squash); k = np.exp(-(d ** 2).sum(1) / (r * r) * 2.2); co += k[:, None] * np.array([by[0] * s, by[1], by[2]])


def face(co, lids, slim=0.0):
    """Nobody in particular: a broad nose, full lips, high cheekbones over hollow cheeks, a long jaw and lids too heavy to lift."""
    for s in (1, -1):                                                                                                 # lids: they turn about the eyeball
        e = np.array([EYE.x * s, EYE.y, EYE.z]); q = co - e; r = np.linalg.norm(q, axis=1); up = q[:, 2]
        k = smooth(.0235, .0165, r) * smooth(-.0015, .0035, up) * (q[:, 1] < .002) * smooth(.022, .012, abs(q[:, 0]))
        a = np.radians(lids) * k; c, n = np.cos(a), np.sin(a); y, z = q[:, 1].copy(), q[:, 2].copy(); q[:, 1] = c * y - n * z; q[:, 2] = c * z + n * y; co[:] = e + q
    p = lambda *a, **k: push(co, *a, **k)
    if slim:                                                                                                          # the big one: a longer, narrower jaw and a small chin under the same broad face
        k = slim * smooth(-.02, -.09, co[:, 1]) * smooth(1.44, 1.47, co[:, 2]); co[:, 0] *= 1 - k * .125 * smooth(1.560, 1.480, co[:, 2]); co[:, 2] -= k * .005 * smooth(1.53, 1.47, co[:, 2]); p((.0480, -.1000, 1.5120), .0200, (-.0030, .0012, 0))
    p((.0150, -.146, 1.538), .013, (.0042, .0005, .0004)); p((0, -.158, 1.540), .012, (0, .0018, .0010), both=False)   # the nose: wider, a little flatter
    p((.0080, -.150, 1.556), .010, (.0016, 0, 0))
    p((.0100, -.1480, 1.5085), .0095, (.0006, -.0036, .0016)); p((0, -.1500, 1.5060), .0095, (0, -.0024, .0010), both=False)  # lips
    p((.0090, -.1460, 1.4960), .0100, (.0006, -.0042, -.0020)); p((0, -.1470, 1.4945), .0100, (0, -.0030, -.0014), both=False)
    p((.0250, -.1330, 1.5030), .0090, (.0022, 0, -.0008))
    p((.0520, -.1080, 1.5480), .0170, (.0026, -.0030, .0010)); p((.0520, -.0900, 1.5080), .0210, (-.0046, .0010, 0))    # cheekbones, hollows
    p((.0240, -.1360, 1.5950), .0150, (0, -.0024, -.0016)); p((.0560, -.0560, 1.4860), .0190, (.0024, 0, -.0010))        # brow, corner of the jaw
    p((0, -.1380, 1.4620), .0190, (0, -.0022, -.0030), both=False)                                                    # chin
    return co


CURL = {"fist": dict(index=(62, 98, 62), middle=(70, 98, 60), ring=(76, 98, 58), small=(80, 96, 55), thumb=(30, 34, 46)), "easy": dict(index=(16, 26, 16), middle=(24, 34, 20), ring=(32, 40, 24), small=(38, 44, 26), thumb=(6, 12, 14))}


def target(hands):
    """Where every bone of the downloaded body has to go: a matrix each."""
    S = 1.07; out = {}; tgt = {n: (V(R.HEAD[n]), V(R.TAIL[n])) for n in R.NAMES}
    for n, (h, t) in SRC.items():
        if n[:-3] in FINGERS: continue
        a, b = tgt[n]; sd = 1 if n.endswith("L") else -1; core = n in ("hips", "spine", "chest", "neck", "head")
        pole = V((0, -1, 0)); sp = pole
        if n.startswith("thigh"): sp = V((sd * .20, -1, 0))
        if n.startswith("shin"): sp = V((sd * .36, -1, 0))
        if n.startswith(("foot", "toe")): pole = sp = V((0, 0, 1))
        wide = {"head": 1.10, "neck": 1.02, "arm": 1.02, "fore": 1.03, "hand": 1.10, "thigh": 1.00, "shin": 1.02, "chest": 1.05, "spine": 1.02, "hips": 1.03, "foot": 1.04, "toe": 1.04}.get(n.split(".")[0], S); long = (b - a).length / (t - h).length
        if n in ("head", "hand.L", "hand.R", "toe.L", "toe.R"): long = wide
        if core: b = a + V((0, (t - h).y * long, (t - h).z * long)); long = wide if n == "head" else (R.TAIL[n][2] - R.HEAD[n][2]) / (t.z - h.z)
        A, B = frame(t - h, sp), frame(b - a, pole); out[n] = (Matrix.Translation(a) @ (B @ Matrix.Diagonal((long, wide, wide)) @ A.transposed()).to_4x4() @ Matrix.Translation(-h))
    for sd, s in (("L", 1), ("R", -1)):
        H = out[f"hand.{sd}"]; d = V((s * R.A, 0, -R.A)); palm = V((-s * R.A, 0, -R.A)); ax = d.cross(palm).normalized()
        f = V((0, -1, 0)); close = .92 if hands[sd] == "fist" else .5; spread = {"index": .05, "middle": .01, "ring": -.03, "small": -.07, "thumb": 0}
        wrap = [d * .78 + palm * .42 + f * .30, d * .46 + palm * .86 - f * .16, d * .10 + palm * .42 - f * .90]        # a thumb laid across the knuckles
        for k in FINGERS:
            M = H
            for i, deg in enumerate(CURL[hands[sd]][k]):
                n = f"{k}{i}.{sd}"; at = M @ SRC[n][0]; way = (M.to_3x3() @ (SRC[n][1] - SRC[n][0])).normalized(); aim = way
                if k == "thumb" and hands[sd] == "fist": q = way.rotation_difference(wrap[i].normalized())
                elif k == "thumb": q = Quaternion((d * .55 + f * .30).cross(palm * .75 - f * .55).normalized(), math.radians(deg))
                else: q = Quaternion(ax, math.radians(deg)) @ (way.rotation_difference(way.lerp((d + f * spread[k]).normalized(), close).normalized()) if i == 0 else Quaternion())
                M = Matrix.Translation(at) @ q.to_matrix().to_4x4() @ Matrix.Translation(-at) @ M; out[n] = M
    return out


def base(hands={"L": "easy", "R": "fist"}, lids=30, lean=1.0, cut=.35, slim=0.0):
    """The body, in our rest pose and on our bones, with its fine detail still on it (a multires on top of a cage of ten thousand)."""
    path = os.environ["FESTI_BODY"]
    with bpy.data.libraries.load(path) as (a, b): b.objects = ["GEO-body_male_realistic"]
    ob = b.objects[0]; bpy.context.scene.collection.objects.link(ob); ob.parent = None; ob.matrix_world = Matrix(); me = ob.data; n = len(me.vertices); ob.animation_data_clear()
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    # weights: a skeleton that fits it, and Blender's own heat spreading
    arm = bpy.data.armatures.new("src"); ao = bpy.data.objects.new("src", arm); bpy.context.scene.collection.objects.link(ao); bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = ao; ao.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
    for k, (h, t) in SRC.items(): e = arm.edit_bones.new(k); e.head, e.tail = h, t
    for k in SRC:
        if parent(k): arm.edit_bones[k].parent = arm.edit_bones[parent(k)]
    bpy.ops.object.mode_set(mode="OBJECT"); tmp = bpy.data.objects.new("tmp", me.copy()); bpy.context.scene.collection.objects.link(tmp); P.pick(tmp, ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    names = list(SRC); w = P.weights(tmp, names); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); assert (w.sum(1) > .9).all(), "a corner of him belongs to no bone"
    bpy.data.objects.remove(tmp); bpy.data.objects.remove(ao)
    # stiff, like a toy: a part belongs to one bone until close to the joint
    k = np.power(w, 1.7); w = k / k.sum(1, keepdims=True)
    co = face(co, lids, slim); M = target(hands); h = np.c_[co, np.ones(n)]; new = np.zeros((n, 3))
    for j, nm in enumerate(names): new += w[:, j:j + 1] * (h @ np.array(M[nm]).T)[:, :3]
    waist = np.exp(-((new[:, 2] - 1.08) / .10) ** 2) * (abs(new[:, 0]) < .24); new[:, 0] *= 1 - .05 * lean * waist; new[:, 1] = new[:, 1] * (1 - .05 * lean * waist)
    e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get("vertices", e); soft = relax(new, e.reshape(-1, 2), 7); _, u, off = along(new)      # harder muscles: whatever stands out stands out more
    where = smooth(.90, 1.02, new[:, 2]) * smooth(1.50, 1.44, new[:, 2]) * np.where((abs(new[:, 0]) > .22) & (off < .13), smooth(1.85, 1.65, u), 1.0); new += (cut * where)[:, None] * (new - soft)
    me.vertices.foreach_set("co", new.ravel()); me.update()
    # fingers belong to the hand
    bones = [b for b in names if b in R.PARENT]; W = np.zeros((n, len(bones)))
    for j, nm in enumerate(names): W[:, bones.index(nm if nm in R.PARENT else f"hand.{nm[-1]}")] += w[:, j]
    P.set_weights(ob, bones, W); ob.name = "toy"; eye = [M["head"] @ V((EYE.x * s, EYE.y, EYE.z)) for s in (1, -1)]
    return ob, eye, EYE_R * 1.10


# ------------------------------------------------------------------ clothes: cut from his own shape, longer than he is, and let go

def gap(z): return .040 + .060 * float(smooth(1.00, 1.42, z)) ** 1.3    # half of how far the jacket stands open


def relax(co, edges, rounds, hold=None, k=.5):
    deg = np.bincount(edges.ravel(), minlength=len(co))[:, None] + 1e-9
    for _ in range(rounds):
        s = np.zeros_like(co); np.add.at(s, edges[:, 0], co[edges[:, 1]]); np.add.at(s, edges[:, 1], co[edges[:, 0]]); new = co * (1 - k) + s / deg * k; co = new if hold is None else np.where(hold[:, None], co, new)
    return co


def along(co):
    """For every point: which side, how far down that arm (0 shoulder, 1 elbow, 2 wrist) and how far off its line."""
    s = np.where(co[:, 0] > 0, 1.0, -1.0); a = np.c_[s * .19, np.zeros(len(s)), np.full(len(s), 1.435)]; d = np.c_[s * R.A, np.zeros(len(s)), np.full(len(s), -R.A)]; q = co - a; t = (q * d).sum(1); off = np.linalg.norm(q - t[:, None] * d, axis=1); return s, np.where(t < R.SH, t / R.SH, 1 + (t - R.SH) / R.EL), off


def shell(ob, keep, out, rounds, name):
    """A copy of part of the cage, its muscles smoothed away, standing off the skin."""
    import bmesh
    me = ob.data.copy(); me.shape_key_clear() if me.shape_keys else None; g = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(g); me.name = name
    n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); k = keep(co); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(k[v.index] for v in f.verts)], context="FACES"); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"); bm.to_mesh(me); bm.free()
    n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get("vertices", e); e = e.reshape(-1, 2)
    size = np.zeros(n); np.add.at(size, e[:, 0], np.linalg.norm(co[e[:, 0]] - co[e[:, 1]], axis=1)); no = np.empty(n * 3); me.vertices.foreach_get("normal", no); no = no.reshape(-1, 3); slim = relax(co, e, rounds)
    me.vertices.foreach_set("co", slim.ravel()); me.update(); me.vertices.foreach_get("normal", nn := np.empty(n * 3)); nn = nn.reshape(-1, 3)
    co = slim + nn * ((((co - slim) * nn).sum(1)).clip(0, None) + out(co))[:, None]; co = relax(co, e, 3, k=.35); me.vertices.foreach_set("co", co.ravel()); me.update(); return g


def arr(ob): co = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get("co", co); return co.reshape(-1, 3)
def put(ob, co): ob.data.vertices.foreach_set("co", np.asarray(co, float).ravel()); ob.data.update()


def divide(ob, levels):
    m = ob.modifiers.new("sub", "SUBSURF"); m.levels = levels; m.render_levels = levels; m.boundary_smooth = "PRESERVE_CORNERS"; P.apply(ob)


def crumple(pieces, person, frames=28):
    """[(cloth, how hard each point is held, where each point would be if it lay flat)]: the cloth is longer than what it is on, so it folds."""
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, frames; person.modifiers.new("hit", "COLLISION"); c = person.collision; c.thickness_outer = .003; c.cloth_friction = 6; c.damping = .4
    for g, held, flat, stiff in pieces:
        co = arr(g); vg = g.vertex_groups.new(name="pin"); p = held(co)
        for i in np.nonzero(p > .004)[0]: vg.add([int(i)], float(min(1, p[i])), "REPLACE")
        g.shape_key_add(name="Basis"); k = g.shape_key_add(name="flat"); k.data.foreach_set("co", flat(co).ravel()); k.value = 0
        m = g.modifiers.new("cloth", "CLOTH"); s = m.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 40; s.shear_stiffness = 14; s.bending_stiffness = stiff; s.bending_damping = 2; s.air_damping = 4; s.vertex_group_mass = "pin"; s.pin_stiffness = 1.2; s.rest_shape_key = k; s.effector_weights.gravity = .35
        q = m.collision_settings; q.collision_quality = 3; q.distance_min = .003; q.use_self_collision = True; q.self_distance_min = .0025; m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); done = []
    for g, *_ in pieces: done.append(arr(g.evaluated_get(dg)).copy())
    for (g, *_), co in zip(pieces, done): g.modifiers.clear(); g.shape_key_clear(); g.vertex_groups.clear(); put(g, co)
    person.modifiers.remove(person.modifiers["hit"]); sc.frame_set(1)


def solid(ob, level=1):
    """The body as a plain mesh, for things to land on."""
    m = ob.modifiers[0]; m.levels = level; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); o = bpy.data.objects.new("solid", me); bpy.context.scene.collection.objects.link(o); return o


def snip(ob, f, where=lambda c: True):
    """Cut cloth cleanly along the line where f is nought, and throw away the side where it is less."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); val = {v: f(v.co) for v in bm.verts}; on = set()
    for v in bm.verts:                                                                                                # a corner nearly on the line goes onto it
        if abs(val[v]) < 1e-5: on.add(v)
    for e in list(bm.edges):
        a, b = e.verts
        if val[a] * val[b] < 0 and a not in on and b not in on and where((a.co + b.co) / 2):
            ne, nv = bmesh.utils.edge_split(e, a, val[a] / (val[a] - val[b])); val[nv] = 0.0; on.add(nv)
    for fc in list(bm.faces):
        q = [v for v in fc.verts if v in on]
        if len(q) == 2 and not any(q[1] in e.verts for e in q[0].link_edges if fc in e.link_faces): bmesh.utils.face_split(fc, q[0], q[1])
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if where(fc.calc_center_median()) and sum(val.get(v, 0) for v in fc.verts) < 0], context="FACES"); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts], dist=.0022); bm.to_mesh(ob.data); bm.free()


def tidy(ob, rounds=3):
    """Even out the spacing without moving the edges."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(rounds): bmesh.ops.smooth_vert(bm, verts=inner, factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(ob.data); bm.free()


def jacket(ob):
    def keep(co): s, t, off = along(co); arm = (abs(co[:, 0]) > .20) & (off < .10); return np.where(arm, t < 2.12, (co[:, 2] > .905) & (co[:, 2] < 1.545) & (abs(co[:, 0]) < .34))
    def out(co): s, t, off = along(co); arm = smooth(.0, .5, t) * (abs(co[:, 0]) > .20); return .018 * (1 - arm) + arm * (.0165 - .005 * smooth(1.4, 1.95, t)) + .010 * smooth(1.12, .97, co[:, 2]) * (1 - arm)
    g = shell(ob, keep, out, 12, "jacket"); body = lambda c: abs(c.x) < .30
    snip(g, lambda c: c.z - .968 - .010 * math.cos(c.x * 9), body)                                                      # hem
    snip(g, lambda c: math.hypot(c.x / .088, (c.y - .004) / .080) - 1, lambda c: c.z > 1.40 and body(c))                 # neck
    for s in (1, -1):
        d = V((s * R.A, 0, -R.A)); w = V((s * .19, 0, 1.435)); snip(g, lambda c: (R.SH + R.EL * .93) - (c - w).dot(d), lambda c: c.x * s > .30)   # cuffs
    snip(g, lambda c: abs(c.x) - gap(c.z), lambda c: c.y < -.01 and abs(c.x) < .16); tidy(g); return g


def trousers(ob):
    def keep(co): return (co[:, 2] < 1.08) & (co[:, 2] > .035) & (abs(co[:, 0]) < .28) & ~((along(co)[1] > .9) & (abs(co[:, 0]) > .24))
    def out(co): return .011 + .011 * smooth(.55, .16, co[:, 2]) + .003 * smooth(.80, .95, co[:, 2])
    g = shell(ob, keep, out, 7, "trousers"); snip(g, lambda c: 1.004 - c.z); snip(g, lambda c: c.z - .082); tidy(g); return g


def folded(ob, solid_):
    """The jacket and the trousers, creased."""
    j, t = jacket(ob), trousers(ob)
    for g in (j, t): divide(g, 1)
    def jheld(co):
        s, u, off = along(co); arm = abs(co[:, 0]) > .24; front = (co[:, 1] < 0) & (abs(co[:, 0]) < np.array([gap(z) for z in co[:, 2]]) + .030)
        return np.maximum.reduce([.95 * smooth(1.42, 1.46, co[:, 2]) * (abs(co[:, 0]) < .20), .60 * front, .70 * smooth(1.010, .985, co[:, 2]) * ~arm, .90 * smooth(1.72, 1.90, u) * arm, .16 * np.ones(len(co))])
    def jflat(co):
        s, u, off = along(co); q = co.copy(); arm = smooth(.02, .30, u) * (abs(co[:, 0]) > .20); d = np.c_[s * R.A, 0 * s, -R.A * np.ones(len(s))]; far = np.where(u < 1, u * R.SH, R.SH + (u - 1) * R.EL); return q + d * (arm * .17 * far)[:, None] - np.c_[0 * s, 0 * s, (1 - arm) * .15 * (1.42 - co[:, 2]).clip(0, None)]
    def theld(co): return np.maximum.reduce([.95 * smooth(.965, .985, co[:, 2]), .6 * smooth(.095, .075, co[:, 2]), .10 * np.ones(len(co))])
    def tflat(co): q = co.copy(); q[:, 2] -= .150 * (.90 - co[:, 2]).clip(0, None); return q
    crumple([(j, jheld, jflat, 2.4), (t, theld, tflat, 1.8)], solid_); return j, t


# ------------------------------------------------------------------ creases: pushed into the leather by hand, where he bends

def grain(p, seed=0.0):
    from mathutils import noise
    return np.array([noise.noise(V((a, b, c + seed))) for a, b, c in p])


def crease(p, seed, sharp=1.6): return (1 - 2 * abs(grain(p, seed))).clip(-1, 1) * .5 + .5 - .5 if sharp is None else np.power((1 - 1.9 * abs(grain(p, seed))).clip(0, 1), sharp)


def normals(ob): n = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get("normal", n); return n.reshape(-1, 3)


def fold(ob, amount): put(ob, arr(ob) + normals(ob) * np.asarray(amount)[:, None])


def crease_jacket(g):
    co = arr(g); s, u, off = along(co); arm = smooth(.02, .22, u) * (abs(co[:, 0]) > .20); far = np.where(u < 1, u * R.SH, R.SH + (u - 1) * R.EL); front = -co[:, 1]; warp = grain(co * 9, 3) * .020 + grain(co * 22, 5) * .006
    bend = np.exp(-((u - 1.02) / .26) ** 2); cuff = smooth(1.45, 1.85, u); top = np.exp(-((u - .12) / .20) ** 2)
    a = np.c_[(far + warp + front * .35 * s * 0 + front * .55) * 26, front * 7, s * 3 + co[:, 2] * 3]; b = np.c_[(far + warp * 1.6 - front * .40) * 42, front * 9, s * 5]
    h = arm * ((.0034 + .0050 * bend + .0030 * cuff) * crease(a, 1.3) + (.0012 + .0022 * bend + .0022 * cuff) * crease(b, 7.1) + .0030 * top * crease(np.c_[co[:, 1] * 30, far * 7, s * 4], 2.2))
    body = 1 - arm; pit = np.exp(-(((abs(co[:, 0]) - .165) / .055) ** 2 + ((co[:, 2] - 1.300) / .075) ** 2)); waist = np.exp(-((co[:, 2] - 1.060) / .070) ** 2)
    diag = (co[:, 2] + abs(co[:, 0]) * .9 + warp) * 24; h += body * (.0058 * pit * crease(np.c_[diag, co[:, 0] * 6, co[:, 1] * 6], 4.0) + (.0012 + .0046 * waist) * crease(np.c_[co[:, 0] * 7, co[:, 1] * 7, (co[:, 2] + warp * 1.5) * 24], 9.0) + .0012 * crease(co * 13, 6))
    edge = np.array([gap(z) for z in co[:, 2]]); near = (co[:, 1] < 0) * smooth(edge + .035, edge + .006, abs(co[:, 0])); fold(g, h * (1 - .85 * near))


def crease_trousers(g):
    co = arr(g); warp = grain(co * 9, 13) * .020 + grain(co * 22, 15) * .006; z = co[:, 2]; front = -co[:, 1]; x = abs(co[:, 0]) - .092; s = np.sign(co[:, 0]); knee = np.exp(-((z - .50) / .085) ** 2); ankle = smooth(.24, .10, z); crotch = np.exp(-(((abs(co[:, 0]) - .05) / .07) ** 2 + ((z - .845) / .065) ** 2))
    a = np.c_[x * 8, front * 7 + s * 5, (z + warp - front * .25) * 25]; b = np.c_[x * 10, front * 9 + s * 5, (z + warp * 1.5 + front * .35) * 40]
    h = (.0016 + .0050 * knee + .0060 * ankle) * crease(a, 21) + (.0008 + .0022 * knee + .0034 * ankle) * crease(b, 27) + .0052 * crotch * crease(np.c_[(abs(co[:, 0]) * 1.0 + (z - .85) * .7) * 30, front * 6, s * 5], 23) + .0024 * smooth(.86, .60, z) * crease(np.c_[x * 26, front * 26, z * 4 + s * 3], 25); fold(g, h * smooth(1.0, .97, z))


# ------------------------------------------------------------------ what is sewn, screwed and painted on

def tree(ob):
    from mathutils.bvhtree import BVHTree
    return BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())


def dome(at, n, r, sides=7, high=.75):
    n = n.normalized(); u = n.orthogonal().normalized(); w = n.cross(u); rim = [at + (u * math.cos(a) + w * math.sin(a)) * r - n * .001 for a in np.arange(sides) * math.tau / sides]; mid = [at + (u * math.cos(a) + w * math.sin(a)) * r * .72 + n * r * high * .70 for a in np.arange(sides) * math.tau / sides]
    f = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)] + [(sides + i, sides + (i + 1) % sides, 2 * sides) for i in range(sides)]; return P.mesh("stud", rim + mid + [at + n * r * high], f)


def sheet(rows, thick, name):
    """A strip of leather from a grid of points."""
    n, k = len(rows), len(rows[0]); o = P.mesh(name, [p for r in rows for p in r], [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)]); P.fix_normals(o); m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = thick; m.offset = 0; P.apply(o); return o


def hardware(coat):
    """[(object, what it is made of)] for a biker jacket."""
    hit = tree(coat); leather, studs, metal, white = [], [], [], []
    def front(x, z, off=.004): h = hit.ray_cast(V((x, -1, z)), V((0, 1, 0)), 1.04); return V((x, (h[0].y if h[0] else -.10) - off, z))
    def facing(x, z): h = hit.ray_cast(V((x, -1, z)), V((0, 1, 0)), 1.04); n = h[1] if h[0] else V((0, -1, 0)); return n if n.y < 0 else -n
    for s in (-1, 1):
        rows, n, k = [], 16, 6                                                                                        # the lapel: broad, pointed, folded back
        for i in range(n + 1):
            u = i / n; z0 = 1.462 - .262 * u; wide = .096 * (min(1, (1 - u) / .86) ** .85) * (.50 + .50 * float(smooth(0, .16, u))); up = .030 * float(smooth(.30, .10, u)); rows.append([front(s * (gap(z0) - .007 + wide * (j / k)), z0 + up * (j / k) ** 1.5, .010 + .013 * math.sin(j / k * 2.4) * (1 - .6 * u)) for j in range(k + 1)])
        leather.append(sheet(rows, .005, "lapel")); rim = [r[-1] + V((0, -.0015, 0)) for r in rows]; top = [rows[0][j] + V((0, -.0015, .0005)) for j in range(k)]; path = top + rim
        white.append(P.tube([(p, .0042, .0034) for p in path], 6, up=(0, -1, 0)))
        for i in range(1, n - 1):
            w = (rows[i][-1] - rows[i][0]).length; m = max(1, min(4, int(w / .0165)))
            for j in range(m): q = (j + .55 + .25 * (i % 2)) / (m + .45) * k; a = min(k - 1, int(q)); studs.append(dome(rows[i][a].lerp(rows[i][a + 1], q - a) + V((0, -.0035, 0)), V((s * -.10, -1, .10)), .0058))
        for z in np.arange(.982, 1.300, .0105):                                                                       # a chunky zip up each side
            x = gap(z) + (.006 if z < 1.205 else .006 + .096 * (min(1, (z - 1.200) / .262 / .86) ** .85) + .008); p = front(s * x, z, .0035); metal.append(P.box(p, (.0125, .0050, .0052), rot=(0, s * -.30 * float(z > 1.205), 0)))
        for (x0, z0, x1, z1), m in (((.088, 1.105, .150, 1.060), 11), ((.108, 1.262, .158, 1.244), 8)):                  # pocket zips
            for q in np.linspace(0, 1, m): p = front(s * (x0 + (x1 - x0) * q), z0 + (z1 - z0) * q, .003); metal.append(P.box(p, (.0036, .0046, .0110), rot=(0, s * -.6, 0)))
            e = [front(s * (x0 + (x1 - x0) * q), z0 + (z1 - z0) * q, .001) for q in np.linspace(-.12, 1.12, 9)]; leather.append(P.tube([(p, .0085, .0020) for p in e], 6, up=(0, -1, 0))); metal.append(dome(e[0] + V((0, -.004, -.008)), V((0, -1, 0)), .0060, 6))
        rows = []                                                                                                     # the strap on the shoulder
        for i in range(8):
            t = i / 7; x = s * (.082 + .112 * t); row = []
            for j in range(4): h = hit.ray_cast(V((x, -.020 + .044 * (j / 3) + .006, 1.70)), V((0, 0, -1))); row.append((h[0] if h[0] else V((x, 0, 1.45))) + V((0, 0, .006)))
            rows.append(row)
        leather.append(sheet(rows, .004, "strap"))
        for i in range(8):
            for j in (0, 3): studs.append(dome(rows[i][j] + V((0, (.004 if j == 0 else -.004), .0025)), V((s * .2, 0, 1)), .0050))
        d = V((s * R.A, 0, -R.A)); w0 = V((s * .19, 0, 1.435))                                                        # cuffs
        for a in np.arange(15) * math.tau / 15:
            q = V((0, 1, 0)); r = q * math.cos(a) + d.cross(q) * math.sin(a); c = w0 + d * (R.SH + R.EL * .875); h = hit.ray_cast(c + r * .2, -r)
            if h[0]: studs.append(dome(h[0], r, .0046))
        up = V((s * R.A, 0, R.A))
        for q in np.linspace(.055, .20, 9):
            for y in (-.016, .016): h = hit.ray_cast(w0 + d * q + V((0, y, 0)) + up * .3, -up); studs.append(dome(h[0], up, .0052)) if h[0] else None
        for q in np.linspace(1.52, 1.86, 10): h = hit.ray_cast(w0 + d * (R.SH + (q - 1) * R.EL) + V((0, .5, 0)), V((0, -1, 0))); metal.append(P.box(h[0] + V((0, .002, 0)), (.010, .005, .0042), rot=(0, s * -math.radians(45), 0))) if h[0] else None
    for a in np.linspace(-2.55, 2.55, 46):                                                                            # along the hem
        o = V((math.sin(a) * .5, .01 + math.cos(a) * .5, .984)); h = hit.ray_cast(o, V((0, .01, .984)) - o)
        if h[0] and not (h[0].y < 0 and abs(h[0].x) < gap(.984) + .012): studs.append(dome(h[0], V((math.sin(a), math.cos(a), 0)), .0050))
    for x in (.075, .115):                                                                                            # two buckles nobody has done up
        c = front(x, 1.004, .009); q = [c + V((math.cos(t) * .0135, 0, math.sin(t) * .0165)) for t in np.linspace(0, math.tau, 13)]; metal.append(P.tube([(p, .0026, .0026) for p in q], 6, caps=False, up=(0, 1, 0))); metal.append(P.box(c, (.0040, .004, .030)))
        leather.append(sheet([[front(x - .010, z, .005), front(x + .010, z, .005)] for z in (.975, .995, 1.015, 1.035)], .004, "tab"))
    ring = np.linspace(-2.15, 2.15, 29); rows = []                                                                     # and a collar with its points down
    for a in ring:
        out_ = V((math.sin(a) * .090, .004 + math.cos(a) * .084, 0)); f = .5 - .5 * math.cos(a); b = .5 + .5 * math.cos(a * .9); base = 1.468 + .014 * b
        rows.append([V((out_.x * r, .004 + (out_.y - .004) * r - .010 * f * q, base + z)) for q, (r, z) in enumerate(((.97, 0), (1.00, .022 + .012 * b), (1.12, .036 + .012 * b), (1.30, .026 + .008 * b), (1.47, .004 - .006 * f)))])
    leather.append(sheet(rows, .005, "collar")); edge = [r[-1] for r in rows]; white.append(P.tube([(p, .0040, .0034) for p in [rows[0][2], rows[0][3]] + edge + [rows[-1][3], rows[-1][2]]], 6, up=(0, .1, 1)))
    for i in range(1, 28):
        for j, q in ((3, .10), (3, .70)): a, b = rows[i][j], rows[i][j + 1]; c = V((0, .004, 0)); p = a.lerp(b, q); n = V((p.x, p.y - .004, .11)); studs.append(dome(p + n.normalized() * .0025, n, .0056))
    return [(P.join(leather, "sewn"), P.LEATHER), (P.join(studs, "studs"), P.STUD), (P.join(metal, "zips"), P.STUD), (P.join(white, "edges"), P.WHITE)]


def attr(ob, name, v): a = ob.data.attributes.get(name) or ob.data.attributes.new(name, "FLOAT", "POINT"); a.data.foreach_set("value", np.asarray(v, float))


def braids(head, seed=5, fat=1.0):
    """Thin, tight plaits, many of them: up out of the scalp, over, and down past the jaw. Every point remembers how far it is from its root, and which way from the middle of the head that root is."""
    g = np.random.default_rng(seed); hit = tree(head); C = V((0, .002, 1.715)); vs, fs, run, turn, ru, rv = [], [], [], [], [], []; low = lambda az: 1.735 if abs(az) < 1.0 else 1.70
    def skull(az, el):
        d = V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); h = hit.ray_cast(C + d * .4, -d, .4); return (h[0] if h[0] else C + d * .1), d
    for el0, n, off0, long in ((1.38, 6, .038, .300), (1.12, 11, .035, .280), (.86, 15, .030, .255), (.60, 15, .020, .205), (.36, 16, .012, .165)):
        for i in range(n):
            az = -math.pi + math.tau * (i + .5 * (n % 2) + .3) / n + g.uniform(-.07, .07); az = math.atan2(math.sin(az), math.cos(az))
            if el0 < .8 and abs(az) < (.95 if el0 > .5 else 1.25): continue   # the forehead and the face
            off = off0 * g.uniform(.72, 1.30)
            end = az if abs(az) > .98 else math.copysign((.62 if g.uniform() < .35 else .90) + .30 * g.uniform(0, 1), az + 1e-6); total = long + g.uniform(-.030, .035); p, d = skull(az, el0); az0, el_ = az, el0; path = [p - d * .004, p + d * (.010 + off * .55)]
            for k in range(1, 6):
                q = k / 5; e = el0 + (.10 - el0) * q; a = az + (end - az) * float(smooth(0, .8, q)); p, d = skull(a, e); path.append(p + d * (.008 + off * math.sin(1.2 + q * 1.9)))
            o = V((math.sin(end), -math.cos(end), 0)); side = V((o.y, -o.x, 0)); drop = path[-1]; sway, ph = g.uniform(-.016, .016), g.uniform(0, 6); had = sum((b - a).length for a, b in zip(path, path[1:])); rest = max(.055, total - had)
            for k in range(1, 9): q = k / 8; path.append(drop + o * (.014 * math.sin(q * 2.2) + .0015 * math.sin(q * 5 + ph)) + side * (sway * q * q + .0015 * math.sin(q * 5 + ph)) - V((0, 0, rest * q)))
            fine, dist = [], [0.0]                                                                                    # even steps along a smooth line
            cum = np.r_[0, np.cumsum([(b - a).length for a, b in zip(path, path[1:])])]; P_ = np.array(path); T = np.arange(0, cum[-1], .0072); pts = np.c_[[np.interp(T, cum, P_[:, c]) for c in range(3)]].T
            for _ in range(3): pts[1:-1] = pts[1:-1] * .5 + (pts[:-2] + pts[2:]) * .25
            r0 = g.uniform(.0046, .0056) * fat; m = len(pts); b0 = len(vs); nrm = V((0, 1, 0)); twist = g.uniform(0, 6)
            for k in range(m):
                t = V(pts[min(m - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); nrm = (nrm - t * nrm.dot(t)).normalized(); w = t.cross(nrm); q = k / (m - 1); r = r0 * (1 - .35 * q ** 3) * (1 if q < .97 else .55); ph = twist + T[k] / (.0190 * fat) * math.pi
                for j in range(6): a = j * math.tau / 6; rr = r * (1 + .26 * math.cos(2 * (a - ph))); vs.append(V(pts[k]) + (nrm * math.cos(a) + w * math.sin(a)) * rr); run.append(T[k]); turn.append(a); ru.append((az0 + math.pi) / math.tau); rv.append(el_ / (math.pi / 2))
                if k: fs += [(b0 + (k - 1) * 6 + j, b0 + (k - 1) * 6 + (j + 1) % 6, b0 + k * 6 + (j + 1) % 6, b0 + k * 6 + j) for j in range(6)]
            vs.append(V(pts[-1]) + t * .003); run.append(T[-1]); turn.append(0); ru.append((az0 + math.pi) / math.tau); rv.append(el_ / (math.pi / 2)); e = len(vs) - 1; fs += [(b0 + (m - 1) * 6 + j, b0 + (m - 1) * 6 + (j + 1) % 6, e) for j in range(6)]
    o = P.mesh("braids", vs, fs); attr(o, "run", run); attr(o, "turn", turn); attr(o, "ru", ru); attr(o, "rv", rv); P.fix_normals(o); o.data.shade_smooth(); return o


def necklace(over):
    """A chain of links and a disc with a sun on it."""
    hit = tree(over); on = lambda x, z, off: V((x, (lambda h: h[0].y if h[0] else -.09)(hit.ray_cast(V((x, -1, z)), V((0, 1, 0)), 1.1)) - off, z)); xs = np.linspace(-.070, .070, 47); drop = [on(x, 1.468 - .205 * (1 - (abs(x) / .070) ** 1.35), .0055) for x in xs]; out = []
    for i, (a, b) in enumerate(zip(drop, drop[1:])): out.append(P.ball(a.lerp(b, .5), (.0042, .0026, .0030) if i % 2 else (.0028, .0036, .0044), 6))
    m = on(0, 1.236, .010); out.append(P.tube([(m + V((0, .004, 0)), .0245, .0245), (m - V((0, .002, 0)), .0245, .0245), (m - V((0, .003, 0)), .0220, .0220), (m - V((0, .0015, 0)), .0205, .0205)], 24, up=(0, 0, 1)))
    out += [P.ball(m - V((0, .002, 0)), (.0075, .0040, .0075), 10)] + [P.tube([(m + V((math.cos(a) * .0095, -.002, math.sin(a) * .0095)), .0024, .0016), (m + V((math.cos(a) * .0180, -.002, math.sin(a) * .0180)), .0006, .0010)], 5, up=(0, 1, .01)) for a in np.arange(9) * math.tau / 9]; return P.join(out, "necklace")


def waistband(body):
    hit = tree(body); rows = []
    for a in np.linspace(0, math.tau, 41)[:-1]:
        row = []
        for z, off in ((.985, .010), (.989, .0155), (1.006, .0165), (1.024, .0155), (1.028, .008)): o = V((math.sin(a) * .5, math.cos(a) * .5, z)); h = hit.ray_cast(o, V((0, .005, z)) - o); row.append(h[0] + V((math.sin(a), math.cos(a), 0)) * off)
        rows.append(row)
    co = np.array([[p[:] for p in r] for r in rows])
    for _ in range(4): co = (np.roll(co, 1, 0) + np.roll(co, -1, 0)) * .25 + co * .5
    n = len(co); o = P.mesh("band", [V(p) for r in co for p in r], [(i * 5 + j, ((i + 1) % n) * 5 + j, ((i + 1) % n) * 5 + j + 1, i * 5 + j + 1) for i in range(n) for j in range(4)]); P.fix_normals(o); o.data.shade_smooth(); return o

