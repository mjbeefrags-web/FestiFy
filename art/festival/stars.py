"""The performers with songs of their own: when one of these artists is playing, their figure takes the stage. They are toys, not
portraits: a hairstyle, an outfit, a set of colours and a drawn face (textures/draw.py), all built on the same body as everybody
else. They sing, dance and fight the odd giant; the over-18 scenes belong to the nameless performer.

    blender -b --factory-startup -P build.py -- person rodeo      one of them, into cache/
    blender -b --factory-startup -P build.py -- stars             all that are in cache/, out to Festi (or name some)"""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import people as P
import rig as R

# where each square of the drawing lies on the resting body: left edge, bottom edge, size (metres). Festi has the same numbers.
FACE, BACK, CHEST = (-.11, 1.555, .22), (-.23, 1.00, .46), (-.16, 1.12, .32)
BLACK, INK = (.010, .010, .012), (.018, .018, .022)

# dye: linear colours. "under" is what shows inside an open jacket, "hat" is headwear or a second hair colour.
STARS = {
    "rodeo": dict(shape=.92, top="biker", legs="slim", hair="braids", studs=True, pendant="sun", belt=True, dye=dict(skin=(.130, .068, .042), leather=BLACK, hair=(.012, .008, .007), stud=(.62, .62, .66), hat=BLACK, white=(.62, .61, .58), shoes=INK)),
    "mind": dict(shape=1.0, top=None, legs="slim", hair="braids", dye=dict(skin=(.050, .026, .020), leather=(.012, .013, .020), hair=(.010, .007, .007), hat=BLACK, white=(.62, .61, .58), shoes=INK)),
    "seventeen": dict(shape=.90, top="hoodie", legs="slim", hair="split", pendant="heart", dye=dict(skin=(.235, .130, .086), top=(.012, .012, .015), legs=(.014, .015, .020), hair=(.010, .008, .008), hat=(.62, .43, .15), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=(.50, .49, .47))),
    "ovation": dict(shape=1.0, top="puffer", under=True, legs="cargo", hair="fade", pendant="owlless", dye=dict(skin=(.255, .140, .088), top=BLACK, under=(.012, .012, .014), legs=(.030, .029, .026), hair=(.010, .008, .007), stud=(.62, .40, .10), white=(.62, .61, .58), shoes=(.55, .54, .52))),
    "bloom": dict(shape=.05, top="box", legs="baggy", hair="curls", dye=dict(skin=(.200, .100, .062), top=(.030, .110, .085), legs=(.055, .075, .110), hair=(.040, .014, .010), stud=(.62, .40, .10), white=(.62, .61, .58), shoes=(.20, .11, .05))),
    "acid": dict(shape=.10, top="box", legs="shorts", hair="long", pendant="chain", dye=dict(skin=(.520, .330, .260), top=(.020, .020, .024), legs=(.020, .020, .024), hair=(.010, .010, .012), hat=(.180, .560, .020), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=(.55, .54, .52))),
    "nile": dict(shape=1.0, top="shirt", under=True, legs="slim", hair="quiff", dye=dict(skin=(.310, .170, .105), top=(.58, .57, .54), under=(.012, .012, .014), legs=(.020, .030, .058), hair=(.014, .010, .008), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=(.040, .020, .012))),
    "cairo": dict(shape=.95, top="blazer", under=True, legs="slim", hair="swept", dye=dict(skin=(.340, .190, .120), top=(.014, .018, .036), under=(.58, .57, .55), legs=(.012, .012, .015), hair=(.012, .009, .008), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=INK)),
    "compton": dict(shape=.85, top="bomber", under=True, legs="baggy", hair="rows", pendant="cross", dye=dict(skin=(.110, .055, .034), top=(.150, .008, .010), under=(.55, .54, .52), legs=(.030, .040, .070), hair=(.010, .008, .007), stud=(.62, .40, .10), white=(.62, .61, .58), shoes=(.55, .54, .52))),
    "eightmile": dict(shape=.88, top="hoodie", legs="baggy", hair="cropped", hood=True, pendant="chain", dye=dict(skin=(.560, .370, .290), top=(.090, .092, .100), legs=(.022, .026, .040), hair=(.060, .036, .020), hat=BLACK, stud=(.62, .62, .66), white=(.62, .61, .58), shoes=(.55, .54, .52))),
    "dusk": dict(shape=.92, top="blazer", under=True, legs="slim", hair="cropped", dye=dict(skin=(.145, .075, .046), top=(.230, .008, .008), under=(.012, .010, .010), legs=(.200, .008, .008), hair=(.010, .008, .007), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=BLACK)),
    "metro": dict(shape=.95, top="bomber", under=True, legs="cargo", hair="bandana", pendant="chain", dye=dict(skin=(.120, .062, .038), top=INK, under=(.55, .54, .52), legs=(.020, .020, .022), hair=(.010, .008, .007), hat=(.200, .012, .012), stud=(.62, .40, .10), white=(.62, .61, .58), shoes=(.55, .54, .52))),
    "cactus": dict(shape=.92, top="shirt", under=True, legs="slim", hair="short", pendant="chain", dye=dict(skin=(.140, .072, .044), top=(.090, .035, .110), under=(.012, .012, .014), legs=(.012, .012, .015), hair=(.012, .008, .007), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=INK)),
    "posty": dict(shape=.95, top="tee", legs="slim", hair="knots", pendant="chain", dye=dict(skin=(.560, .370, .290), top=(.260, .160, .030), legs=(.020, .030, .058), hair=(.080, .048, .026), stud=(.62, .62, .66), white=(.62, .61, .58), shoes=(.060, .030, .016))),
}
DYE = {P.SKIN: "skin", P.TOP: "top", P.LEGS: "legs", P.SHOES: "shoes", P.HAT: "hat", P.PRINT: "under", P.LEATHER: "leather", P.BRAID: "hair", P.STUD: "stud", P.WHITE: "white"}
OPEN = {"biker", "blazer", "shirt", "puffer", "bomber"}  # worn open


