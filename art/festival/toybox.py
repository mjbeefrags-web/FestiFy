"""Puts a toy together (toy.py makes the pieces), paints it, bakes the paint and sends it to Festi.

    FESTI_BODY=…/human_base_meshes_bundle.blend  blender -b --factory-startup -P build.py -- toy rodeo mind

What Festi gets: a mesh of some fifty thousand triangles on the same bones as everybody, and three pictures of 2048: its colour, which way
every speck of its surface looks, and how shiny, how sheltered and how metallic it is there. All three are baked from a mesh forty times heavier."""
import gzip
import json
import math
import os
import struct
import bmesh
import bpy
import numpy as np
from mathutils import Vector
import people as P
import rig as R
import toy as T

V = Vector; HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, "textures")
TOYS = {"rodeo": dict(lids=25, hands={"L": "easy", "R": "fist"}, coat=True, seed=5, skin=(.110, .050, .029), eye="eye", face="face", cuts=("wrist", "neck")),
        "mind": dict(lids=5, hands={"L": "fist", "R": "fist"}, coat=False, seed=8, skin=(.082, .035, .021), eye="eye_mind", face="face_mind", cuts=("shoulder", "elbow", "wrist", "neck", "ribs"))}
DYE = {P.BRAID: (.010, .0065, .0055), P.STUD: (.60, .60, .64), P.METAL: (.30, .30, .32), P.BOTTLE: (.10, .32, .15), P.LEATHER: (.012, .012, .014), P.WHITE: (.62, .61, .58), P.SKIN: (.110, .050, .029)}


# ------------------------------------------------------------------ the pieces

def cutlines(co, which):
    """How far each point is from the nearest place where two parts of the toy meet (metres, never less than nought)."""
    s, u, off = T.along(co); far = np.where(u < 1, u * R.SH, R.SH + (u - 1) * R.EL); arm = (abs(co[:, 0]) > .15) & (off < .13); d = np.full(len(co), 1.0)
    if "elbow" in which: d = np.where(arm, np.minimum(d, abs(far - R.SH - .004 - .012 * np.cos(np.arctan2(co[:, 1], off)))), d)
    if "wrist" in which: d = np.where(arm, np.minimum(d, abs(far - R.SH - R.EL + .012)), d)
    if "shoulder" in which:                                                                                           # a ball in a socket: the cut leans in under the arm
        n = np.c_[s * .93, np.zeros(len(s)), np.full(len(s), .20)]; n /= np.linalg.norm(n, axis=1)[:, None]; c = np.c_[s * .172, np.zeros(len(s)), np.full(len(s), 1.40)]; q = abs(((co - c) * n).sum(1)); d = np.where((co[:, 2] > 1.24) & (abs(co[:, 0]) > .10) & (abs(co[:, 0]) < .26), np.minimum(d, q), d)
    if "neck" in which: d = np.where((abs(co[:, 0]) < .10) & (co[:, 2] > 1.47) & (co[:, 2] < 1.60), np.minimum(d, abs(co[:, 2] - 1.522 - .30 * co[:, 1])), d)
    if "ribs" in which: d = np.where(~arm & (abs(co[:, 0]) < .22), np.minimum(d, abs(co[:, 2] - 1.180 + .012 * np.cos(co[:, 0] * 18))), d)
    return d


def shoes():
    """Fat trainers with laces: (soles, uppers, laces)."""
    uppers, soles, laces = [], [], []
    for s in (1, -1):
        x = s * .096; X = lambda dx: x + s * dx
        a = P.tube([((X(0), .022, .132), .050, .058), ((X(0), .022, .105), .053, .066), ((X(0), .012, .068), .056, .084)], 28); b = P.tube([((X(0), .098, .056), .034, .034), ((X(0), .074, .062), .047, .050), ((X(0), -.02, .070), .052, .060), ((X(.003), -.105, .058), .058, .046), ((X(.004), -.172, .048), .052, .035), ((X(.003), -.212, .042), .030, .022)], 28, up=(0, 0, 1))
        up = P.fuse(P.join([a, b], "upper"), .006, 5); bm = bmesh.new(); bm.from_mesh(up.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .118 + .10 * max(0, v.co.y - .02) or v.co.z < .020], context="VERTS"); bm.to_mesh(up.data); bm.free(); uppers.append(up)
        line = [((X(0), .108, .018), .034, .019, 3.2), ((X(0), .088, .018), .050, .020, 3.2), ((X(0), .03, .018), .057, .020, 3.2), ((X(0), -.05, .018), .055, .019, 3.2), ((X(.003), -.12, .018), .064, .019, 3.2), ((X(.004), -.180, .019), .058, .018, 3.2), ((X(.003), -.216, .022), .040, .015, 3.2), ((X(.003), -.230, .025), .020, .010, 3)]; soles.append(P.tube(line, 32, up=(0, 0, 1)))
        hit = T.tree(up)
        for k in range(5):
            y = -.050 - .021 * k; pts = []
            for q in np.linspace(-1, 1, 7): h = hit.ray_cast(V((X(.002 + q * (.026 - .001 * k)), y - .006 * abs(q), .3)), V((0, 0, -1))); pts.append((h[0] if h[0] else V((X(q * .03), y, .1))) + V((0, 0, .0030)))
            laces.append(P.tube([(p, .0042, .0026) for p in pts], 6, up=(0, 0, 1)))
    return P.join(soles, "soles"), P.join(uppers, "uppers"), P.join(laces, "laces")


