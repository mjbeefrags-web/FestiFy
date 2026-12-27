"""The things in the chaos bag: a rubber duck, a flying saucer, a moon with a face, a bottle, the stars that go round a head, a beach ball, a wet floor sign, a whale and a paper lantern.
Metres, except the moon, which is one across the middle to the edge. x right, z up, -y is the way each of them faces.

    blender -b --factory-startup -P build.py -- props"""
import gzip, json, math, os, struct
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
import people as P

# what each number is painted: red, green, blue, and how much it shines by itself
PAINT = [(1.0, .52, .0, .05), (1.0, .10, .0, .04), (.004, .004, .005, 0), (.92, .92, .88, .06), (.24, .28, .36, 0), (.02, 1.0, .33, .30), (.92, .80, .52, .30), (.55, .44, .26, .20), (.85, .22, .16, .25), (.07, .004, .008, .10),
         (.05, .30, .09, .10), (1.0, .72, .04, .9), (.95, .05, .04, .05), (.02, .16, .85, .05), (.95, .80, .02, .10), (.020, .075, .23, .10), (.30, .62, .85, .12), (.35, .95, 1.0, 1.6), (1.0, .30, .05, 1.1), (1.0, .72, .22, 2.4), (.10, .035, .01, 0)]
(YELLOW, ORANGE, BLACK, WHITE, STEEL, DOME, MOON, CRATER, CHEEK, THROAT, GLASS, GOLD, RED, BLUE, SIGN, WHALE, BELLY, GLOW, PAPER, FLAME, FRAME) = range(len(PAINT))
V = lambda *a: Vector(a)


def b(at, r, mat, seg=24, rot=(0, 0, 0)): o = P.ball(V(*at), r if isinstance(r, tuple) else (r, r, r), seg, rot=rot); P.paint(o, mat); return o
def t(rings, mat, seg=24, up=(0, 1, 0)): o = P.tube([(V(*c), *(r if isinstance(r, tuple) else (r, r))) for c, r in rings], seg, up=up); P.paint(o, mat); return o
def smooth(o): o.data.shade_smooth(); return o


def made(name, parts, sharp=False):
    o = P.join(parts, name); P.fix_normals(o); (o.data.shade_flat if sharp else o.data.shade_smooth)(); return o


def spun(profile, mat, seg=48):
    """A line of (radius, height), taken once round."""
    vs, fs = [], []
    for r, z in profile: vs += [(r * math.cos(a), r * math.sin(a), z) for a in (math.tau * i / seg for i in range(seg))]
    for j in range(len(profile) - 1): fs += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    o = P.mesh("spun", vs, fs); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(o.data); bm.free(); P.paint(o, mat); return o


def duck():
    """Fused out of balls, so the neck and the tail grow out of him, and then a beak and two eyes that don't look at the same thing."""
    skin = P.fuse(P.join([P.ball(V(0, .05, .78), (1.0, 1.35, .80), 40), P.ball(V(0, 1.22, 1.12), (.40, .60, .34), 24, rot=(.75, 0, 0)), P.ball(V(0, 1.52, 1.42), (.20, .28, .16), 18, rot=(.9, 0, 0)), P.ball(V(0, -.66, 1.46), (.56, .54, .52), 28), P.ball(V(0, -.74, 2.02), (.74, .72, .70), 36)]
        + [P.ball(V(s * .93, .16, .98), (.20, .84, .42), 24, rot=(.24, 0, s * .10)) for s in (-1, 1)] + [P.ball(V(0, -.55, 2.72), (.09, .16, .15), 12, rot=(-.7, 0, 0))], "skin"), .045, 8); P.paint(skin, YELLOW)
    bill = P.fuse(P.join([P.ball(V(0, -1.52, 1.98), (.35, .42, .085), 24, rot=(-.10, 0, 0)), P.ball(V(0, -1.44, 1.84), (.28, .30, .07), 24, rot=(.22, 0, 0)), P.ball(V(0, -1.28, 1.92), (.30, .24, .17), 24)], "bill"), .022, 5); P.paint(bill, ORANGE)
    eyes = [b((s * .30, -1.29, 2.22), (.21, .13, .25), WHITE, 22, rot=(0, 0, s * .35)) for s in (-1, 1)] + [b((-.25, -1.42, 2.27), (.095, .05, .115), BLACK, 16), b((.37, -1.395, 2.17), (.095, .05, .115), BLACK, 16)] + [b((-.22, -1.465, 2.32), .03, WHITE, 10), b((.40, -1.44, 2.22), .03, WHITE, 10)]
    return made("duck", [P.thin(skin, 5200, "skin.lo"), P.thin(bill, 900, "bill.lo")] + eyes)


