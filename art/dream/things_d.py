"""The things of worlds thirteen to sixteen."""
import math
from kit import *
from things_a import horse
from things_c import pie_parts


def broken(profile, pieces, seed, m="china", seg=40):
    """A vase, in pieces that fit. Each knows its own middle (pivots), and its broken edges are painted `edge`."""
    r = np.random.default_rng(seed); whole = spun(profile, m, seg); s = whole.modifiers.new("s", "SOLIDIFY"); s.thickness = .055; s.offset = -1; solid(whole); vs = np.array([v.co[:] for v in whole.data.vertices]); pts = [vs[r.integers(len(vs))]]
    while len(pts) < pieces: c = vs[r.integers(0, len(vs), 24)]; pts.append(c[np.argmax([min(np.linalg.norm(x - p) for p in pts) for x in c])])
    out = []
    for i, c in enumerate(pts):
        bm = bmesh.new(); bm.from_mesh(whole.data)
        for j, d in enumerate(pts):
            if i == j or np.linalg.norm(d - c) > 2.2: continue
            g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=V(*((c + d) / 2)), plane_no=V(*(d - c)), clear_outer=True); e = [x for x in g["geom_cut"] if isinstance(x, bmesh.types.BMEdge)]
            if e:
                f = bmesh.ops.holes_fill(bm, edges=e, sides=0)["faces"]
                for x in f: x.material_index = 1; x.tag = True
            if not bm.verts: break
        if len(bm.faces) < 2: bm.free(); continue
        bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index]); ei = [v.index for v in (bm.verts.ensure_lookup_table(), bm.verts.index_update(), bm.verts)[2] if v.link_faces and v.link_faces[0].material_index == 1]
        o = new("piece", bm); tag(o, m, len(out)); a = o.data.attributes["mat"].data
        for q in ei: a[q].value = mat("edge")
        out.append(o)
    bpy.data.objects.remove(whole); return out, [[float(np.mean([v.co[k] for v in o.data.vertices])) for k in range(3)] for o in out]


def vases():
    horse()
    A = [(0, 0), (.50, 0), (.54, .06), (.50, .16), (.62, .5), (.95, 1.1), (1.12, 1.7), (1.02, 2.3), (.66, 2.75), (.40, 3.0), (.36, 3.25), (.46, 3.5), (.60, 3.62)]
    B = [(0, 0), (.42, 0), (.46, .05), (.40, .18), (.36, .4), (.66, .8), (.88, 1.25), (.84, 1.75), (.52, 2.3), (.26, 2.9), (.20, 3.6), (.26, 4.0), (.44, 4.2)]
    C = [(0, 0), (.55, 0), (.60, .08), (.56, .2), (.95, .55), (1.25, 1.05), (1.28, 1.45), (1.02, 1.9), (.80, 2.02), (.86, 2.12)]
    for n, p, k in (("vasea", A, 34), ("vaseb", B, 30), ("vasec", C, 30)): o, piv = broken(p, k, len(n) * 7 + k); made(n, o, 40, piv)
    s = [(.42, 0, .20), (.10, 0, .48), (-.36, 0, .30), (-.40, 0, -.22), (.12, 0, -.40)]; made("shard", [slab([(x, z) for x, _, z in s], .07, "china", .006), slab([(x * .985, z * .985) for x, _, z in s], .062, "edge", 0)], 30, ao=False)
    # an attic: rafters, boards, a window, a bulb. It hangs upside down
    a = [box((0, 0, 0), (7, 5, .16), "wood", .02)] + [box((x, 0, .10), (.62, 5.0, .05), "wood", .012) for x in np.arange(-3.1, 3.2, .69)]
    for y in np.linspace(-2.3, 2.3, 5): a += [box((s * 1.75, y, 1.75), (.16, .16, 4.9), "wood", .02, rot=(0, -s * .785, 0)) for s in (-1, 1)] + [box((0, y, 2.35), (2.4, .12, .14), "wood", .02)]
    for s in (-1, 1): a += [box((s * (3.35 - i * .42), 0, .28 + i * .42), (.08, 5.0, .56), "soot", .01, rot=(0, -s * .785, 0)) for i in range(8)]
    a += [tube([(0, 0, 3.3), (0, 0, 2.2)], .015, "soot", 5), ball(V(0, 0, 2.08), .12, "ember", 12), box((-1.6, 1.5, .45), (.9, .7, .7), "wood", .02), box((1.5, 1.6, .33), (.7, .6, .46), "wood", .02), box((1.45, 1.55, .72), (.5, .5, .3), "wood", .02, rot=(0, 0, .4))]; made("attic", a, 40)
    k = [slab([(-2.2, 0), (2.2, 0), (2.2, 2.6), *[(math.cos(t) * 2.2, 2.6 + math.sin(t) * 1.5) for t in np.linspace(.2, math.pi - .2, 12)], (-2.2, 2.6)], 1.2, "soot", .03, holes=[[(-1.0, .0 + .02), *[(-math.cos(t) * 1.0, 1.4 + math.sin(t) * 1.0) for t in np.linspace(0, math.pi, 14)], (1.0, .02)]])] + [box((math.cos(t) * 1.17, -.62, 1.4 + math.sin(t) * 1.17), (.28, .12, .36), "brick", .03, rot=(0, math.pi / 2 - t, 0)) for t in np.linspace(.1, math.pi - .1, 11)] + [box((s * 1.17, -.62, .2 + i * .34), (.36, .12, .28), "brick", .03) for s in (-1, 1) for i in range(4)] + [box((0, .45, 1.2), (2.2, .1, 2.6), "ember", 0)]; made("kiln", k, 35)
    made("shelf", [box((0, 0, z), (5, .8, .12), "wood", .02) for z in (0, 1.6)] + [box((x, 0, .8), (.12, .7, 1.6), "wood", .02) for x in (-2.4, 0, 2.4)], 40)