def loops_(waist):
    """Belt loops, and a row of stitches' worth of fly."""
    hit = T.tree(waist); out = []
    for a in (-2.6, -1.75, -.62, .62, 1.75, 2.6):
        d = V((math.sin(a), -math.cos(a), 0)); rows = []
        for z in (.925, .945, .965, .985): h = hit.ray_cast(V((0, .005, z)) + d * .5, -d); w = V((d.y, -d.x, 0)); c = h[0] + d * .006; rows.append([c - w * .0065, c + w * .0065])
        out.append(T.sheet(rows, .004, "loop"))
    return P.join(out, "loops")


def keep_faces(ob, f):
    co = T.arr(ob); k = f(co); bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[x for x in bm.faces if not any(k[v.index] for v in x.verts)], context="FACES"); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"); bm.to_mesh(ob.data); bm.free()


def twin(ob, name): o = ob.copy(); o.data = ob.data.copy(); o.name = o.data.name = name; bpy.context.scene.collection.objects.link(o); return o


def finer(ob, levels, name): o = twin(ob, name); T.divide(o, levels) if levels else None; o.data.shade_smooth(); return o


def limit(ob):
    """The cage with every corner moved to where the finished surface is."""
    n = len(ob.data.vertices); fine = T.solid(ob, 2); co = T.arr(fine)[:n].copy(); P.drop(fine); lo = twin(ob, "body"); lo.modifiers.clear(); T.put(lo, co); return lo


def dressed(name):
    """[(name, light mesh, heavy mesh or None if it is its own, kind of paint, material number, what it bends with)]"""
    o = TOYS[name]; ob, eyes, er = T.base(o["hands"], o["lids"], lean=.4 if o["coat"] else -.6, cut=.35 if o["coat"] else 1.0, slim=0.0 if o["coat"] else 1.0); whole = limit(ob); m = ob.modifiers[0]; fine = T.solid(ob, 3); fine.name = "fine"; parts = []
    d = cutlines(T.arr(fine), o["cuts"]); T.fold(fine, -.0042 * (1 - T.smooth(.0008, .0062, d))); T.attr(fine, "cut", d); fine.data.shade_smooth(); low = twin(whole, "body.low"); skull = T.solid(ob, 1)
    if o["coat"]:
        so = T.solid(ob, 0); j, t = T.folded(ob, so); P.drop(so)
    else:
        so = T.solid(ob, 0); t = T.trousers(ob); T.divide(t, 1); j = None
        T.crumple([(t, lambda co: np.maximum.reduce([.95 * T.smooth(.965, .985, co[:, 2]), .6 * T.smooth(.095, .075, co[:, 2]), .10 * np.ones(len(co))]), lambda co: np.c_[co[:, :2], co[:, 2] - .150 * (.90 - co[:, 2]).clip(0, None)], 1.8)], so); P.drop(so)
    def shown(co):
        s, u, off = T.along(co); hand = (abs(co[:, 0]) > .3) & (u > 1.80); up = co[:, 2] > 1.452
        if not o["coat"]: return (co[:, 2] > .955)
        g = np.array([T.gap(z) for z in co[:, 2]]); return hand | ((abs(co[:, 0]) < .16) & (up | ((co[:, 1] < 0) & (abs(co[:, 0]) < g + .022) & (co[:, 2] > .955))))
    keep_faces(low, shown); parts.append(("body", low, fine, "skin", P.SKIN, whole))
    legs = finer(t, 2, "legs.high"); T.crease_trousers(legs); T.crease_trousers(t); parts.append(("legs", t, legs, "denim", P.LEGS, whole)); parts.append(("loops", loops_(t), None, "denim", P.LEGS, whole))
    band = T.waistband(whole); bandhi = finer(band, 3, "band.high"); parts.append(("band", band, bandhi, "band", P.WHITE, whole))
    if j:
        coat = finer(j, 2, "coat.high"); T.crease_jacket(coat); T.crease_jacket(j)
        m = j.modifiers.new("t", "SOLIDIFY"); parts.append(("coat", j, coat, "leather", P.LEATHER, whole)); j.modifiers.clear()
        for q, mat in T.hardware(coat): parts.append((q.name, q, finer(q, 2, q.name + ".high") if q.name == "sewn" else None, {"sewn": "leather", "studs": "own", "zips": "own", "edges": "chipped"}[q.name], mat, j))
        n = T.necklace(whole); parts.append(("necklace", n, None, "own", P.STUD, "chest"))
    b = T.braids(skull, o["seed"], .95 if o["coat"] else 1.05); parts.append(("braids", b, None, "own", P.BRAID, "head")); P.drop(skull)
    soles, uppers, laces = shoes(); parts += [("soles", soles, finer(soles, 1, "soles.high"), "rubber", P.SHOES, whole), ("uppers", uppers, None, "canvas", P.SHOES, whole), ("laces", laces, None, "rubber", P.SHOES, whole)]
    for e in eyes: q = P.ball(e, (er * .985,) * 3, 28); parts.append(("eye", q, None, "eye", P.SKIN, "head"))
    for n_, lo, hi, *_ in parts: lo.data.shade_smooth()
    P.drop(ob); return parts, [tuple(e) for e in eyes], er


