"""The tree of life. It grows out of the stage behind whoever is singing: roots, then the trunk, vines winding up it, branches,
leaves, and flowers last. Every point knows when it is born (0 the first root, 1 the last flower) and the middle of the branch it
belongs to, so Festi can thicken the whole thing out of nothing at the speed of the song.

    blender -b --factory-startup -P build.py -- tree"""
import gzip, json, math, os, struct
import bpy
import numpy as np
from mathutils import Vector, noise
import people as P

BARK, MOSS, VINE, LEAF, BERRY, PETAL, CENTRE, BLADE = range(8)
COLOUR = {BARK: (.075, .048, .030), MOSS: (.070, .105, .028), VINE: (.060, .030, .018), LEAF: (.16, .34, .035), BERRY: (.42, .50, .30), PETAL: (.75, .10, .22), CENTRE: (.80, .45, .03), BLADE: (.42, .55, .06)}
SCALE = 14.0; g = np.random.default_rng(21); V, F, C, B, M = [], [], [], [], []


def add(vs, fs, core, born, mat):
    n = len(V); V.extend(vs); C.extend(core); B.extend(born); M.extend([mat] * len(vs) if np.isscalar(mat) else mat); F.extend([tuple(i + n for i in f) for f in fs])


def limb(path, r0, r1, t0, t1, seg=10, mat=BARK, knobs=.0, ridges=0.0, power=1.0):
    """A tapering tube along a path, born from one end to the other."""
    vs, cs, bs, ms, fs, u0 = [], [], [], [], [], Vector((.3, 1, .1)); m = len(path)
    for i, p in enumerate(path):
        k = i / (m - 1); d = (path[min(i + 1, m - 1)] - path[max(i - 1, 0)]).normalized(); u = (u0 - d * u0.dot(d)).normalized(); v = d.cross(u); u0 = u; r = r1 + (r0 - r1) * (1 - k) ** power
        for j in range(seg):
            a = math.tau * j / seg; q = u * math.cos(a) + v * math.sin(a); at = p + q * r; bump = noise.noise(at * (1.1 / max(.12, r))) * knobs + ridges * math.sin(a * 5 + k * 9 + 2 * noise.noise(p * .8)) * (1 - k * .5); vs.append(p + q * r * (1 + bump)); cs.append(p); bs.append(t0 + (t1 - t0) * k); mossy = noise.noise(at * 1.3 + Vector((9, 0, 0))) + .25 * q.z + .10; ms.append(MOSS if mat == BARK and mossy > .10 and r > .10 else mat)
    for i in range(m - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; fs.append((a, b, b + seg, a + seg))
    fs.append(tuple(range((m - 1) * seg, m * seg))); add(vs, fs, cs, bs, ms)


def grown(start, way, length, steps, wander, lift=0.0):
    p, d, out = start.copy(), way.normalized(), [start.copy()]
    for i in range(steps): d = (d + Vector(g.normal(0, wander, 3)) + Vector((0, 0, lift))).normalized(); p = p + d * (length / steps); out.append(p.copy())
    return out


def trunk_at(z):  # the middle of the trunk and how thick it is
    k = z / 6.2; return Vector((.42 * math.sin(k * 3.1) - .10 * k, .22 * math.sin(k * 4.4 + 1), z)), 1.02 * (1 - k) ** .8 * .72 + .42 + .75 * max(0, .16 - k) * 3.4


def sprig(at, out, t):
    """What grows on a twig: something different every time."""
    kind = g.choice(["leaf", "leaf", "leaf", "berries", "flower", "flower", "blades", "succulent"]); n = out.normalized(); u = n.orthogonal().normalized(); v = n.cross(u); late = min(.985, t + g.uniform(.02, .10))
    def blade(d, side, long, wide, mat, cup=.25, born=late):
        d = d.normalized(); side = (side - d * side.dot(d)).normalized(); up = d.cross(side); vs = [at, at + d * long * .35 + side * wide - up * wide * cup, at + d * long * .45 + up * wide * .15, at + d * long * .35 - side * wide - up * wide * cup, at + d * long * .8 + side * wide * .55 - up * long * .10, at + d * long * .8 - side * wide * .55 - up * long * .10, at + d * long - up * long * .20]; add(vs, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 5, 3), (4, 6, 2), (2, 6, 5)], [at] * 7, [born] * 7, mat)
    def bead(c, r, mat, born=late): vs = [c + Vector(q) * r for q in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (.6, .6, .55), (-.6, .6, .55), (.6, -.6, .55), (-.6, -.6, .55))]; add(vs, [(4, 6, 7), (4, 7, 9), (4, 9, 8), (4, 8, 6), (0, 2, 6), (2, 1, 7), (1, 3, 9), (3, 0, 8), (2, 7, 6), (1, 9, 7), (3, 8, 9), (0, 6, 8), (5, 2, 0), (5, 1, 2), (5, 3, 1), (5, 0, 3)], [c] * 10, [born] * 10, mat)
    if kind == "leaf":
        for _ in range(3): a = g.uniform(0, math.tau); blade(n * .6 + u * math.cos(a) + v * math.sin(a), u, g.uniform(.24, .42), g.uniform(.09, .15), LEAF)
    elif kind == "berries":
        for k in range(6): bead(at + n * (.05 + .06 * k) + (u * g.normal() + v * g.normal()) * .06, g.uniform(.035, .055), BERRY)
    elif kind == "blades":
        for k in range(6): a = g.uniform(-.9, .9); blade(n + u * a + v * g.uniform(-.3, .3), v, g.uniform(.35, .55), .022, BLADE)
    else:
        size, petals = (g.uniform(.13, .20), 9) if kind == "flower" else (g.uniform(.16, .22), 7); mat = PETAL if kind == "flower" else LEAF; o = max(late, .90 + g.uniform(0, .08)) if kind == "flower" else late
        for k in range(petals): a = math.tau * k / petals; blade(n * .45 + u * math.cos(a) + v * math.sin(a), -u * math.sin(a) + v * math.cos(a), size, size * .26, mat, .1, o)
        bead(at + n * .035, size * .26, CENTRE if kind == "flower" else LEAF, o)