def table():
    horse()
    prof = [(0, .80), (.12, .80), (.28, .90), (.50, .96), (.74, .84), (.88, .55), (.90, .18), (.80, -.25), (.58, -.62), (.36, -.78), (.22, -.80), (.08, -.72), (0, -.70)]; made("apple", [spun(prof, "red", 28, wave=lambda a, z: 1 + .035 * math.cos(a * 5) * (1 if z < 0 else .3)), tube([(0, 0, .78), (.03, 0, 1.0), (.10, 0, 1.18)], [.035, .03, .045], "stem", 7), slab([(0, 0), (.16, .14), (.42, .18), (.62, .0), (.40, -.10), (.16, -.10)], .02, "leaf", 0, at=(.05, 0, 1.0), rot=(.3, -.35, .2))], 60)
    made("pie", pie_parts(), 50)
    made("fork", [tube([(0, 0, 0), (0, .02, 1.0), (0, 0, 2.2), (0, -.04, 2.8), (0, .05, 3.1)], [.13, .11, .07, .06, .09], "steel", 12, flat=.5, up=(0, 1, 0)), slab([(-.30, 0), (.30, 0), (.34, .5), (-.34, .5)], .06, "steel", .02, at=(0, .10, 3.05), rot=(-.18, 0, 0))] + [tube([(x, .18 + 0, 3.5), (x, .20, 4.0), (x, .10, 4.5)], [.055, .05, .02], "steel", 8) for x in (-.27, -.09, .09, .27)], 50)
    made("mill", [spun([(0, 0), (.62, 0), (.66, .10), (.56, .28), (.40, .7), (.36, 1.1), (.46, 1.5), (.58, 1.72), (.60, 1.86), (.40, 1.98)], "wood", 30), spun([(.44, 1.96), (.46, 2.02), (.44, 2.08)], "steel", 30), spun([(.42, 2.06), (.60, 2.2), (.62, 2.45), (.46, 2.78), (.20, 2.95), (0, 3.0)], "wood", 30), ball(V(0, 0, 3.10), .15, "steel", 14)], 50)
    # his own tree, grown from one seed: peppers. `part` is how late a piece grows, 0 to 40
    r = np.random.default_rng(12); t = []; ends = []
    def grow(p, d, l, w, lv, born):
        q = [p.copy()]
        for i in range(5): d = (d + V(*r.normal(0, .13, 3)) + V(0, 0, .05)).normalized(); p = p + d * l / 5; q.append(p.copy())
        t.append(tube(q, list(np.linspace(w, w * .62, 6)), "wood", max(5, 11 - lv * 2), int(born)))
        if lv < 3:
            for k in range(3 if lv else 5): a = r.uniform(0, TAU); s = d.orthogonal().normalized(); s.rotate(Matrix.Rotation(a, 3, d)); grow(q[-1 - (k % 2)], (d * .75 + s * .8).normalized(), l * r.uniform(.62, .82), w * .55, lv + 1, born + 7)
        else: ends.append((p.copy(), born + 6))
    grow(V(0, 0, 0), V(0, 0, 1), 2.4, .30, 0, 2)
    for i, (p, b) in enumerate(ends):
        for k in range(3): v = V(*r.normal(0, .22, 3)); t.append(slab([(0, 0), (.10, .12), (.09, .30), (0, .46), (-.09, .30), (-.10, .12)], .015, "leaf", 0, at=p + v, rot=(r.uniform(-1.4, 1.4), r.uniform(0, 6), r.uniform(0, 6)), part=int(min(40, b + k))))
        if i % 3 == 0: c = p + V(0, 0, -.06); t += [tube([c, c + V(.01, 0, -.12), c + V(.03, 0, -.30), c + V(.09, 0, -.46)], [.03, .065, .05, .006], "red", 8, 40), ball(c, (.04, .04, .03), "leaf", 7, part=40)]
    t += [tube([(math.cos(a) * .2, math.sin(a) * .2, .25), (math.cos(a) * .55, math.sin(a) * .55, .05), (math.cos(a) * 1.1, math.sin(a) * 1.1, -.12)], [.14, .10, .03], "wood", 7, 1) for a in (TAU * i / 6 + .3 for i in range(6))]; made("tree", t, 50, reach=.8)
    made("lighter", [box((0, 0, .75), (.62, .24, 1.5), "red", .09, seg=3), box((0, 0, 1.62), (.60, .25, .26), "steel", .03), spun([(0, .10), (.11, .10), (.12, 0), (.11, -.10), (0, -.10)], "steel", 16, at=(-.12, 0, 1.82), rot=(math.pi / 2, 0, 0)), box((.19, 0, 1.80), (.22, .20, .10), "stem", .03, rot=(0, .2, 0)), spun([(0, 0), (.08, .10), (.11, .24), (.07, .44), (0, .72)], "flame", 12, at=(-.02, 0, 1.92))], 50)
    made("garlic", [spun([(0, .02), (.30, 0), (.52, .16), (.56, .38), (.40, .64), (.14, .80), (.07, 1.0), (.09, 1.22), (.05, 1.24)], "cream", 30, wave=lambda a, z: 1 + (.10 * abs(math.sin(a * 3)) - .05) * (1 if z < .8 else 0)), tube([(math.cos(a) * .10, math.sin(a) * .10, 0) for a in (0, 2, 4)] + [(0, 0, -.06)], .03, "stem", 5)], 60)
    made("frame", [box((s * 2.0, 0, 2.2), (.24, .3, 4.6), "cream", .03) for s in (-1, 1)] + [box((0, 0, z), (4.24, .3 + (.3 if z < .1 else 0), .24), "cream", .03) for z in (0, 4.4)] + [box((0, 0, 2.2), (.12, .16, 4.4), "cream", .02), box((0, 0, 2.4), (4, .16, .12), "cream", .02)] + [slab([(0, 0), (1.15, 0), (1.0, -1.1), (.55, -2.1), (.35, -3.6), (0, -3.8)] if s > 0 else [(0, 0), (0, -3.8), (-.35, -3.6), (-.55, -2.1), (-1.0, -1.1), (-1.15, 0)], .10, "red", .02, at=(-s * 2.1, -.25, 4.4)) for s in (-1, 1)], 40)