def head():
    """A face with a brow, cheekbones, a nose and a mouth, finer than anybody else's; down to the collarbones."""
    b, t = P.ball, P.tube; p = [b((0, .010, 1.712), (.080, .101, .101), 40)]
    p.append(t([((0, -.052, 1.563), .018, .018), ((0, -.044, 1.577), .037, .042), ((0, -.030, 1.606), .056, .066), ((0, -.022, 1.640), .066, .078), ((0, -.016, 1.680), .072, .085), ((0, -.012, 1.715), .075, .086), ((0, -.004, 1.75), .069, .084)], 36))
    p.append(b((0, -.081, 1.578), (.017, .010, .010)))                                                                     # chin
    p.append(t([((-.058, -.062, 1.703), .008, .008), ((-.034, -.088, 1.709), .0095, .009), ((0, -.098, 1.707), .010, .008), ((.034, -.088, 1.709), .0095, .009), ((.058, -.062, 1.703), .008, .008)], 14, up=(0, 0, 1)))
    p.append(t([((0, -.096, 1.704), .0065, .008), ((0, -.107, 1.684), .0078, .010), ((0, -.116, 1.664), .0100, .012), ((0, -.112, 1.653), .0105, .010)], 16)); p.append(b((0, -.116, 1.659), (.0110, .0100, .0088), 16))
    p.append(t([((-.022, -.092, 1.617), .004, .004), ((-.010, -.103, 1.6205), .0062, .0058), ((0, -.105, 1.6205), .0062, .0058), ((.010, -.103, 1.6205), .0062, .0058), ((.022, -.092, 1.617), .004, .004)], 12, up=(0, 0, 1)))
    p.append(t([((-.021, -.092, 1.614), .004, .004), ((-.010, -.101, 1.6095), .0072, .0062), ((0, -.103, 1.6085), .0078, .0066), ((.010, -.101, 1.6095), .0072, .0062), ((.021, -.092, 1.614), .004, .004)], 12, up=(0, 0, 1)))
    for s in (-1, 1):
        p += [b((s * .040, -.069, 1.664), (.019, .0125, .013), 16), b((s * .0115, -.106, 1.6545), (.0072, .0085, .0068), 14), b((s * .031, -.080, 1.6895), (.0155, .0145, .0105), 20), b((s * .079, .012, 1.672), (.009, .019, .030), 16), b((s * .076, .000, 1.655), (.006, .008, .010), 12)]
    p.append(t([((0, .014, 1.44), .098, .070), ((0, .014, 1.47), .078, .066), ((0, .010, 1.505), .062, .061), ((0, .004, 1.54), .057, .059), ((0, -.002, 1.585), .056, .060)], 28))
    for q in p: q.data.shade_smooth()
    return P.fuse(P.join(p, "face"), .0036, 3)