def bound(parts, rig):
    for n, lo, hi, kind, mat, src in parts:
        if isinstance(src, str): P.skin(lo, rig, rigid=src)
        elif n != "body": P.skin(lo, rig, src); P.soften(lo, {"coat": 6, "legs": 8, "band": 6}.get(n, 0)) if n in ("coat", "legs", "band") else None
        P.paint(lo, mat)


# ------------------------------------------------------------------ paint: every kind gives back its colour, how rough, how metallic, and a height

class Nodes:
    """Short words for Blender's shader nodes."""
    def __init__(s, mat): mat.use_nodes = True; s.t = mat.node_tree; s.t.nodes.clear()
    def new(s, kind, **k):
        n = s.t.nodes.new("ShaderNode" + kind); [setattr(n, a, v) for a, v in k.items()]; return n
    def set(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == "RGBA": sock.default_value = (*v, 1)
        else: sock.default_value = v
    def math(s, op, a, b=0.0, c=0.0, clamp=False): n = s.new("Math", operation=op, use_clamp=clamp); [s.set(n.inputs[i], v) for i, v in enumerate((a, b, c))]; return n.outputs[0]
    def ramp(s, v, a, b): n = s.new("MapRange", interpolation_type="SMOOTHSTEP"); [s.set(n.inputs[i], x) for i, x in enumerate((v, a, b, 0.0, 1.0))]; return n.outputs[0]
    def mix(s, k, a, b): n = s.new("Mix", data_type="RGBA"); s.set(n.inputs[0], k); s.set(n.inputs[6], a); s.set(n.inputs[7], b); return n.outputs[2]
    def times(s, a, b): n = s.new("Mix", data_type="RGBA", blend_type="MULTIPLY"); s.set(n.inputs[0], 1.0); s.set(n.inputs[6], a); s.set(n.inputs[7], b); return n.outputs[2]
    def grey(s, v): n = s.new("CombineColor"); [s.set(i, v) for i in n.inputs[:3]]; return n.outputs[0]
    def rest(s): return s.new("Attribute", attribute_name="rest").outputs[1]
    def noise(s, scale, detail=4, rough=.55, warp=0.0): n = s.new("TexNoise"); s.set(n.inputs["Vector"], s.rest()); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough; n.inputs["Distortion"].default_value = warp; return n.outputs[0]
    def cells(s, scale, edge=True): n = s.new("TexVoronoi", feature="DISTANCE_TO_EDGE" if edge else "F1"); s.set(n.inputs["Vector"], s.rest()); n.inputs["Scale"].default_value = scale; return n.outputs[0]
    def attr(s, name): return s.new("Attribute", attribute_name=name).outputs[2]
    def picture(s, file, layer):
        i = s.new("TexImage", image=bpy.data.images.load(os.path.join(ART, f"toy_{file}.png"), check_existing=True), extension="CLIP", interpolation="Cubic"); s.set(i.inputs[0], s.new("UVMap", uv_map=layer).outputs[0]); return i.outputs[0], i.outputs[1]
    def worn(s): g = s.new("NewGeometry"); return g.outputs["Pointiness"]
    def over(s, c, pic, much=1.0): return s.mix(s.math("MULTIPLY", pic[1], much), c, pic[0])


def skin_(n, o):
    big, fine = n.noise(14), n.noise(160, 3); c = n.mix(n.ramp(big, .30, .72), tuple(x * .84 for x in o["skin"]), tuple(x * 1.16 for x in o["skin"])); c = n.mix(n.math("MULTIPLY", n.ramp(fine, .45, .8), .16), c, tuple(x * .6 for x in o["skin"]))
    face = n.picture(o["face"], "front"); c = n.over(c, face)
    for f, l in (("arm_L", "armL"), ("arm_R", "armR"), ("chest", "frontal")): c = n.over(c, n.picture(f, l), .92)
    cut = n.attr("cut"); line = n.math("SUBTRACT", 1.0, n.ramp(cut, .0006, .0021)); c = n.mix(line, c, (.004, .002, .002)); lip = n.ramp(cut, .0016, .0040)
    h = n.math("ADD", n.math("MULTIPLY", n.noise(420, 2), .00010), n.math("MULTIPLY", lip, .0012)); return c, n.math("ADD", n.math("ADD", .20, n.math("MULTIPLY", n.noise(30), .16)), n.math("MULTIPLY", face[1], .10)), 0.0, h


def leather(n, o):
    wear = n.math("MULTIPLY", n.ramp(n.worn(), .515, .60), n.ramp(n.noise(26, 6), .40, .62)); c = n.mix(n.noise(9), (.0060, .0060, .0072), (.0130, .0125, .0140)); c = n.mix(n.math("MULTIPLY", wear, .55), c, (.075, .062, .052)); w = 0.0
    for f, l in (("sleeve_L", "armL"), ("sleeve_R", "armR"), ("back", "back")): p = n.picture(f, l); k = n.math("MULTIPLY", p[1], n.ramp(n.noise(70, 5), .33, .43)); c = n.mix(k, c, p[0]); w = n.math("ADD", w, k)
    grainy = n.math("MULTIPLY", n.ramp(n.cells(260), 0.0, .22), .00032); crack = n.math("MULTIPLY", n.ramp(n.cells(64), 0.0, .05), .00022); h = n.math("ADD", n.math("ADD", grainy, crack), n.math("MULTIPLY", w, .0005))
    return c, n.math("ADD", n.math("ADD", .24, n.math("MULTIPLY", n.noise(22, 5), .20)), n.math("MULTIPLY", w, .20)), 0.0, h


def denim(n, o):
    wear = n.math("MULTIPLY", n.ramp(n.worn(), .51, .60), n.ramp(n.noise(18, 6), .34, .66)); c = n.mix(n.noise(11), (.0085, .0088, .0110), (.0170, .0172, .0205)); c = n.mix(n.math("MULTIPLY", wear, .55), c, (.060, .060, .066)); seam = n.attr("seam"); line = n.math("SUBTRACT", 1.0, n.ramp(seam, .0010, .0030)); st = n.math("SUBTRACT", 1.0, n.ramp(n.math("ABSOLUTE", n.math("SUBTRACT", seam, .0062)), .0004, .0013))
    c = n.mix(n.math("MULTIPLY", st, .5), c, (.10, .095, .085)); c = n.mix(line, c, (.003, .003, .004))
    return c, n.math("ADD", .46, n.math("MULTIPLY", n.noise(40), .22)), 0.0, n.math("ADD", n.math("MULTIPLY", n.noise(700, 2), .00022), n.math("MULTIPLY", n.math("SUBTRACT", 1.0, line), .0016))


def chipped(n, o):
    k = n.ramp(n.noise(95, 6, .62), .385, .43); return n.mix(k, (.010, .010, .011), n.mix(n.noise(30), (.60, .57, .49), (.76, .74, .67))), n.math("ADD", .30, n.math("MULTIPLY", k, .20)), 0.0, n.math("MULTIPLY", k, .0008)


def band(n, o):
    p = n.picture("band", "round"); c = n.over(n.mix(n.noise(24), (.56, .55, .52), (.72, .71, .68)), p, .85); ribs = n.new("TexWave", wave_type="BANDS", bands_direction="Z"); n.set(ribs.inputs[0], n.rest()); ribs.inputs["Scale"].default_value = 95; return c, .62, 0.0, n.math("MULTIPLY", ribs.outputs[1], .0006)


def rubber(n, o): d = n.ramp(n.noise(34, 6), .40, .70); return n.mix(d, (.66, .65, .61), (.30, .28, .25)), .48, 0.0, n.math("MULTIPLY", n.noise(260, 2), .0002)
def canvas(n, o): d = n.ramp(n.noise(26, 6), .45, .75); return n.mix(d, (.016, .016, .018), (.055, .050, .046)), n.math("ADD", .30, n.math("MULTIPLY", d, .3)), 0.0, n.math("MULTIPLY", n.ramp(n.cells(300), 0, .2), .0003)
def eye(n, o): p = n.picture(o["eye"], "ball"); return p[0], .05, 0.0, 0.0


KINDS = {"skin": skin_, "leather": leather, "denim": denim, "chipped": chipped, "band": band, "rubber": rubber, "canvas": canvas, "eye": eye}


def layers(ob, name, eyes=(), er=.0154):
    """Ways of laying a picture on something: seen from the front, round an arm, round the waist."""
    me = ob.data; co = T.arr(ob); n = len(me.loops); li = np.empty(n, int); me.loops.foreach_get("vertex_index", li); a = me.attributes.get("rest") or me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); a.data.foreach_set("vector", co.astype(np.float32).ravel()); no = T.normals(ob); out = np.full((n, 2), -9.0)
    def lay(layer, u, v, ok):
        uv = np.c_[u, v][li].astype(float); uv[~ok[li]] = -9; l = me.uv_layers.get(layer) or me.uv_layers.new(name=layer); l.data.foreach_set("uv", uv.ravel())
    x, y, z = co.T; s, u, off = T.along(co); far = np.where(u < 1, u * R.SH, R.SH + (u - 1) * R.EL)
    if name in ("skin", "leather"):
        for side, l in ((1, "armL"), (-1, "armR")): up = (co - np.c_[side * .19 + 0 * x, 0 * x, 1.435 + 0 * x]) @ np.array([side * R.A, 0, R.A]); ang = np.arctan2(co[:, 1], up); lay(l, .5 + ang / math.tau, 1 - (far - .01) / (R.SH + R.EL - .02), (s == side) & (abs(x) > (.13 if name == "skin" else .22)) & (off < .13) & (far > -.02))
    if name == "skin": lay("front", x / .22 + .5, (z - 1.555) / .22, (z > 1.55) & (no[:, 1] < -.05)); lay("frontal", x / .44 + .5, (z - 1.0) / .44, (no[:, 1] < -.10) & (z < 1.45) & (abs(x) < .20) & (off > .0))
    if name == "leather": lay("back", .5 - x / .27, (z - 1.150) / .207, (no[:, 1] > .25) & (abs(x) < .15))
    if name == "band": lay("round", (.5 + np.arctan2(x, -y) / math.tau) , (z - .985) / .043, np.ones(len(co), bool))
    if name == "eye": e = min(eyes, key=lambda e: abs(e[0] - x.mean())); lay("ball", .5 + (x - e[0]) / er * .52, .5 + (z - e[2]) / er * .52, y < e[1])
    if name == "denim": T.attr(ob, "seam", np.where(z > .86, np.where(no[:, 1] < 0, abs(x), 1), np.minimum(abs(y - .006), 1)) + np.where((z < .86) & (abs(x) < .092), 1, 0))