def ship():
    hull = spun([(0, -.55), (.9, -.54), (1.35, -.46), (1.5, -.40), (1.55, -.32), (3.3, -.06), (3.85, .02), (4.1, .10), (4.18, .18), (4.1, .27), (3.8, .33), (2.4, .62), (1.95, .74), (1.85, .84), (1.72, .84)], STEEL, 64)
    seams = [t([((math.cos(a) * r, math.sin(a) * r, z), .022) for r, z in ((1.95, .755), (2.4, .635), (3.8, .345))], BLACK, 6) for a in (math.tau * i / 14 for i in range(14))]
    dome = spun([(1.72 * math.cos(a), .80 + 1.35 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], DOME, 48); ring = spun([(1.72, .80), (1.86, .80), (1.90, .87), (1.84, .94), (1.70, .94)], BLACK, 48)
    # whoever is driving
    pilot = [b((0, -.55, 1.18), (.30, .26, .36), GLASS, 20), b((0, -.10, .70), (.42, .30, .42), GLASS, 18)] + [b((s * .12, -.79, 1.20), (.085, .05, .13), BLACK, 14, rot=(0, s * .4, 0)) for s in (-1, 1)] + [t([((s * .12, -.5, 1.48), .02), ((s * .20, -.5, 1.72), .014)], GLASS, 8) for s in (-1, 1)] + [b((s * .20, -.5, 1.75), .05, GOLD, 10) for s in (-1, 1)]
    vents = [b((math.cos(a) * 2.6, math.sin(a) * 2.6, -.20), (.26, .26, .08), BLACK, 14) for a in (math.tau * i / 6 for i in range(6))]; hole = spun([(0, -.60), (.86, -.60), (.98, -.55)], GOLD, 40)
    return made("ship", [hull, ring, dome, hole] + seams + pilot + vents)


def moon():
    """A pitted ball with somebody in it. The eyelids and the mouth are pieces of their own, so that he can blink, and sing."""
    r = np.random.default_rng(9); ball = P.ball(V(0, 0, 0), (1, 1, 1), 96); pits = []
    while len(pits) < 46:
        d = r.normal(size=3); d /= np.linalg.norm(d); size = r.uniform(.05, .20)
        if d[1] < -.30 and abs(d[0]) < .66 and -.80 < d[2] < .62: continue  # not on his face
        pits.append((d, size))
    co = np.empty(len(ball.data.vertices) * 3); ball.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3); n = co / np.linalg.norm(co, axis=1, keepdims=True); h, low = np.zeros(len(n)), np.zeros(len(n), bool)
    for d, size in pits: q = np.arccos(np.clip(n @ d, -1, 1)) / size; h += np.where(q < 1, -.040 * size / .2 * (1 - q ** 2), 0) + .014 * np.exp(-((q - 1.05) / .16) ** 2); low |= q < .72
    def bump(x, z, w, tall, much): return much * np.exp(-((n[:, 0] - x) / w) ** 2 - ((n[:, 2] - z) / tall) ** 2) * (n[:, 1] < 0)
    h += sum(bump(s * .33, .47, .20, .055, .085) + bump(s * .47, -.16, .17, .15, .075) + bump(s * .33, .17, .17, .15, -.05) for s in (-1, 1)) + bump(0, -.36, .30, .19, -.02) + bump(0, -.70, .17, .10, .05)  # brows, cheeks, sockets, chin
    ball.data.vertices.foreach_set("co", (n * (1 + h)[:, None]).ravel()); ball.data.update(); P.paint(ball, MOON); at = ball.data.attributes["mat"].data
    for i in np.nonzero(low)[0]: at[i].value = CRATER
    eyes = [b((s * .33, -.845, .20), (.150, .095, .175), WHITE, 26, rot=(0, 0, s * .32)) for s in (-1, 1)] + [b((s * .30, -.925, .165), (.068, .030, .085), BLACK, 18, rot=(0, 0, s * .25)) for s in (-1, 1)] + [b((s * .30 - .025, -.953, .205), .017, WHITE, 10) for s in (-1, 1)]
    nose = P.fuse(P.join([P.ball(V(0, -1.05, -.06), (.095, .10, .085), 20), P.ball(V(0, -.98, .09), (.055, .07, .15), 16)], "nose"), .016, 6); P.paint(nose, MOON); blush = [b((s * .53, -.865, -.17), (.095, .03, .06), CHEEK, 16, rot=(0, 0, s * .52)) for s in (-1, 1)]
    lids = [b((s * .33, -.850, .20), (.162, .108, .187), CRATER, 26, rot=(0, 0, s * .32)) for s in (-1, 1)]
    for o in lids: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < .20], context="VERTS"); bm.to_mesh(o.data); bm.free()
    mouth = [b((0, -.905, -.42), (.25, .055, .105), THROAT, 26), b((0, -.945, -.475), (.13, .030, .045), CHEEK, 18)] + [P.box(V(s * .05, -.952, -.345), (.085, .02, .045), bevel=.008) for s in (-1, 1)]; [P.paint(o, WHITE) for o in mouth[2:]]
    lip = t([((.275 * math.cos(a), -.915 - .02 * abs(math.sin(a)), -.42 + .125 * math.sin(a)), .022) for a in np.linspace(0, math.tau, 33)], CRATER, 8)
    return [made("moon", [P.thin(ball, 9000, "ball.lo")] + eyes + [P.thin(nose, 700, "nose.lo")] + blush), made("moon.lids", lids), made("moon.mouth", mouth + [lip])]