def braids(seed=5):
    """Hair pulled into rows, and the ends of them hanging round the face to the jaw."""
    g = np.random.default_rng(seed); out = []; C = Vector((0, .010, 1.714)); E = Vector((.086, .107, .106)); cap = P.ball(C + Vector((0, .010, .006)), (.0835, .103, .1035), 40)
    bm = bmesh.new(); bm.from_mesh(cap.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 1.742 - (v.co.y + .06) * .75 and v.co.z < 1.752 or v.co.z < 1.625], context="VERTS"); bm.to_mesh(cap.data); bm.free(); out.append(cap)
    on = lambda az, el, k=1.0: C + Vector((math.sin(az) * math.cos(el) * E.x * k, -math.cos(az) * math.cos(el) * E.y * k, math.sin(el) * E.z * k))
    for ring, count, el in ((0, 17, .42), (1, 19, .72), (2, 13, 1.05)):
        for i in range(count):
            az = -math.pi + math.tau * (i + .5 * (ring % 2)) / count + g.uniform(-.06, .06); front = max(0, math.cos(az)); el0 = el + .22 * front
            if abs(az) < .74: az = math.copysign(.74 + .30 * ring / 2 + g.uniform(0, .16), az or g.uniform(-1, 1))   # they part over the face
            start = on(az, min(1.45, el0 + .28), .985); edge = on(az, el0 - .05, 1.03); out_ = Vector((math.sin(az), -math.cos(az), 0)); long = (.150 if ring < 2 else .135) + g.uniform(-.030, .035) ; side = Vector((math.cos(az), math.sin(az), 0)) * g.uniform(-.010, .010)
            path = [start, on(az, el0 + .10, 1.03), edge]; fall = 7
            for k in range(1, fall + 1): u = k / fall; path.append(edge + out_ * (.014 * math.sin(u * 1.9) + .008 * ring) + side * u * u + Vector((0, 0, -long * u)))
            fine = []                                                                                                 # plaited: thick, thin, thick
            for a, b in zip(path, path[1:]):
                n = max(2, round((b - a).length / .0085)); fine += [a.lerp(b, k / n) for k in range(n)]
            fine.append(path[-1]); m = len(fine); out.append(P.tube([(q, (.0068 if k % 2 else .0050) * (1 - .30 * (k / m) ** 3), (.0068 if k % 2 else .0050) * (1 - .30 * (k / m) ** 3)) for k, q in enumerate(fine)], 6, up=(0, 1, .01)))
    o = P.join(out, "braids"); o.data.shade_smooth(); return o


def gap(z): return .034 + .062 * max(0, min(1, (z - 1.02) / .42)) ** 1.5  # half the opening of the jacket, at this height


def jacket(kind, shape, seed):
    ob = P.upper(kind, shape, seed); bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 0 and abs(v.co.x) < gap(v.co.z)], context="VERTS"); bm.to_mesh(ob.data); bm.free(); return ob


def surface(ob): return BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())


def trimmings(coat, mat, studded):
    """Collar, lapels, zips and every stud. Returns (object, material, bone or None for "bend with the jacket")."""
    hit = surface(coat); out, studs = [], []
    def front(x, z, off=.004):
        h = hit.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return Vector((x, (h[0].y if h[0] and h[0].y < .02 else -.11) - off, z))
    def stud(at, n, r=.0055):
        n = n.normalized(); u = n.orthogonal().normalized(); v = n.cross(u); studs.append(P.mesh("stud", [at + (u * math.cos(a) + v * math.sin(a)) * r - n * .001 for a in np.arange(5) * math.tau / 5] + [at + n * r * 1.15], [(i, (i + 1) % 5, 5) for i in range(5)]))
    for s in (-1, 1):
        vs, fs, n, k = [], [], 14, 5                                                                                  # a wide lapel, folded back
        for i in range(n + 1):
            u = i / n; z = 1.470 - .285 * u; wide = .088 * min(1, (1 - u) * 1.5) * (.62 + .38 * min(1, u * 3.2)) + .004
            for j in range(k + 1): q = j / k; p = front(s * (gap(z) - .004 + wide * q), z, .010 + .014 * math.sin(q * 2.6)); vs.append(p)
        for i in range(n):
            for j in range(k): a = i * (k + 1) + j; fs.append((a, a + 1, a + k + 2, a + k + 1))
        lap = P.mesh("lapel", vs, fs); P.fix_normals(lap); m = lap.modifiers.new("t", "SOLIDIFY"); m.thickness = .006; m.offset = 0; P.apply(lap); out.append((lap, mat))
        for i in range(1, n): stud(vs[i * (k + 1) + k - 1] + Vector((0, -.005, 0)), Vector((0, -1, .1)), .0048)
        for i in range(2, n - 1, 2): stud(vs[i * (k + 1) + 2] + Vector((0, -.005, 0)), Vector((0, -1, .1)), .0045)
        for z in np.arange(1.03, 1.24, .0105): p = front(s * (gap(z) + .004), z, .003); studs.append(P.box(p, (.013, .005, .0048)))             # the teeth of the zip
        for x0, z0, x1, z1 in ((.105, 1.115, .150, 1.075), (.110, 1.255, .150, 1.235)):                                  # and two short ones, on the pockets
            for u in np.linspace(0, 1, 8): p = front(s * (x0 + (x1 - x0) * u), z0 + (z1 - z0) * u, .003); studs.append(P.box(p, (.005, .005, .012)))
        for along in np.linspace(.10, .34, 6):                                                                           # shoulders
            for y in (-.022, 0, .022):
                a = P.L(s, along) + Vector((0, y, 0)); up = Vector((s * R.A, 0, R.A)); h = hit.ray_cast(a + up * .3, -up)
                if h[0]: stud(h[0], h[1] if h[1].dot(up) > 0 else -h[1], .0055)
        for a in np.arange(9) * math.tau / 9:                                                                          # cuffs
            c = P.L(s, 1.84); d = Vector((s * R.A, 0, -R.A)); u = Vector((0, 1, 0)); v = d.cross(u); r = u * math.cos(a) + v * math.sin(a); h = hit.ray_cast(c + r * .2, -r)
            if h[0]: stud(h[0], r, .0050)
    ring = [(Vector((math.sin(a) * (.082 + .016 * abs(math.sin(a))), .010 + math.cos(a) * .078, 0)), a) for a in np.linspace(-2.25, 2.25, 25)]; vs, fs = [], []       # the collar stands up at the back
    for p, a in ring:
        up = .5 + .5 * math.cos(a * .8)
        for r, z in ((.94, 1.470), (1.02, 1.492 + .010 * up), (1.10, 1.512 + .012 * up), (1.26, 1.506 + .006 * up), (1.40, 1.478)): vs.append(Vector((p.x * r, .010 + (p.y - .010) * r, z)))
    for i in range(24):
        for j in range(4): a = i * 5 + j; fs.append((a, a + 1, a + 6, a + 5))
    c = P.mesh("collar", vs, fs); P.fix_normals(c); m = c.modifiers.new("t", "SOLIDIFY"); m.thickness = .006; m.offset = 0; P.apply(c); out.append((c, mat))
    for i in range(1, 24): stud(vs[i * 5 + 3] + Vector((0, 0, .004)), Vector((ring[i][0].x, ring[i][0].y, .12)), .0045)
    if studded: out.append((P.join(studs, "studs"), P.STUD))
    else: [P.drop(q) for q in studs]
    return out