def material(kind, o):
    m = bpy.data.materials.new(kind); n = Nodes(m); c, rough, metal, h = KINDS[kind](n, o); bump = n.new("Bump"); bump.inputs["Strength"].default_value = 1.0; bump.inputs["Distance"].default_value = 1.0; n.set(bump.inputs["Height"], h); nor = bump.outputs[0]; ao = n.new("AmbientOcclusion", samples=24); ao.inputs["Distance"].default_value = .07; n.set(ao.inputs["Normal"], nor)
    near = n.new("AmbientOcclusion", samples=16); near.inputs["Distance"].default_value = .012
    out = n.new("OutputMaterial"); em = n.new("Emission"); n.set(out.inputs[0], em.outputs[0]); half = n.new("VectorMath", operation="MULTIPLY_ADD"); n.set(half.inputs[0], nor); half.inputs[1].default_value = (.5, .5, .5); half.inputs[2].default_value = (.5, .5, .5)
    dirt = n.math("ADD", .45, n.math("MULTIPLY", n.ramp(near.outputs[1], .25, .85), .55)); pack = n.new("CombineColor"); n.set(pack.inputs[0], rough); n.set(pack.inputs[1], ao.outputs[1]); n.set(pack.inputs[2], metal)
    m["passes"] = 1; m.node_tree["em"] = em.name; return m, {"colour": n.times(c, n.grey(dirt)), "normal": half.outputs[0], "gloss": pack.outputs[0]}, em