def bottle():
    g = spun([(0, 0), (.033, 0), (.037, .006), (.037, .135), (.030, .165), (.0145, .20), (.0130, .235), (.0160, .238), (.0160, .252), (0, .252)], GLASS, 20); label = spun([(.0378, .045), (.0378, .110)], WHITE, 20); return made("bottle", [g, label])


def star():
    v = [(0, -.32, 0), (0, .32, 0)] + [(math.sin(a) * r, 0, math.cos(a) * r) for a, r in ((math.pi * i / 5, 1 if i % 2 == 0 else .44) for i in range(10))]; f = [(0, 2 + (i + 1) % 10, 2 + i) for i in range(10)] + [(1, 2 + i, 2 + (i + 1) % 10) for i in range(10)]
    o = P.mesh("star", v, f); m = o.modifiers.new("b", "BEVEL"); m.width = .07; m.segments = 2; m.limit_method = "NONE"; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="b"); P.paint(o, GOLD); return made("star", [o])


def beach():
    o = P.ball(V(0, 0, 0), (1, 1, 1), 36); P.paint(o, WHITE); at = o.data.attributes["mat"].data
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.split_edges(bm, edges=bm.edges); bm.to_mesh(o.data); bm.free(); at = o.data.attributes["mat"].data; me = o.data
    for p in me.polygons:
        k = int((math.atan2(p.center.y, p.center.x) + math.pi) / math.tau * 6 - 1e-6) % 6; [setattr(at[i], "value", (RED, WHITE, BLUE, WHITE, YELLOW, WHITE)[k]) for i in p.vertices]
    n = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", n); o["round"] = True; o.name = "beach"; return P.join([o, t([((0, 0, .99), .06), ((0, 0, 1.05), .055), ((0, 0, 1.06), .02)], WHITE, 14)], "beach")


def sign():
    """An A of yellow plastic, with a man on it who is having the same day."""
    out = []
    for s in (-1, 1):
        lean = Matrix.Rotation(s * .21, 4, "X"); o = P.box(V(0, 0, -.30), (.30, .016, .62), bevel=.012); P.paint(o, SIGN); bits = [o]
        fig = [b((.045, 0, -.13), .032, BLACK, 14), t([((.03, 0, -.17), .017), ((-.015, 0, -.27), .019)], BLACK, 8), t([((-.015, 0, -.27), .015), ((.05, 0, -.33), .014), ((.10, 0, -.30), .012)], BLACK, 8), t([((-.015, 0, -.27), .015), ((-.04, 0, -.35), .014), ((-.09, 0, -.40), .012)], BLACK, 8), t([((.03, 0, -.18), .012), ((.09, 0, -.21), .011)], BLACK, 8), t([((.03, 0, -.18), .012), ((-.05, 0, -.16), .011)], BLACK, 8), t([((-.10, 0, -.46), .010), ((.10, 0, -.46), .010)], BLACK, 8)]
        for q in fig: q.data.transform(Matrix.Translation((0, s * .010, 0)) @ Matrix.Diagonal((1, .22, 1, 1))); bits.append(q)
        for q in bits: q.data.transform(Matrix.Translation((0, 0, .62)) @ lean); out.append(q)
    return made("sign", out)