def gates():
    horse()
    # one leaf of a pair: hung on the left, 1 wide to the middle. Ironwork in front of light
    S = lambda c, r, a0, a1, n=14, sh=1.0: [(c[0] + math.cos(a) * r * (1 - sh * .0), 0, c[1] + math.sin(a) * r) for a in np.linspace(a0, a1, n)]
    spiral = lambda cx, cz, r, a0, turns, d, n=22: [(cx + math.cos(a0 + d * TAU * turns * u) * r * (1 - .86 * u), 0, cz + math.sin(a0 + d * TAU * turns * u) * r * (1 - .86 * u)) for u in np.linspace(0, 1, n)]
    top = lambda x: 5.2 + 1.5 * math.sin(min(1, x / 2.4) * math.pi / 2); g = [tube([(0, 0, 0), (0, 0, 5.2)], .10, "gilt", 10), tube([(2.4, 0, 0), (2.4, 0, 6.7)], .085, "gilt", 10), tube([(x, 0, top(x)) for x in np.linspace(0, 2.4, 12)], .085, "gilt", 10)] + [tube([(0, 0, z), (2.4, 0, z)], .07, "gilt", 8) for z in (.12, 1.7, 4.0)]
    for i in range(1, 8): x = i * .3; g += [tube([(x, 0, .12), (x, 0, 1.7)], .030, "gilt", 6), tube([(x, 0, 4.0), (x, 0, top(x) + .30)], .030, "gilt", 6), spun([(0, .34), (.05, .18), (.09, .08), (.03, 0)], "gilt", 8, at=(x, 0, top(x) + .26))]
    for sx, x in ((1, .62), (-1, 1.78)):
        for sz, z in ((1, 2.35), (-1, 3.35)): g += [tube(spiral(x, z, .50, math.pi * (.5 if sz > 0 else 1.5), 1.35, sx * sz), [.045] * 21 + [.07], "gilt", 7, up=(0, 1, 0)), ball(V(x, 0, z), .085, "rose", 10)]
    g += [tube([(math.cos(a) * .42 + 1.2, 0, math.sin(a) * .42 + 2.85) for a in (TAU * i / 28 for i in range(28))], .05, "gilt", 8, closed=True, up=(0, 1, 0)), slab([(math.sin(math.pi * i / 5) * (.34 if i % 2 == 0 else .15) + 1.2, math.cos(math.pi * i / 5) * (.34 if i % 2 == 0 else .15) + 2.85) for i in range(10)], .10, "gilt", .02), ball(V(2.28, -.12, 2.85), .10, "rose", 10)]; made("gate", g, 60)
    c = spun([(.42, 0), (.42, 6.6)], "candya", 32); bm = bmesh.new(); n, h = 32, 44; rows = [[bm.verts.new((math.cos(TAU * i / n) * .42, math.sin(TAU * i / n) * .42, 6.6 * j / h)) for i in range(n)] for j in range(h + 1)]; quads = {}
    for j in range(h):
        for i in range(n): quads[bm.faces.new((rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]))] = (((i / n * 4) + j / h * 7) % 1) < .5
    bpy.data.objects.remove(c); bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) == 2 and quads.get(e.link_faces[0]) != quads.get(e.link_faces[1])]); bm.verts.index_update(); red = [v.index for v in bm.verts if v.link_faces and quads.get(v.link_faces[0])]; cane = tag(new("cane", bm), "candyb"); a = cane.data.attributes["mat"].data; ka = mat("candya")
    for i in red: a[i].value = ka
    made("pillar", [cane, spun([(0, 0), (.66, 0), (.70, .10), (.60, .22), (.50, .34)], "gilt", 24), spun([(.44, 6.5), (.60, 6.7), (.66, 6.9), (.50, 7.0), (0, 7.02)], "gilt", 24), ball(V(0, 0, 7.55), .55, "gilt", 24), spun([(0, .5), (.05, .3), (.08, 0)], "gilt", 10, at=(0, 0, 8.05))], 45)
    st = lambda r, k: [(math.sin(math.pi * i / 5) * r * (1 if i % 2 == 0 else k), math.cos(math.pi * i / 5) * r * (1 if i % 2 == 0 else k)) for i in range(10)]
    felt = slab(st(.5, .52), .16, "felt", .022); made("star", [felt] + [tube([(x * .82 + (X - x) * .82 * u0, -.085, z * .82 + (Z - z) * .82 * u0), (x * .82 + (X - x) * .82 * u1, -.085, z * .82 + (Z - z) * .82 * u1)], .009, "thread", 4) for (x, z), (X, Z) in zip(st(.5, .52), st(.5, .52)[1:] + st(.5, .52)[:1]) for u0, u1 in ((.08, .24), (.40, .58), (.74, .90))], 50)
    made("rosette", [spun([(0, .05), (.22, .05), (.24, .0)], "gilt", 24, rot=(math.pi / 2, 0, 0)), slab(st(.17, .45), .13, "candyb", .01)] + [slab([(-.055, .18), (.055, .18), (.085, .42), (-.085, .42)], .02, "candya", 0, rot=(.25, TAU * i / 16, 0)) for i in range(16)] + [slab([(-.09, 0), (.09, 0), (.12, -.75), (0, -.62), (-.12, -.75)], .02, "candya", 0, at=(s * .10, .03, -.15), rot=(0, -s * .22, 0)) for s in (-1, 1)], 40)
    m = [(math.cos(a), math.sin(a)) for a in np.linspace(.70, TAU - .70, 26)] + [(math.cos(a) * .731 + .42, math.sin(a) * .731) for a in np.linspace(TAU - 1.079, 1.079, 20)[1:-1]]; made("crescent", [slab(m, .24, "milk", .03), tube([(-.62, -.13, .08), (-.55, -.15, .03), (-.47, -.14, .08)], .018, "thread", 5), ball(V(-.36, -.13, -.14), (.05, .02, .03), "rose", 8)], 60)
    made("hoop", [tube([(math.cos(t) * 1.6, math.sin(t) * 1.6, 0) for t in (TAU * i / 48 for i in range(48))], .055, "wood", 9, closed=True), tube([(-1.6, 0, 0), (1.6, 0, 0)], .045, "wood", 8), tube([(0, -1.6, 0), (0, 1.6, 0)], .045, "wood", 8), ball(V(0, 0, .02), .12, "mint", 14)] + [tube([(math.cos(a) * 1.6, math.sin(a) * 1.6, 0), (0, 0, 2.2)], .008, "thread", 4) for a in (0, TAU / 4, TAU / 2, TAU * 3 / 4)] + [tube([(0, 0, 2.2), (0, 0, 6)], .008, "thread", 4)] + [ball(V(math.cos(a) * 1.6, math.sin(a) * 1.6, 0), .085, "mint" if i % 2 else "rose", 10) for i, a in enumerate((TAU * k / 8 for k in range(8)))], 60)
    made("curtain", [tag(new("cloth", (lambda bm, R: ([bm.faces.new((R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i])) for j in range(16) for i in range(20)], bm)[1])(*(lambda bm: (bm, [[bm.verts.new((i / 20 * 1.6, .09 * math.sin(i * 1.55) * (.4 + .6 * j / 16), -j / 16 * 4)) for i in range(21)] for j in range(17)]))(bmesh.new()))), "milk")], 180)