def pendant(skin_of, kind):
    hit = surface(skin_of); out = []
    def on(x, z, off): h = hit.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return Vector((x, (h[0].y if h[0] else -.09) - off, z))
    drop = [on(x, 1.475 - .185 * (1 - (abs(x) / .072) ** 1.5), .006) for x in np.linspace(-.072, .072, 33)]
    links = [P.ball(a.lerp(b, .5), (.0034, .0034, .0034), 6) for a, b in zip(drop, drop[1:])]; out.append(P.join(links + [P.tube([(q, .0018, .0018) for q in drop], 5, up=(0, 1, .01))], "chain"))
    if kind == "chain": return P.join(out + [P.tube([(q, .0052, .0052) for q in drop], 6, up=(0, 1, .01))], "pendant")
    m = on(0, 1.262, .012)
    if kind == "heart": return P.join(out + [P.ball(m + Vector((s * .0075, 0, .006)), (.0115, .006, .0115), 12) for s in (-1, 1)] + [P.ball(m + Vector((0, 0, -.006)), (.0125, .006, .0150), 12), P.tube([(m + Vector((0, 0, .012)), .002, .002), (drop[16], .002, .002)], 6)], "pendant")
    if kind == "cross": return P.join(out + [P.box(m, (.010, .006, .046)), P.box(m + Vector((0, 0, .008)), (.030, .006, .010)), P.tube([(m + Vector((0, 0, .02)), .002, .002), (drop[16], .002, .002)], 6)], "pendant")
    ring = P.tube([(m + Vector((math.cos(a) * .026, 0, math.sin(a) * .026)), .0036, .0036) for a in np.linspace(0, math.tau, 25)], 8, caps=False, up=(0, 1, 0)); out.append(ring)
    out.append(P.tube([(m + Vector((0, .004, 0)), .025, .025), (m - Vector((0, .003, 0)), .024, .024)], 24, up=(0, 0, 1)))
    out += [P.ball(m + Vector((math.cos(a) * .013, -.004, math.sin(a) * .013)), (.0050, .0030, .0050), 8) for a in np.arange(6) * math.tau / 6] + [P.ball(m - Vector((0, .004, 0)), (.0065, .0040, .0065), 8), P.tube([(m + Vector((0, 0, .026)), .003, .003), (drop[16], .003, .003)], 6)]
    return P.join(out, "pendant")


def scalp(line, fit=1.0, back=1.612):
    """Hair lying close to the head: `line` is how high it starts over the forehead."""
    C = Vector((0, .020, 1.720)); cap = P.ball(C, (.0835 * fit, .103 * fit, .1035 * fit), 48); bm = bmesh.new(); bm.from_mesh(cap.data)
    def off(c): u = min(1, max(0, (c.y + .075) / .085)); return c.z < line * (1 - u) + (1.665 if u < 1 else back) * u or (abs(c.x) > .070 and -.012 < c.y < .040 and c.z < 1.712)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if off(v.co)], context="VERTS"); bm.to_mesh(cap.data); bm.free(); return cap