def whale():
    """Twelve metres of him. He swims in Festi: everything behind his eyes goes up and down on the beat."""
    rings = [(-5.9, .05, .30, .35), (-5.75, .55, .60, .30), (-5.2, 1.05, 1.0, .20), (-4.2, 1.45, 1.35, .08), (-2.8, 1.68, 1.55, .0), (-1.2, 1.62, 1.50, .02), (.4, 1.36, 1.28, .10), (2.0, 1.00, .95, .22), (3.6, .60, .60, .34), (5.0, .30, .33, .42), (6.0, .16, .17, .46)]
    body = P.tube([(V(0, y, z), w, h) for y, w, h, z in rings], 40, up=(0, 0, 1)); m = body.modifiers.new("s", "SUBSURF"); m.levels = 1; bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier="s")
    fins = []
    for s in (-1, 1): fins += [P.ball(V(s * 2.35, -2.0, -.85), (1.35, .48, .10), 28, rot=(.1, s * .42, s * .55)), P.ball(V(s * .95, 6.55, .50), (1.15, .46, .09), 26, rot=(0, s * -.10, s * .50))]
    skin = P.fuse(P.join([body, *fins, P.ball(V(0, 2.5, 1.22), (.09, .50, .24), 18, rot=(.35, 0, 0))], "skin"), .07, 5); P.paint(skin, WHALE); skin = P.thin(skin, 9000, "whale.lo"); me = skin.data; at = me.attributes["mat"].data
    for v in me.vertices:
        x, y, z = v.co
        if y < 2.4 and abs(x) < 1.75 and v.normal.z < -.28: at[v.index].value = BELLY if math.sin(x * 11.5) > -.45 else WHALE
    r = np.random.default_rng(4); spots = []; mw = [(v.co.copy(), v.normal.copy()) for v in me.vertices if v.normal.z > -.05]
    for i in r.choice(len(mw), 190, replace=False): c, n = mw[i]; spots.append(b(tuple(c + n * .005), float(r.uniform(.018, .060)), GLOW, 7))
    eyes = [b((s * 1.40, -3.75, -.25), (.10, .19, .17), WHITE, 16) for s in (-1, 1)] + [b((s * 1.475, -3.80, -.25), (.055, .10, .10), BLACK, 14) for s in (-1, 1)]; grin = [t([((s * x, y, z), .030) for x, y, z in ((.35, -5.86, .12), (.92, -5.35, -.10), (1.33, -4.6, -.30), (1.50, -4.0, -.62))], BLACK, 8) for s in (-1, 1)]
    return made("whale", [skin] + spots + eyes + grin)


def lantern():
    wall = spun([(.23, 0), (.27, .12), (.32, .40), (.33, .62), (.29, .80), (.17, .90), (0, .93)], PAPER, 12); ribs = [spun([(r - .004, z - .006), (r + .004, z), (r - .004, z + .006)], FRAME, 12) for r, z in ((.232, .0), (.322, .40))]; fire = b((0, 0, .06), (.05, .05, .09), FLAME, 10); wire = [t([((-.23, 0, .005), .004), ((.23, 0, .005), .004)], FRAME, 4), t([((0, -.23, .005), .004), ((0, .23, .005), .004)], FRAME, 4)]
    return made("lantern", [wall, *ribs, fire, *wire])


def build(here):
    out = [duck(), ship(), *moon(), bottle(), star(), beach(), sign(), whale(), lantern()]
    [P.drop(o) for o in list(bpy.data.objects) if o not in out]  # what the lighter ones were made from
    for o in out: P.daylight(o, 24)
    pack(out, here)
    for o, x in zip(out, (0, 9, 18, 18, 18, 22, 23.5, 26, 28, 36, 41)): o.location.x = x
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "festival-props.blend"), compress=True)


def pack(obs, here):
    """All of them in one file. One vertex for every corner whose normal differs."""
    head, blobs, size = {"paint": [c for p in PAINT for c in p], "things": {}}, [], 0
    for ob in obs:
        bpy.context.view_layer.objects.active = ob; ob.modifiers.new("t", "TRIANGULATE"); bpy.ops.object.modifier_apply(modifier="t"); me = ob.data; mat, ao = np.empty(len(me.vertices)), np.empty(len(me.vertices)); me.attributes["mat"].data.foreach_get("value", mat); me.attributes["ao"].data.foreach_get("value", ao)
        seen, pos, nor, paint, idx = {}, [], [], [], []; cn = me.corner_normals; fit = max(abs(c) for v in me.vertices for c in v.co); full = ob.get("round")
        for p in me.polygons:
            for li in p.loop_indices:
                v = me.loops[li].vertex_index; c = me.vertices[v].co; n = tuple(round(x * 127) for x in (c.normalized() if full else cn[li].vector)); k = (v, n)
                if k not in seen: seen[k] = len(pos); pos.append((round(c.x / fit * 32767), round(c.z / fit * 32767), round(-c.y / fit * 32767), 0)); nor.append((n[0], n[2], -n[1], 0)); paint.append((int(round(mat[v])), int(round(max(0, min(1, ao[v])) * 255)), 0, 0))
                idx.append(seen[k])
        me_ = head["things"][ob.name] = {"scale": fit, "vertices": len(pos), "indices": len(idx)}
        for k, d in (("position", np.array(pos, np.int16)), ("normal", np.array(nor, np.int8)), ("paint", np.array(paint, np.uint8)), ("index", np.array(idx, np.uint32))): q = d.tobytes(); me_[k] = size; blobs.append(q); size += len(q)
        print("THING", ob.name, len(pos), "points", len(idx) // 3, "tris")
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "festival", "assets", "props.pack"))
    with open(out, "wb") as f: f.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT props.pack", os.path.getsize(out) // 1000, "KB")