# ------------------------------------------------------------------ one sheet for all of him

WEIGHT = {"body": 1.0, "coat": 1.0, "legs": .72, "loops": .8, "band": 1.1, "sewn": 1.35, "edges": 1.2, "soles": .7, "uppers": .7, "laces": .7, "eye": 3.2}


def unwrap(parts, name):
    """Every light mesh gets a place on one square; faces get far more of it than trousers."""
    for n, lo, hi, kind, *_ in parts:
        me = lo.data
        if kind == "own": [me.uv_layers.remove(l) for l in list(me.uv_layers)]; me.uv_layers.new(name="atlas").data.foreach_set("uv", np.zeros(len(me.loops) * 2)); continue
        if n in ("sewn", "edges", "loops", "soles", "uppers", "laces", "eye", "band") or not me.uv_layers:
            [me.uv_layers.remove(l) for l in list(me.uv_layers)]; me.uv_layers.new(name="atlas"); P.pick(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.0); bpy.ops.object.mode_set(mode="OBJECT")
        else: keep = me.uv_layers[0]; keep.name = "atlas"; [me.uv_layers.remove(l) for l in list(me.uv_layers) if l.name != "atlas"]
        n_ = len(me.loops); uv = np.empty(n_ * 2); me.uv_layers["atlas"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); co = T.arr(lo); up = list(range(len(me.polygons))); key = {}
        def root(i):
            while up[i] != i: up[i] = up[up[i]]; i = up[i]
            return i
        for p in me.polygons:
            for l in p.loop_indices:
                k = (me.loops[l].vertex_index, round(uv[l, 0], 5), round(uv[l, 1], 5)); q = key.setdefault(k, p.index); a, b = root(p.index), root(q); up[a] = b
        isles = {}
        for p in me.polygons: isles.setdefault(root(p.index), []).append(p)
        for ps in isles.values():
            ls = [l for p in ps for l in p.loop_indices]; flat = 0.0
            for p in ps: q = uv[list(p.loop_indices)]; flat += abs(np.dot(q[:, 0], np.roll(q[:, 1], -1)) - np.dot(q[:, 1], np.roll(q[:, 0], -1))) / 2
            at = sum((p.center * p.area for p in ps), V()) / max(1e-12, sum(p.area for p in ps)); w = WEIGHT.get(n, 1.0); w = 2.9 if n == "body" and at.z > 1.5 else 1.45 if n == "body" and abs(at.x) > .42 else w
            k = math.sqrt(sum(p.area for p in ps) / max(flat, 1e-12)) * w; c = uv[ls].mean(0); uv[ls] = (uv[ls] - c) * k + c
        me.uv_layers["atlas"].data.foreach_set("uv", uv.ravel())
    P.pick(*[p[1] for p in parts if p[3] != "own"])
    for p in parts: p[1].data.uv_layers.active = p[1].data.uv_layers["atlas"]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=.0022, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")