def strand(path, r, seg=6, plait=0.0, taper=.6):
    fine = []
    for a, b in zip(path, path[1:]): n = max(1, round((b - a).length / (.0085 if plait else .022))); fine += [a.lerp(b, k / n) for k in range(n)]
    fine.append(path[-1]); m = len(fine); return P.tube([(q, r * (1 - plait * (k % 2)) * (1 - taper * (k / m) ** 3), r * (1 - plait * (k % 2)) * (1 - taper * (k / m) ** 3)) for k, q in enumerate(fine)], seg, up=(0, 1, .01))


def hairdo(kind):
    """[(object, material, how much of it follows the chest rather than the head)]"""
    g = np.random.default_rng(9); C = Vector((0, .014, 1.716)); E = Vector((.086, .106, .106)); one = lambda parts, mat=P.BRAID, low=False: [(P.join(parts, "hair"), mat, low)]
    on = lambda az, el, k=1.0: C + Vector((math.sin(az) * math.cos(el) * E.x * k, -math.cos(az) * math.cos(el) * E.y * k, math.sin(el) * E.z * k)); out_ = lambda az: Vector((math.sin(az), -math.cos(az), 0))
    if kind == "braids": return [(braids(), P.BRAID, False)]
    if kind == "fade": return one([scalp(1.752, .985)])
    if kind == "cropped": return one([scalp(1.750, 1.02)])
    if kind == "short":  # little twists standing up
        tw = [strand([on(a, e, .97), on(a, e, 1.10) + out_(a) * .006, on(a + g.uniform(-.2, .2), e, 1.24)], .0075, 5, .25) for e in (.55, .85, 1.15, 1.42) for a in np.arange(int(22 * math.cos(e)) + 3) * math.tau / (int(22 * math.cos(e)) + 3) if e > .8 or abs(math.atan2(math.sin(a), math.cos(a))) > .8]; return one([scalp(1.750, 1.0)] + tw)
    if kind == "rows": return one([scalp(1.752, .985)] + [strand([on(0, 0).lerp(on(0, 0), 0) * 0 + C + Vector((x, math.cos(q) * -E.y * math.sqrt(1 - (x / E.x) ** 2) * 1.0, math.sin(q) * E.z * math.sqrt(1 - (x / E.x) ** 2) * 1.0)) for q in np.linspace(.42, 2.75, 14)], .0082, 6, .22, 0) for x in np.linspace(-.066, .066, 8)]
        + [strand([C + Vector((x, .100, -.045)), C + Vector((x * 1.1, .116, -.085)), C + Vector((x * 1.1, .112, -.135 + g.uniform(-.01, .01)))], .0075, 6, .25) for x in np.linspace(-.060, .060, 8)])
    if kind == "split":  # short locs, dark on one side and bleached on the other
        sides = {1: [], -1: []}
        for e in (.36, .66, .95, 1.22, 1.45):
            n = int(24 * math.cos(e)) + 3
            for i in range(n):
                a = math.atan2(math.sin(math.tau * (i + .5 * e) / n), math.cos(math.tau * (i + .5 * e) / n))
                if e < .8 and abs(a) < .80: continue
                f = out_(a); ln = g.uniform(.050, .085); top = on(a, e, .98); sides[1 if top.x > 0 else -1].append(strand([top, on(a, e, 1.13) + Vector((0, 0, .010)), on(a, e, 1.18) + f * .020 + Vector((g.uniform(-.008, .008), 0, .006 - ln * .45)), on(a, e, 1.16) + f * .026 + Vector((g.uniform(-.012, .012), 0, -ln))], .0082, 6, .22))
        cap = scalp(1.750, 1.0); return [(P.join([cap] + sides[1], "dark"), P.BRAID, False), (P.join(sides[-1], "bleached"), P.HAT, False)]
    if kind == "knots": return one([scalp(1.748, 1.03)] + [strand([on(a, .7, 1.0), on(a, .7, 1.10), on(a, .6, 1.16) + Vector((0, 0, -.02))], .014, 7) for a in np.linspace(.9, math.tau - .9, 18)] + [P.ball(C + Vector((0, .098, .072)), (.034, .032, .032), 16)])
    if kind in ("quiff", "swept"):
        hi = .046 if kind == "quiff" else .030; tw = []
        for x in np.linspace(-.058, .058, 15):
            for k, y in enumerate((-.072, -.050, -.024)): w = math.sqrt(max(.1, 1 - (x / .080) ** 2)); a = C + Vector((x, y, (.070 + .012 * k) * w)); lean = .020 if kind == "swept" else 0; tw.append(strand([a, a + Vector((lean * .4, -.012, hi * w)), a + Vector((lean, .030, (hi + .010) * w)), a + Vector((lean * 1.4, .078, (hi - .008) * w))], .0125, 6))
        return one([scalp(1.750, 1.03), P.fuse(P.join(tw, "top"), .0055, 2)])
    if kind == "bandana":
        band = P.tube([((0, .010, 1.722), .0850, .1035), ((0, .010, 1.726), .0905, .1090), ((0, .012, 1.752), .0890, .1070), ((0, .013, 1.758), .0820, .0990)], 40); tail = [strand([C + Vector((s * .008, .104, .010)), C + Vector((s * .020, .125, -.030)), C + Vector((s * .032, .130, -.085))], .011, 6) for s in (-1, 1)]
        return one([scalp(1.750, 1.03)]) + [(P.join([band] + tail, "band"), P.HAT, False)]
    if kind == "long":  # straight and heavy, bright at the roots
        hang, root = [], [scalp(1.758, 1.04)]
        for ring, e in enumerate((.20, .48, .78)):
            for a in np.linspace(.62, math.tau - .62, 30 - ring * 4):
                f = out_(a); e0 = on(a, e, 1.05); ln = .40 + g.uniform(-.03, .03) - .10 * (abs(math.cos(a)) if math.cos(a) > 0 else 0); y = Vector((0, .03 * (1 - math.cos(a)) / 2, 0)); hang.append(P.tube([(e0 + Vector((0, 0, .012)), .013, .007), (e0 + f * .008 + Vector((0, 0, -.06)), .015, .008), (e0 + f * .014 + y + Vector((0, 0, -ln * .5)), .015, .008), (e0 + f * .012 + y + Vector((0, 0, -ln)), .008, .005)], 6, up=tuple(f + Vector((0, 0, .01)))))
        return [(P.join(root, "roots"), P.HAT, False), (P.join(hang, "hang"), P.BRAID, True)]
    if kind == "curls":
        locks = [scalp(1.758, 1.06)]
        for ring, e in enumerate((.12, .42, .72, 1.02, 1.30)):
            n = int(25 * math.cos(e)) + 4
            for i in range(n):
                a = math.atan2(math.sin(math.tau * (i + .5 * ring) / n), math.cos(math.tau * (i + .5 * ring) / n))
                if abs(a) < .62 and e < 1.1: continue
                f = out_(a); side = Vector((math.cos(a), math.sin(a), 0)); e0 = on(a, e, 1.08); ln = g.uniform(.27, .36) - .035 * ring; ph = g.uniform(0, 6); m = 20
                locks.append(P.tube([(e0 + f * (.050 * math.sin(min(1, k / m * 2.2) * 1.57) + .010 * math.cos(ph + k * 1.05)) + side * .013 * math.sin(ph + k * 1.05) + Vector((0, 0, .020 * math.sin(min(1, k / m * 3) * 3.14) - ln * (k / m) ** 1.2)), .0105 * (1 - .5 * (k / m) ** 3), .0105 * (1 - .5 * (k / m) ** 3)) for k in range(m + 1)], 5, up=(0, 1, .01)))
        return one(locks, P.BRAID, True)
    raise KeyError(kind)