def road():
    horse()
    r = np.random.default_rng(8)
    for k in range(3):
        n = 9; o = [((3.1 + r.uniform(-.25, .3)) * math.copysign(abs(math.cos(a)) ** .55, math.cos(a)), (1.35 + r.uniform(-.12, .16)) * math.copysign(abs(math.sin(a)) ** .55, math.sin(a))) for a in (TAU * i / n + .2 for i in range(n))]; s = slab(o, .55, "sand", .09, rot=(math.pi / 2, 0, 0), seg=2)
        b = [move(slab([(x * f, z * f) for x, z in o], h, m, .05, rot=(math.pi / 2, 0, 0)), at=(0, 0, z0)) for f, h, m, z0 in ((.97, .30, "rust", -.40), (.86, .34, "sand", -.70), (.62, .40, "rust", -1.0))]; made(f"slab{k}", [move(s, at=(0, 0, -.275))] + b, 35)
    for k in range(2):
        o = []; w = 1.0
        for i, h in enumerate((.9, .5, .7, .35, .8, .3)): z = sum((.9, .5, .7, .35, .8, .3)[:i]); w = (1.5, 1.22, 1.12, 1.18, 1.02, 1.08)[i] * (1 if k == 0 else .62); o.append(move(slab([(math.cos(a) * w * (1 + .10 * math.sin(a * 3 + k + i) + .06 * math.sin(a * 7 + i * 2)), math.sin(a) * w * .8 * (1 + .10 * math.cos(a * 2 + k))) for a in (TAU * j / 22 for j in range(22))], h * (1 if k == 0 else 1.5), "sand" if i % 2 else "rust", .05, rot=(math.pi / 2, 0, 0)), at=(0, 0, (z + h / 2) * (1 if k == 0 else 1.5))))
        made(f"mesa{k}", o, 40)
    made("post", [tube([(0, 0, -.3), (.03, 0, .7), (.0, .03, 1.5)], [.10, .09, .085], "wood", 7), tube([(-1.6, 0, 1.15), (0, .05, 1.2), (1.6, 0, 1.12)], .035, "wood", 6), tube([(-1.6, 0, .62), (0, .05, .66), (1.6, 0, .6)], .035, "wood", 6)], 50)
    # a hand out of the dark, that never quite gets there
    f = [tube([(x, 0, .55), (x * 1.25, -.05, .95), (x * 1.42, -.16, 1.28), (x * 1.45, -.36, 1.50 - abs(x) * .3)], [.10, .085, .07, .03], "dark", 10) for x in (-.27, -.09, .10, .28)] + [tube([(.24, -.04, .22), (.52, -.10, .48), (.60, -.26, .72)], [.12, .09, .035], "dark", 10), ball(V(0, 0, .35), (.36, .16, .34), "dark", 18), tube([(0, 0, .2), (.02, .02, -.6), (-.05, .05, -2.0)], [.21, .17, .26], "dark", 14)]; made("hand", [fuse(f, .045, "dark", 5, 700)], 180)
    # the box he starts in: a floor and four walls that fall open. Parts 1 to 4 walls, 5 to 8 flaps
    c = [box((0, 0, 0), (4, 4, .06), "card", 0)]; piv = [(0, 0, 0)]; fl = []
    for i in range(4):
        a = i * math.pi / 2; w = [box((0, -2, 1.5), (4, .06, 3), "card", 0, part=1 + i)] + [box((x, -2.035, .5), (.03, .01, .8), "tape", 0, part=1 + i) for x in ((-1.2, -.9, -.6) if i == 0 else ())] + ([slab([(-.3, 0), (.3, 0), (0, .5)], .012, "tape", 0, at=(1.1, -2.035, 1.9), part=1), box((1.1, -2.035, 1.7), (.16, .012, .45), "tape", 0, part=1)] if i == 0 else []); fl = [box((0, -1.02, 3.0), (3.96, 1.95, .05), "card", 0, part=5 + i), box((0, -.06 if i % 2 == 0 else -.1, 3.035), (3.9, .16, .012), "tape", 0, part=5 + i)]; c += [move(x, rot=(0, 0, a)) for x in w + fl]
    for h in (0, 3): piv += [(math.cos(i * math.pi / 2 - math.pi / 2) * 2, math.sin(i * math.pi / 2 - math.pi / 2) * 2, h) for i in range(4)]
    made("box", c, 30, piv)


WORLDS = {"vases": vases, "table": table, "gates": gates, "road": road}