def gpu(samples):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences
    for k in ("OPTIX", "CUDA"):
        try: p.compute_device_type = k; p.get_devices(); break
        except TypeError: continue
    for d in p.devices: d.use = d.type != "CPU"
    sc.cycles.device = "GPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = False


def bake(parts, name, size, eyes, er):
    """Three square pictures, as arrays: colour (light, not paint numbers), normal and gloss."""
    o = TOYS[name]; gpu(8); mats, sc = {}, bpy.context.scene; live = [p for p in parts if p[3] != "own"]; img = {k: bpy.data.images.new(k, size, size, alpha=True, float_buffer=True, is_data=True) for k in ("colour", "normal", "gloss")}
    for im in img.values(): im.pixels.foreach_set(np.zeros(size * size * 4, np.float32))   # nothing painted yet: see-through, so that spread() can tell
    for n, lo, hi, kind, *_ in live:
        layers(hi or lo, kind, eyes, er)
        if kind not in mats: mats[kind] = material(kind, o)
        for q in {hi or lo}: q.data.materials.clear(); q.data.materials.append(mats[kind][0])
        if hi: t = bpy.data.materials.new("target"); t.use_nodes = True; lo.data.materials.clear(); lo.data.materials.append(t); lo.visible_shadow = lo.visible_diffuse = lo.visible_glossy = False
        lo.data.uv_layers.active = lo.data.uv_layers["atlas"]
    for o_ in bpy.data.objects: o_.hide_render = o_.name not in {q.name for p in parts for q in (p[1], p[2]) if q}
    b = sc.render.bake; b.use_clear = False; b.margin = 0; b.cage_extrusion = .006; b.max_ray_distance = .016
    for what, im in img.items():
        sc.cycles.samples = 24 if what == "gloss" else 6
        for m, ways, em in mats.values(): m.node_tree.links.new(ways[what], em.inputs[0])
        for n, lo, hi, kind, *_ in live:
            m = lo.data.materials[0]; t = m.node_tree.nodes.get("bake") or m.node_tree.nodes.new("ShaderNodeTexImage"); t.name = "bake"; t.image = im; m.node_tree.nodes.active = t; P.pick(*([hi, lo] if hi else [lo])); bpy.context.view_layer.objects.active = lo
            bpy.ops.object.bake(type="EMIT", use_selected_to_active=bool(hi), cage_extrusion=.006, max_ray_distance=.016)
    out = {}
    for k, im in img.items(): a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); out[k] = a.reshape(size, size, 4)[::-1]
    return out