def muscles():
    """For the one with no shirt on: what a plain body leaves out."""
    b = P.ball; m = [b((s * .036, -.100, z), (.034, .016, .030), 16) for s in (-1, 1) for z in (1.045, 1.110, 1.175)] + [b((s * .076, -.070, 1.372), (.088, .036, .050), 20, rot=(0, s * .16, 0)) for s in (-1, 1)]
    m += [b((s * .130, .010, 1.265), (.050, .080, .105), 20) for s in (-1, 1)] + [b((s * .060, .078, 1.340), (.066, .036, .095), 20) for s in (-1, 1)] + [b((s * .085, .012, 1.470), (.075, .042, .030), 16, rot=(0, s * .45, 0)) for s in (-1, 1)]
    for s in (-1, 1): m += [b(P.L(s, .10), (.062, .064, .072), 20), b(P.L(s, .52) + Vector((0, -.018, .006)), (.046, .046, .070), 16, rot=(0, -s * math.radians(45), 0)), b(P.L(s, .50) + Vector((0, .022, -.004)), (.040, .040, .072), 16, rot=(0, -s * math.radians(45), 0)), b(P.L(s, 1.25), (.040, .044, .064), 16, rot=(0, -s * math.radians(45), 0))]
    return m


def dress(name, rigob, seed):
    S = STARS[name]; shape, top, bare, low = S["shape"], S["top"], S["top"] is None, S["legs"]; wide = low in ("baggy", "cargo")
    b = P.body(shape, (bare, True), muscles() if bare else (), .0060 if bare else .0075); P.skin(b, rigob); P.soften(b, 3); P.paint(b, P.SKIN); worn, g = [], []; hide = P.LEATHER if top in ("biker", None) else None
    legs = P.lower(low, shape, seed + 3); P.paint(legs, hide or P.LEGS); g.append((legs, lambda c: 1.0 if c.z > .985 else (.55 if wide else .4) if c.z < .09 else 0, -.03 if wide else -.01)); worn.append(legs); coat = None
    if S.get("under"):
        tee = P.upper("tank", shape, seed + 5); bm = bmesh.new(); bm.from_mesh(tee.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 1.468 or (top in OPEN and (v.co.y > .02 or abs(v.co.x) > gap(v.co.z) + .045))], context="VERTS"); bm.to_mesh(tee.data); bm.free(); P.grow(tee, -.010)  # only what the jacket shows; P.paint(tee, P.PRINT); P.skin(tee, rigob, b); P.soften(tee, 4); worn.append(tee)
    if top:
        coat = jacket(top, shape, seed) if top in OPEN else P.upper(top, shape, seed); edge = lambda c: top in OPEN and c.y < 0 and abs(c.x) < gap(c.z) + .02; tight = top in ("biker", "hoodie", "bomber", "puffer")
        pin = lambda c: 1.0 if abs(c.x) < .17 and c.z > 1.42 else .9 if abs(c.x) > .47 and top not in ("tee", "box") else .75 if edge(c) else .6 if tight and c.z < 1.00 and abs(c.x) < .28 else .35 if c.z > 1.36 and abs(c.x) < .26 else 0
        g.append((coat, pin, -.02)); P.paint(coat, hide or P.TOP); worn.append(coat)
    P.drape(g, b)
    if top in ("tee", "box", "shirt", "blazer"):  # tucked in under a loose hem
        for v in legs.data.vertices: k = min(1, max(0, (v.co.z - .88) / .06)); v.co.x *= 1 - .08 * k; v.co.y = .008 + (v.co.y - .008) * (1 - .10 * k)
    f = head(); P.paint(f, P.SKIN); P.skin(f, rigob, b); P.soften(f, 4); bits = trimmings(coat, hide or P.TOP, S.get("studs")) if top in ("biker", "blazer", "shirt") else []
    if S.get("pendant"):
        over = coat if top in ("hoodie", "tee", "box") else worn[1] if S.get("under") else b; chain = pendant(over, S["pendant"]); P.paint(chain, P.STUD); P.skin(chain, rigob, rigid="chest"); worn.append(chain)
    if coat: P.skin(coat, rigob, b); P.soften(coat, 5)
    P.skin(legs, rigob, b); P.soften(legs, 8)
    for o, m in bits: P.paint(o, m); P.skin(o, rigob, coat); worn.append(o)
    if top == "hoodie":
        if S.get("hood"):
            h = P.headwear("hood"); P.paint(h, P.TOP); w = np.zeros((len(h.data.vertices), 2))
            for v in h.data.vertices: k = min(1, max(0, (v.co.z - 1.46) / .10)); w[v.index] = [k, 1 - k]
            P.set_weights(h, ["head", "chest"], w)
        else:
            h = P.fuse(P.join([P.tube([((-.115, .02, 1.475), .020, .026), ((-.105, .085, 1.480), .034, .044), ((0, .130, 1.450), .045, .062), ((.105, .085, 1.480), .034, .044), ((.115, .02, 1.475), .020, .026)], 16, up=(0, 0, 1)), P.ball((0, .118, 1.415), (.090, .045, .080))], "hd"), .009, 5); P.grow(h, 0, .010, 14, seed); P.paint(h, P.TOP); P.skin(h, rigob, rigid="chest")
        worn.append(h)
        for s in (-1, 1): c = P.tube([((s * .035, -.128, 1.440), .0035, .0035), ((s * .038, -.146, 1.380), .0035, .0035), ((s * .036, -.150, 1.320), .0045, .0045)], 6); P.paint(c, P.WHITE); P.skin(c, rigob, rigid="chest"); worn.append(c)
    for o, m, long in hairdo(S["hair"]):
        P.paint(o, m); o.data.shade_smooth()
        if long:
            w = np.zeros((len(o.data.vertices), 2))
            for v in o.data.vertices: k = min(1, max(0, (v.co.z - 1.36) / .22)); w[v.index] = [k, 1 - k]
            P.set_weights(o, ["head", "chest"], w)
        else: P.skin(o, rigob, rigid="head")
        worn.append(o)
    if bare or S.get("belt"):
        band = P.tube([((0, .009, 1.000), .158, .121), ((0, .009, 1.002), .170, .130), ((0, .008, 1.044), .167, .126), ((0, .008, 1.046), .152, .114)], 48); P.paint(band, P.WHITE); P.skin(band, rigob, rigid="hips"); worn.append(band)
    if S.get("belt"):
        belt = P.tube([((0, .010, .958), .160, .124), ((0, .010, .960), .178, .140), ((0, .009, .996), .174, .134), ((0, .009, .998), .158, .122)], 48); P.paint(belt, P.HAT); P.skin(belt, rigob, rigid="hips")
        dots = P.join([P.ball(Vector((math.cos(a) * .178, .010 + math.sin(a) * .139, .978)), (.007, .007, .007), 6) for a in np.arange(30) * math.tau / 30], "dots"); P.paint(dots, P.STUD); P.skin(dots, rigob, rigid="hips"); worn += [belt, dots]
    short = low == "shorts"
    for s in P.shoes("sneaker", shape, short):
        P.paint(s, P.WHITE if max(v.co.z for v in s.data.vertices) < .05 else P.SHOES); side = "L" if s.data.vertices[0].co.x > 0 else "R"; w = np.zeros((len(s.data.vertices), 3))
        for v in s.data.vertices: toe = min(1, max(0, (-.10 - v.co.y) / .05)); shin = min(1, max(0, (v.co.z - .105) / .05)) * (1 - toe); w[v.index] = [1 - toe - shin, toe, shin]
        P.set_weights(s, [f"foot.{side}", f"toe.{side}", f"shin.{side}"], w); worn.append(s)
    for s in (-1, 1):
        lace = P.join([P.tube([((s * .097 - .020, -.045 - i * .021, .1085 - i * .0115), .0030, .0030), ((s * .097, -.047 - i * .021, .1165 - i * .0118), .0034, .0034), ((s * .097 + .020, -.045 - i * .021, .1085 - i * .0115), .0030, .0030)], 5, up=(0, 0, 1)) for i in range(4)], "laces"); P.paint(lace, P.WHITE); P.skin(lace, rigob, rigid="foot.L" if s > 0 else "foot.R"); worn.append(lace)
    arm_to = {"tee": .50, "box": .62, None: -9}.get(top, 1.80); leg_to = .56 if short else .16
    def hidden(c):
        s = 1 if c.x > 0 else -1; a = P.L(s, 0); d = (c - a).dot(Vector((s * R.A, 0, -R.A)))
        if abs(c.x) < .13 and c.z > 1.505 and (c.z > 1.52 or abs(c.x) < .07): return True                              # the plain head
        if bare: return leg_to < c.z < .97 and abs(c.x) < .30 and (c - a).length > .40
        if abs(c.x) > .20 and c.z > .85 and (c - a).length < .75: return (d / R.SH if d < R.SH else 1 + (d - R.SH) / R.EL) < arm_to
        if top in OPEN and not S.get("under") and c.y < .01 and abs(c.x) < gap(c.z) + .055 and c.z > .97: return False  # what the open jacket shows
        return leg_to < c.z < 1.46 or (abs(c.x) > .095 and c.z > 1.4)
    bm = bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if hidden(v.co)], context="VERTS"); bm.to_mesh(b.data); bm.free()
    if not bare:
        for o, bone in P.props():
            if round(o.data.attributes["mat"].data[0].value) in (P.METAL, P.BOTTLE): P.skin(o, rigob, rigid=bone); worn.append(o)      # a microphone, and a bottle of water to throw about
            else: P.drop(o)
    whole = P.join([b, f] + worn, name); whole.data.shade_smooth(); P.daylight(whole); art(whole); return whole