def branch(start, way, r, length, t0, depth):
    steps = 9 if depth < 2 else 6; path = grown(start, way, length, steps, .20, .06 if depth else .02); t1 = min(.94, t0 + (.22 if depth == 0 else .15 if depth == 1 else .10)); limb(path, r, r * (.42 if depth < 2 else .25), t0, t1, 9 if depth == 0 else 6 if depth == 1 else 4, knobs=.22, ridges=.04)
    if depth == 0: limb([q + Vector((math.cos(i * 1.1), math.sin(i * 1.1), .3)) * r * 1.02 for i, q in enumerate(path)], .035, .02, t0 + .05, t1 + .04, 5, VINE)
    if depth < 3:
        for k in range((5, 4, 3)[depth]):
            i = min(steps - 1, int(steps * (.34 + .62 * (k + g.uniform(0, .8)) / (5, 4, 3)[depth]))); d = (path[i + 1] - path[i]).normalized(); side = Vector(g.normal(0, 1, 3)); side = (side - d * side.dot(d)).normalized(); branch(path[i], d * .75 + side * .85 + Vector((0, 0, .22)), r * (.55 if depth else .50) * (1 - .4 * i / steps), length * g.uniform(.48, .66), t0 + (t1 - t0) * i / steps, depth + 1)
    if depth >= 1:
        for i in range(2, len(path), 1 if depth == 3 else 2): sprig(path[i], Vector(g.normal(0, 1, 3)) + Vector((0, -.35, .6)), t0 + (t1 - t0) * i / steps)