def spread(raw, rounds):
    """Let the colour run a little way over the edge of every piece, so that no seam shows from far off."""
    full = raw["colour"][..., 3] > .5; sums = {k: np.where(full[..., None], a, 0).astype(np.float32) for k, a in raw.items()}
    for _ in range(rounds):
        near = np.zeros(full.shape, np.float32); add = {k: np.zeros_like(a) for k, a in sums.items()}
        for ax, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
            f = np.roll(full, by, ax); near += f
            for k, a in sums.items(): add[k] += np.roll(a, by, ax) * f[..., None]
        new = ~full & (near > 0)
        for k, a in sums.items(): a[new] = (add[k][new] / near[new][:, None])
        full = full | new
    return sums


def small(a, by): h, w, c = a.shape; return a.reshape(h // by, by, w // by, by, c).mean((1, 3)) if by > 1 else a


def finish(raw, by):
    """Down to size, and as the web wants it: colour as paint, up as up."""
    on = (raw["colour"][..., 3:] > .5).astype(np.float32); part = small(on, by); raw = {k: np.concatenate([small(a[..., :3] * on, by) / np.maximum(part, 1e-6), (part > 0).astype(np.float32)], -1) for k, a in raw.items()}
    raw = spread(raw, 20); by = 1; c = raw["colour"][..., :3].clip(0, 1); c = np.where(c < .0031308, c * 12.92, 1.055 * np.power(c.clip(1e-6, 1), 1 / 2.4) - .055)
    n = small(raw["normal"][..., :3], by) * 2 - 1; n = np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1); long = np.linalg.norm(n, axis=-1, keepdims=True); n = np.where(long > .1, n / np.maximum(long, 1e-6), 0); g = small(raw["gloss"][..., :3], by).clip(0, 1); q = lambda a: np.rint(a * 255).astype(np.uint8); return q(c), q(n * .5 + .5), q(g)


def save(a, path):
    im = bpy.data.images.new("out", a.shape[1], a.shape[0], alpha=False, is_data=True); im.pixels.foreach_set(np.concatenate([a[::-1].astype(np.float32) / 255, np.ones((*a.shape[:2], 1), np.float32)], -1).ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)


# ------------------------------------------------------------------ out to Festi

FLAG = {"own": 0, "eye": 2}   # 0: shaded like everybody else, by its material number; 1: from the sheet; 2: from the sheet, and it can light up


def corners(ob):
    """Festi wants one corner, one place on the sheet: a corner on a seam becomes two."""
    me = ob.data; me.calc_loop_triangles(); tl = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("loops", tl); li = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", li); uv = np.empty(len(me.loops) * 2); me.uv_layers["atlas"].data.foreach_get("uv", uv); q = np.rint(uv.reshape(-1, 2).clip(0, 1) * 65535).astype(np.int64)
    key = li[tl] * (1 << 32) + q[tl, 0] * (1 << 16) + q[tl, 1]; _, first, index = np.unique(key, return_index=True, return_inverse=True); return li[tl][first], q[tl][first].astype(np.uint16), index.ravel()