def art(ob):
    """Where each corner lies on the drawing, for looking at him in Blender. Festi works it out for itself."""
    me = ob.data; uv = me.uv_layers.get("art") or me.uv_layers.new(name="art"); m = np.rint([d.value for d in me.attributes["mat"].data]).astype(int)
    def at(c, n, mat):
        sq = None
        if mat == P.SKIN and n.y < -.15: sq = (FACE, 0, 1, 1) if c.z > 1.55 and abs(c.x) < .11 else (CHEST, 0, 0, 1) if 1.12 < c.z < 1.44 and abs(c.x) < .16 else None
        if mat in (P.LEATHER, P.TOP) and c.z > .95:
            s = 1 if c.x > 0 else -1; a = P.L(s, 0); along = (c - a).dot(Vector((s * R.A, 0, -R.A)))
            if mat == P.TOP and n.y < -.2 and 1.12 < c.z < 1.44 and abs(c.x) < .16: sq = (CHEST, 0, 0, 1)
            elif n.y > .2 and abs(c.x) < .185 and (along < .08 or c.z < 1.40): sq = (BACK, 1, 1, -1)
            elif along > .08 and n.dot(Vector((s * R.A, 0, R.A))) > .2: return (.5 + min(1, along / .50) * .5, (.25 if s < 0 else 0) + .25 * min(1, max(0, .5 - s * c.y / .16)))
        if not sq: return (.001, .001)
        (x, z, w), i, j, flip = sq; u, v = (c.x * flip - x) / w, (c.z - z) / w; return ((i + min(1, max(0, u))) / 2, (j + min(1, max(0, v))) / 2)
    for p in me.polygons:
        for i, v in zip(p.loop_indices, p.vertices): uv.data[i].uv = at(me.vertices[v].co, me.vertices[v].normal, m[p.vertices[0]])