def build(here):
    path = [trunk_at(z)[0] for z in np.linspace(-.1, 6.2, 44)]; vs, cs, bs, ms, fs, seg = [], [], [], [], [], 34
    for i, p in enumerate(path):                                                                                    # the trunk: ridged, swollen, something like a face in it if you look too long
        k = i / 43; r = trunk_at(6.2 * k)[1]
        for j in range(seg):
            a = math.tau * j / seg; q = Vector((math.cos(a), math.sin(a), 0)); at = p + q * r; rid = .11 * math.sin(a * 6 + 3.2 * k + 2.4 * noise.noise(Vector((q.x, q.y, k * 4)))) * (1 - .5 * k) + .17 * noise.noise(at * 1.5) + .08 * noise.noise(at * 4.0) + .20 * max(0, .14 - k) * 5 * max(0, math.sin(a * 5 + .6)); vs.append(p + q * r * (1 + rid)); cs.append(p); bs.append(.05 + .37 * k); ms.append(MOSS if noise.noise(at * 1.1 + Vector((5, 0, 0))) + .22 * noise.noise(at * 5) > .02 else BARK)
    for i in range(43):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; fs.append((a, b, b + seg, a + seg))
    add(vs, fs, cs, bs, ms)
    for k in range(9):                                                                                               # roots, over the floor
        a = math.tau * (k + g.uniform(-.25, .25)) / 9; d = Vector((math.cos(a), math.sin(a), 0)); p = [d * (.7 + 2.3 * u * (1 + .2 * (k % 3))) + Vector((-d.y, d.x, 0)) * .30 * math.sin(u * 5 + k) + Vector((0, 0, .50 * (1 - u) ** 2.2 + .05 * math.sin(u * 9) * (1 - u) - .06 * u)) for u in np.linspace(0, 1, 13)]; limb(p, .34, .05, .02, .22, 9, knobs=.30, ridges=.08)
    for k in range(5):                                                                                               # vines, round and round
        a0, turns, hand = g.uniform(0, math.tau), g.uniform(1.1, 1.9), 1 if k % 2 else -1; p = []
        for u in np.linspace(0, 1, 46): z = .1 + 5.9 * u; c, r = trunk_at(z); a = a0 + hand * math.tau * turns * u + .5 * math.sin(u * 11 + k); p.append(c + Vector((math.cos(a), math.sin(a), 0)) * r * (1.10 + .06 * math.sin(u * 17 + k)))
        limb(p, .070, .035, .12, .50, 6, VINE, knobs=.15)
        for i in range(5, 45, 5): sprig(p[i], (p[i] - trunk_at(p[i].z)[0]), .16 + .36 * i / 45)
    top = trunk_at(6.0)[0]
    for k, (a, up, long, at) in enumerate(((.3, .75, 5.0, 5.4), (1.5, .95, 4.6, 5.9), (2.75, .70, 5.0, 5.2), (3.6, 1.05, 4.6, 6.0), (4.6, .85, 4.2, 5.8), (5.6, .80, 4.8, 5.6), (.9, 2.2, 4.6, 6.1), (2.2, 2.0, 4.4, 6.1))): branch(trunk_at(at)[0], Vector((math.cos(a), math.sin(a) * .75, up)), .30, long, .36 + .012 * k, 0)
    me = bpy.data.meshes.new("tree"); me.from_pydata([tuple(v) for v in V], [], F); ob = bpy.data.objects.new("Tree of life", me); bpy.context.scene.collection.objects.link(ob); P.fix_normals(ob); me.shade_smooth()
    for n, v in (("mat", M), ("born", B)): me.attributes.new(n, "FLOAT", "POINT").data.foreach_set("value", np.array(v, np.float32))
    col = me.color_attributes.new("colour", "FLOAT_COLOR", "POINT"); hue = lambda i, m: COLOUR[m] if m != PETAL else ((.78, .06, .16), (.80, .28, .02), (.72, .16, .45), (.10, .55, .08), (.75, .60, .08))[int(abs(noise.noise(C[i] * 3.7)) * 40) % 5]; col.data.foreach_set("color", np.array([(*hue(i, m), 1) for i, m in enumerate(M)], np.float32).ravel())
    P.daylight(ob, 24); mat = bpy.data.materials.new("Tree"); mat.use_nodes = True; nt = mat.node_tree; c = nt.nodes.new("ShaderNodeVertexColor"); c.layer_name = "colour"; nt.links.new(c.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = .7; me.materials.append(mat)
    print("TREE", len(V), "points", sum(len(f) - 2 for f in F), "triangles", "high", round(max(v.z for v in V), 1), "wide", round(max(abs(v.x) for v in V), 1)); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "festival-tree.blend"), compress=True); export(here, me)


def export(here, me):
    swap = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); me.calc_loop_triangles(); n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get("co", co); no = np.empty(n * 3); me.vertices.foreach_get("normal", no); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("vertices", tri)
    ao = np.empty(n); me.attributes["ao"].data.foreach_get("value", ao); born = np.array(B); rgb = np.empty(n * 4); me.color_attributes["colour"].data.foreach_get("color", rgb); rgb = rgb.reshape(-1, 4)
    pos = np.zeros((n, 4), np.int16); pos[:, :3] = np.rint(np.clip(swap(co.reshape(-1, 3)) / SCALE, -1, 1) * 32767); pos[:, 3] = np.rint(np.clip(born, 0, 1) * 32767); core = np.zeros((n, 4), np.int16); core[:, :3] = np.rint(np.clip(swap(np.array([tuple(c) for c in C])) / SCALE, -1, 1) * 32767)
    nor = np.zeros((n, 4), np.int8); nor[:, :3] = np.rint(swap(no.reshape(-1, 3)) * 127); paint = np.zeros((n, 4), np.uint8); paint[:, :3] = np.rint(np.sqrt(np.clip(rgb[:, :3], 0, 1)) * 255); paint[:, 3] = np.rint(np.clip(ao, 0, 1) * 200) + np.where(np.isin(M, (PETAL, CENTRE, BERRY)), 55, 0)
    head, blobs, size = {"scale": SCALE, "vertices": n, "indices": len(tri)}, [], 0
    for k, a in (("position", pos), ("core", core), ("normal", nor), ("paint", paint), ("index", tri.astype(np.uint32))): b = a.tobytes(); head[k] = size; b += b"\0" * (-len(b) % 4); blobs.append(b); size += len(b)
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "festival", "assets", "tree.pack"))
    with open(out, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT tree.pack", round(os.path.getsize(out) / 1e6, 2), "MB")