def send(name, out, by=int(os.environ.get("FESTI_FINE", 2)), sheets=os.environ.get("FESTI_SHEETS", "1") == "1", size=2048):
    """by: how many times finer than the finished pictures to bake (FESTI_FINE=1 for a quick look, about four minutes)."""
    import cast as C
    rig = R.armature("Rig"); parts, eyes, er = dressed(name); print("MADE", name); bound(parts, rig); unwrap(parts, name); print("LAID OUT"); os.makedirs(out, exist_ok=True)
    if sheets:
        for k, a in zip(("colour", "normal", "gloss"), finish(bake(parts, name, size * by, eyes, er), by)):
            im = bpy.data.images.new("out", a.shape[1], a.shape[0], alpha=False, is_data=True); im.pixels.foreach_set(np.concatenate([a[::-1].astype(np.float32) / 255, np.ones((*a.shape[:2], 1), np.float32)], -1).ravel()); im.file_format = "WEBP"; im.save(filepath=os.path.join(out, f"{name}.{k}.webp"), quality={"colour": 90, "normal": 93, "gloss": 88}[k]); bpy.data.images.remove(im)
        print("BAKED")
    props = P.props(); grip = P.L(-1, 2) + V((-P.S, 0, -P.S)) * .068
    for ob, _ in props:   # a mic for this face: smaller, and nearer the fist, so that the mouth shows
        if int(round(ob.data.attributes["mat"].data[0].value)) == P.METAL:
            for q in ob.data.vertices: q.co = grip + (q.co - grip) * .74
    held = [(o, m) for o, b in props for m in [int(round(o.data.attributes["mat"].data[0].value))] if m in (P.METAL, P.BOTTLE) or P.drop(o)]
    blobs, total, dye = [], 0, {**P.PREVIEW, **DYE, P.SKIN: TOYS[name]["skin"]}; e = eyes[0]; head = {"scale": C.SCALE, "eye": [round(abs(e[0]), 5), round(e[2], 5), round(-e[1], 5), round(er, 5)], "dye": [round(c, 4) for m in range(27) for c in dye.get(m, (.02, .02, .02))], "meshes": {}}
    for k, share in enumerate((1.0, .30)):
        bits = []
        for n, lo, hi, kind, mat, src in parts:
            o = twin(lo, n + ".out"); o.modifiers.clear(); o.data.materials.clear(); T.attr(o, "flag", np.full(len(o.data.vertices), FLAG.get(kind, 1.0))); T.attr(o, "run", T_run(o))
            if k and len(o.data.polygons) > 60: m = o.modifiers.new("d", "DECIMATE"); m.ratio = share * (.55 if n in ("studs", "braids") else 1); m.use_collapse_triangulate = True; P.apply(o)
            if kind == "own": plain(o)
            bits.append(o)
        for h, m in held:
            o = P.thin(h, 220 if k == 0 else 90, "held"); P.paint(o, m); P.skin(o, rig, rigid="hand.R"); T.attr(o, "flag", np.zeros(len(o.data.vertices))); T.attr(o, "run", np.zeros(len(o.data.vertices))); plain(o); bits.append(o)
        o = P.join(bits, f"{name}.{k}"); o.data.shade_smooth(); P.daylight(o, 28); d = C.packed(o); at, uv, index = corners(o); assert len(at) < 65536, len(at)
        d["paint"][:, 2] = np.rint(C.value(o, "flag")); d["paint"][:, 3] = np.rint((C.value(o, "run") / .32).clip(0, 1) * 255); d = {n: v[at] for n, v in d.items() if n != "index"} | {"uv": uv, "index": index.astype(np.uint16)}
        m = head["meshes"][str(k)] = {"vertices": len(at), "indices": len(index)}
        for key, v in d.items(): b = v.tobytes(); m[key] = total; b += b"\0" * (-len(b) % 4); blobs.append(b); total += len(b)
        P.drop(o)
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); file = os.path.join(out, name + ".pack")
    with open(file, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT", name, [(m["vertices"], m["indices"] // 3) for m in head["meshes"].values()], round(os.path.getsize(file) / 1e3), "KB")


def plain(o):
    """No picture to look up; a plait uses the room to say where on the head it is rooted."""
    me = o.data; at = np.zeros((len(me.loops), 2), np.float32); li = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", li)
    for k, n in enumerate(("ru", "rv")):
        a = me.attributes.get(n)
        if a: v = np.empty(len(me.vertices), np.float32); a.data.foreach_get("value", v); at[:, k] = v[li]
    [me.uv_layers.remove(l) for l in list(me.uv_layers)]; me.uv_layers.new(name="atlas").data.foreach_set("uv", at.ravel())


def T_run(o): a = o.data.attributes.get("run"); v = np.zeros(len(o.data.vertices)); a.data.foreach_get("value", v) if a else None; return v
