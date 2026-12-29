"""The things of worlds nine to twelve."""
import math
from kit import *
from things_a import horse


def shaft():
    horse()
    f = [box((s * .72, 0, 1.2), (.13, .22, 2.4), "frame", .025) for s in (-1, 1)] + [box((0, 0, 2.38), (1.56, .24, .15), "frame", .025), box((0, -.05, .02), (1.78, .40, .11), "frame", .03), box((0, 0, 2.52), (1.74, .32, .12), "frame", .04)]
    # the two halves slide, and the glass is a part of its own, so that it can go. Parts 1 lower sash, 2 upper, 3 glass
    for p, y, z in ((1, -.05, .62), (2, .05, 1.74)): f += [box((s * .61, y, z), (.09, .06, 1.14), "frame", .015, part=p) for s in (-1, 1)] + [box((0, y, z + s * .54), (1.30, .06, .09), "frame", .015, part=p) for s in (-1, 1)] + [box((0, y, z), (.04, .05, 1.06), "frame", .008, part=p)]
    f += [box((0, -.10, 1.10), (.14, .05, .05), "brass", .015, part=1)]; made("sash", f, 40)
    # the glass by itself, already broken along its lines: each piece knows its own middle
    pts = RNG.uniform((-.56, .10), (.56, 1.12), (13, 2)); sh = []
    for i, c in enumerate(pts):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5); bm.transform(Matrix.Translation((0, .61, 0)) @ Matrix.Diagonal((1.14, 1.04, 1, 1)))
        for j, d in enumerate(pts):
            if i != j: n = V(*(d - c), 0); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=V(*((c + d) / 2), 0), plane_no=n, clear_outer=True)
        if not bm.faces: bm.free(); continue
        r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, .02), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = tag(new("piece", bm), "glass", len(sh)); move(o, rot=(math.pi / 2, 0, 0)); sh.append(o)
    mids = [[float(sum(v.co[k] for v in o.data.vertices) / len(o.data.vertices)) for k in range(3)] for o in sh]; made("panes", sh, 20, mids, ao=False)
    made("vial", [spun([(0, 0), (.62, .02), (.92, .22), (1.0, .62), (.90, 1.05), (.55, 1.42), (.30, 1.66), (.27, 1.95), (.36, 2.02), (.36, 2.10), (.24, 2.12)], "glass", 32), spun([(0, .06), (.58, .08), (.86, .26), (.93, .62), (.85, .98), (0, .98)], "cure", 32), spun([(.20, 1.98), (.21, 2.12), (.27, 2.40), (.22, 2.48), (0, 2.5)], "cork", 20), tube([(math.cos(t) * .31, math.sin(t) * .31, 1.76) for t in (TAU * i / 24 for i in range(24))], .035, "brass", 7, closed=True), slab([(-.20, 0), (.20, 0), (.22, -.44), (0, -.54), (-.22, -.44)], .03, "paper", .01, at=(.0, -.42, 1.62), rot=(-.55, .12, 0))], 50)
    made("lantern", [spun([(0, .62), (.17, .58), (.255, .44), (.27, .30), (.27, .02), (.29, .02), (.29, -.02), (.27, -.02)], "capa", 20), spun([(.27, -.02), (.27, -.30), (.255, -.44), (.17, -.58), (0, -.62)], "capb", 20), tube([(0, 0, .60), (0, 0, .78)], .012, "brass", 5), tube([(math.cos(t) * .06, 0, .84 + math.sin(t) * .06) for t in (TAU * i / 12 for i in range(12))], .012, "brass", 5, closed=True, up=(0, 1, 0))], 50)
    d = [box((0, 0, 1.15), (1.16, .10, 2.3), "door", .02)] + [box((x, -.06, z), (.40, .03, h), "door", .02) for x in (-.27, .27) for z, h in ((.50, .62), (1.24, .62), (1.92, .46))] + [ball(V(.47, -.12, 1.05), .055, "brass", 12), box((0, -.09, 1.62), (.12, .06, .08), "brass", .015), tube([(math.cos(t) * .09, -.13, 1.52 + math.sin(t) * .09) for t in (TAU * i / 18 for i in range(18))], .018, "brass", 6, closed=True, up=(0, 1, 0))] + [box((s * .68, 0, 1.2), (.18, .22, 2.5), "frame", .03) for s in (-1, 1)] + [box((0, 0, 2.44), (1.7, .26, .20), "frame", .04), box((0, -.16, 0), (1.3, .5, .08), "paper", .02), box((.30, -.075, .92), (.30, .02, .07), "brass", .008)]; made("front", d, 40)
    v = []; r = np.random.default_rng(5); p = V(0, 0, 0); path = [p.copy()]
    for i in range(22): p = p + V(r.uniform(-.14, .14), r.uniform(-.02, .02), -.17); path.append(p.copy())
    v.append(tube(path, list(np.linspace(.03, .010, 23)), "stem", 5))
    for i, q in enumerate(path[1:]):
        for s in (-1, 1):
            if r.random() < .8: k = r.uniform(.12, .22); v.append(slab([(0, 0), (.45, .22), (.40, .55), (.12, .50), (0, 1), (-.12, .50), (-.40, .55), (-.45, .22)], .03, "leaf", 0, at=q + V(s * .06, -.05, 0), rot=(r.uniform(-.5, .2), r.uniform(1.8, 4.4), r.uniform(-.4, .4)))); move(v[-1], at=q, size=k); move(v[-1], at=-q * k * 1.0 + V(0, 0, 0)) if False else None
    for o in v[1:]:
        c = sum((x.co for x in o.data.vertices), V(0, 0, 0)) / len(o.data.vertices); o["c"] = 0
    made("ivy", v, 60, ao=False)


def stairs():
    horse()
    def flight(at, steps, d, m="chalk", w=1.2, rise=.2, run=.28):
        """d: 0 to 3, quarter turns: which way it climbs."""
        o = [box((0, (i + .5) * run, (i + 1) * rise - (rise * (i + 1) + .0) / 2 if i < 2 else (i + 1) * rise - .32), (w, run + .02, rise * (i + 1) if i < 2 else .64), m, .012, seg=1) for i in range(steps)]; return [move(x, at=at, rot=(0, 0, d * math.pi / 2)) for x in o]
    arch = lambda w, h, n=12: [(-w, 0), *[(-w * math.cos(math.pi * i / n), h + w * math.sin(math.pi * i / n)) for i in range(n + 1)], (w, 0)]
    wall = lambda w, h, at, d, holes, m="chalk", t=.35: move(slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], t, m, .015, holes=holes, seg=1), at=at, rot=(0, 0, d * math.pi / 2))
    made("flight", flight((0, 0, 0), 9, 0), 30); made("archway", [wall(2.4, 3.2, (0, 0, 0), 0, [[(x, z + .02) for x, z in arch(.75, 1.5)]]), box((0, 0, 3.28), (2.7, .62, .16), "chalk", .03), box((0, 0, .04), (2.7, .62, .08), "chalk", .02)], 30)
    # the house: a landing on every side of a well, and a flight from each to the next, so that going round only ever goes up
    o = []; R = 3.6; L = 1.9
    for lv in range(2):
        z = lv * 5.2
        for k in range(4):
            a = k * math.pi / 2; c = V(math.cos(a + math.pi / 4) * R * 1.414, math.sin(a + math.pi / 4) * R * 1.414, z + k * 1.3); o += [box(c, (L, L, .5), "chalk", .03), box(c + V(0, 0, -1.9 - k * .4), (1.3, 1.3, 3.4 + k * .8), "chalk", .03)]
            q = a + math.pi * .75; s = c + V(math.cos(q + 0) * 0, 0, 0); st = c + V(-math.sin(a + math.pi / 4) * 0, 0, .25); dr = V(*(round(x) for x in (-1 if k == 0 else 0 if k in (1, 3) else 1, -1 if k == 1 else 1 if k == 3 else 0, 0))); turn_ = {(-1, 0): 1, (0, -1): 2, (1, 0): 3, (0, 1): 0}[(int(dr.x), int(dr.y))]; o += flight(st + dr * L / 2, 6, turn_, rise=.2167, run=.885, w=1.35)
    for k in range(4): a = k * math.pi / 2; o += [wall(4.4, 4.6, (math.cos(a) * 5.4, math.sin(a) * 5.4, 1.4 + k * 1.1), k + 1, [[(x + dx, z + .6) for x, z in arch(.5, 1.5)] for dx in (-1.1, 1.1)], ("chalk", "blush", "powder", "chalk")[k])]
    o += [box((0, 0, 4.4), (2.4, 2.4, 9.5), "powder", .03)] + [box((s * 1.18 if ax else 0, 0 if ax else s * 1.18, z), (.06 if ax else .75, .75 if ax else .06, 1.2), "window", 0) for ax in (0, 1) for s in (-1, 1) for z in (2.2, 6.4)] + [box((0, 0, 9.3), (3.0, 3.0, .4), "blush", .05), spun([(1.3, 0), (1.25, .7), (.95, 1.25), (.5, 1.6), (0, 1.75)], "blush", 28, at=(0, 0, 9.5)), ball(V(0, 0, 11.35), .16, "chalk", 12)]
    made("folly", o, 30, reach=2.4)
    made("tower", [box((0, 0, 3), (2, 2, 6), "chalk", .03), box((0, 0, 6.1), (2.4, 2.4, .3), "chalk", .04), spun([(1.15, 0), (.0, 1.9)], "blush", 4, at=(0, 0, 6.25), rot=(0, 0, math.pi / 4))] + [box((0, -1.01, z), (.6, .05, 1.1), "window" if z < 4 else "powder", 0) for z in (1.7, 4.4)] + [box((s * .42, -1.03, z), (.10, .10, 1.3), "chalk", .02) for s in (-1, 1) for z in (1.7, 4.4)], 30)
    car = [box((0, 0, .46), (1.02, 2.2, .42), "car", .13, seg=3), box((0, .12, .82), (.88, 1.12, .40), "car", .15, seg=3), box((0, .12, .84), (.90, .84, .24), "glass", .05), box((0, .12, .84), (.74, 1.15, .24), "glass", .05)] + [spun([(0, .12), (.13, .12), (.24, .10), (.25, 0), (.24, -.10), (0, -.10)], "tyre", 18, at=(s * .50, y, .25), rot=(0, math.pi / 2, 0)) for s in (-1, 1) for y in (-.68, .68)] + [ball(V(s * .34, -1.09, .50), (.11, .05, .10), "beam", 12) for s in (-1, 1)] + [box((s * .34, 1.10, .50), (.20, .03, .09), "tail", .01) for s in (-1, 1)] + [box((0, -1.10, .32), (1.0, .08, .09), "tyre", .03)]; made("car", car, 50)
    f = [tube([(0, 0, 0), (.02, 0, .5), (.10, 0, 1.0)], [.014, .010, .003], "quill", 5)]; n = 14; bm = bmesh.new(); rows = [[bm.verts.new((.10 * u * u + s * .15 * math.sin(math.pi * min(1, u * 1.02)) ** .7 * (1 + .1 * (j % 2)), abs(s) * .03, .14 + u * .86)) for s in (-1, 0, 1)] for j, u in ((j, j / n) for j in range(n + 1))]
    for a, b in zip(rows, rows[1:]):
        for i in range(2): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    made("feather", f + [tag(new("vane", bm), "quill")], 80, ao=False)


def tide():
    horse()
    # a jellyfish that is a champagne coupe the wrong way up. Part 1: ribbons
    j = [spun([(0, .62), (.30, .60), (.62, .50), (.86, .30), (.98, .02), (.955, .0), (.83, .26), (.58, .44), (.26, .53), (0, .54)], "glass", 32), tube([(0, 0, .6), (0, 0, 1.35)], [.05, .045], "glass", 10), spun([(.05, 1.33), (.10, 1.37), (.42, 1.42), (.44, 1.45), (0, 1.47)], "glass", 26), spun([(0, .50), (.24, .49), (.52, .40), (.56, .36), (0, .33)], "wine", 24)]
    for i in range(7):
        a = TAU * i / 7; c = V(math.cos(a), math.sin(a), 0); w = V(-math.sin(a), math.cos(a), 0); bm = bmesh.new(); rows = [[bm.verts.new(c * (.52 + .12 * math.sin(u * 9 + i)) + w * (s * .07 * (1 - u * .7) + .08 * math.sin(u * 7 + i * 2)) + V(0, 0, .15 - 2.7 * u)) for s in (-1, 1)] for u in np.linspace(0, 1, 16)]
        for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], p[1], q[1], q[0]))
        j.append(tag(new("ribbon", bm), "ribbon", 1))
    made("jelly", j, 60, ao=False)
    hull = [(.0, -1.65), (.36, -1.05), (.55, -.35), (.60, .35), (.52, 1.05), (.38, 1.5)]; bm = bmesh.new(); rows = []
    for w, y in hull: k = .62 if y < -1.4 else .5; rows.append([bm.verts.new((math.sin(a) * max(w, .02), y, .02 + (k + .04 * y * y * .3) * (1 - math.cos(a) ** 1.4) if abs(a) <= math.pi / 2 else 0)) for a in np.linspace(-math.pi / 2, math.pi / 2, 11)])
    for a, b in zip(rows, rows[1:]):
        for i in range(10): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.reverse_faces(bm, faces=bm.faces) if sum(f.normal.z for f in bm.faces) > 0 else None; o = tag(new("hull", bm), "boat"); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .05; m.offset = -1; solid(o)
    boat = [o] + [box((0, y, .40), (w * 1.8, .24, .04), "bench", .01) for y, w in ((-.7, .42), (.2, .56), (1.05, .48))] + [tube([(s * .55, .1, .56), (s * 1.0, .0, .50), (s * 1.75, -.1, .30)], .024, "bench", 7) for s in (-1, 1)] + [slab([(-.09, 0), (.09, 0), (.07, .5), (-.07, .5)], .025, "bench", .008, at=(s * 1.75, -.1, .30), rot=(0, s * 1.88, 0)) for s in (-1, 1)] + [tube([(0, 1.38, .55), (0, 1.38, 1.05)], .02, "bench", 6), ball(V(0, 1.38, 1.12), .09, "lamp", 12)]; made("boat", boat, 45)
    b = [spun([(0, -1.2), (.12, -1.1), (.20, -.5), (.62, -.35), (.80, -.12), (.80, .16), (.62, .34), (.34, .42)], "buoy", 26), spun([(.805, .08), (.815, .02), (.805, -.04)], "stripe", 26)] + [tube([(math.cos(a) * .42, math.sin(a) * .42, .38), (math.cos(a) * .22, math.sin(a) * .22, 1.45)], .03, "bench", 6) for a in (TAU * i / 4 + .4 for i in range(4))] + [spun([(0, .34), (.07, .33), (.12, .24), (.14, .08), (.20, .0), (.17, -.01), (0, .05)], "gilt", 18, at=(0, 0, .85), part=1), ball(V(0, 0, .82), .045, "gilt", 8, part=1), spun([(.24, 0), (.26, .05), (.0, .06)], "bench", 16, at=(0, 0, 1.43)), ball(V(0, 0, 1.60), (.13, .13, .16), "lamp", 14), spun([(.17, 0), (0, .15)], "buoy", 14, at=(0, 0, 1.75))]; made("buoy", b, 45, [(0, 0, 0), (0, 0, 1.2)])
    made("pearl", [ball(V(0, 0, 0), 1, "pearl", 20)], 180, ao=False)


def wings():
    horse()
    def wing(s, p, at, l=1.5, m="wing"):
        out = []
        for row, (n, k, wd, z) in enumerate(((8, 1, .20, 0), (7, .66, .18, .05), (6, .38, .15, .10))):
            for i in range(n): u = i / (n - 1); a = -1.05 + 1.25 * u; r = l * k * (.62 + .38 * math.sin(u * 1.8)); b = V(s * (.12 + u * .42 * l * k), 0, .10 + .30 * u * l * .5 + z); out.append(move(slab([(-wd / 2, 0), (wd / 2, 0), (wd * .42, r * .86), (0, r), (-wd * .42, r * .86)], .03, m if (i + row) % 3 else "tip", .008), at=V(*at) + b + V(0, -.028 * row, 0), rot=(0, s * (math.pi / 2 - a), 0)))
            for o in out: tag(o, "wing" if row == 0 else m, p) if False else None
        for o in out: o.data.attributes["part"].data.foreach_set("value", np.full(len(o.data.vertices), p, float))
        return out + [tube([V(*at) + V(0, .01, .05), V(*at) + V(s * .35 * l, .01, .24 * l), V(*at) + V(s * .62 * l, .01, .30 * l)], [.09, .075, .04], "wing", 9, p)]
    def pair(at, l=1.5): return wing(-1, 1, (-at[0], at[1], at[2]), l) + wing(1, 2, at, l), [(0, 0, 0), (-at[0], at[1], at[2]), at]
    w, piv = pair((.62, .30, .95)); made("chair", [box((0, 0, .46), (1.1, .95, .30), "red", .10, seg=3), box((0, -.05, .66), (.80, .80, .18), "cream", .08, seg=3), box((0, .42, 1.10), (1.1, .26, 1.1), "red", .12, rot=(-.14, 0, 0), seg=3)] + [box((s * .52, -.02, .74), (.24, .95, .42), "red", .11, seg=3) for s in (-1, 1)] + [tube([(s * .42, y, .32), (s * .45, y * 1.1, 0)], [.05, .03], "ink", 8) for s in (-1, 1) for y in (-.36, .38)] + w, 50, piv)
    w, piv = pair((1.05, .30, 1.05), 1.7); seat = lambda x: [box((x, 0, .50), (.82, .80, .20), "sky", .07, seg=3), box((x, .38, 1.12), (.78, .18, 1.12), "sky", .08, rot=(-.16, 0, 0), seg=3), box((x, .42, 1.72), (.52, .12, .26), "cream", .05, rot=(-.16, 0, 0), seg=3)]; made("seats", seat(-.45) + seat(.45) + [box((x, -.02, .76), (.10, .72, .09), "ink", .03) for x in (-.92, 0, .92)] + [box((0, .1, .28), (1.7, .5, .10), "ink", .03)] + [box((-.45, -.12, .62), (.10, .5, .02), "tip", .005), box((.45, -.12, .62), (.10, .5, .02), "tip", .005)] + w, 50, piv)
    w, piv = pair((1.05, .1, 1.1), 2.0); h = [box((0, 0, .85), (2.0, 1.7, 1.5), "cream", .03), slab([(-1.0, 1.6), (1.0, 1.6), (0, 2.45)], 1.7, "cream", .01)] + [box((s * .56, 0, 2.02), (1.5, 2.0, .10), "red", .02, rot=(0, s * .705, 0)) for s in (-1, 1)] + [box((0, -.87, .55), (.42, .05, .9), "sky", .01), box((-.62, -.87, 1.0), (.36, .05, .4), "tip", .01), box((.62, -.87, 1.0), (.36, .05, .4), "tip", .01), box((.55, .3, 2.45), (.26, .26, .7), "red", .02)]; made("home", h + w, 40, piv)
    # the balloon with happy, very red eyes
    pan = [spun([(0, 1.7), (.55, 1.62), (1.05, 1.32), (1.36, .82), (1.45, .25), (1.32, -.38), (.95, -.98), (.50, -1.42), (.34, -1.62), (.34, -1.70), (0, -1.70)], "cream", 48)]; at = pan[0].data.attributes["mat"].data
    for v in pan[0].data.vertices: at[v.index].value = mat("tip") if int((math.atan2(v.co.y, v.co.x) + math.pi) / TAU * 12) % 2 else mat("cream")
    lid = lambda s: move(spun([(0, .30), (.18, .24), (.27, .12), (.30, 0)], "sky", 18), at=(s * .46, -1.29, .56), rot=(math.pi / 2 - .25, 0, s * .34), size=(1, 1, .5)); face = []
    for s in (-1, 1): face += [ball(V(s * .46, -1.26, .48), (.29, .12, .25), "cream", 20, rot=(0, 0, s * .36)), ball(V(s * .45, -1.37, .42), (.12, .05, .12), "ink", 14, rot=(0, 0, s * .34)), ball(V(s * .46, -1.29, .62), (.31, .15, .17), "red", 18, rot=(0, 0, s * .36))] + [tube([(s * (.46 + d * .20), -1.375 + abs(d) * .03 + (.04 if d * s > 0 else 0), .44 - .05 * abs(d)), (s * (.46 + d * .13), -1.40, .42), (s * (.46 + d * .08), -1.405, .37)], [.012, .009, .004], "red", 4) for d in (-1, 1)]
    face += [tube([(math.sin(a) * .62, -1.40 * math.cos(a * .55) + .10 * a * a, -.10 - .26 * math.cos(a * 1.4)) for a in np.linspace(-1.0, 1.0, 13)], .035, "ink", 7)]
    ropes = [tube([(math.cos(a) * .34, math.sin(a) * .34, -1.66), (math.cos(a) * .33, math.sin(a) * .33, -2.35)], .014, "ink", 4) for a in (TAU * i / 6 for i in range(6))] + [spun([(0, -2.9), (.30, -2.9), (.36, -2.38), (.40, -2.34), (.34, -2.34), (.30, -2.40), (0, -2.42)], "wood", 20)]; made("balloon", pan + face + ropes, 60)
    made("plane", [tag(new("fold", (lambda bm: ([bm.faces.new([bm.verts.new(p) for p in f]) for f in (((0, -1.2, 0), (.80, .75, .16), (.10, .80, .10)), ((0, -1.2, 0), (-.10, .80, .10), (-.80, .75, .16)), ((0, -1.2, 0), (.10, .80, .10), (0, .70, -.34)), ((0, -1.2, 0), (0, .70, -.34), (-.10, .80, .10)))], bm)[1])(bmesh.new())), "cream")], 1, ao=False)
    made("kite", [slab([(0, 1.1), (.72, .28), (0, -1.1), (-.72, .28)], .03, "red", .005), slab([(0, .28), (.72, .28), (0, -1.1)], .034, "tip", 0, at=(0, 0, 0)), slab([(0, 1.1), (0, .28), (-.72, .28)], .034, "sky", 0), tube([(0, .03, 1.1), (0, .03, -1.1)], .02, "ink", 5), tube([(math.sin(u * 5) * .22 * u, 0, -1.1 - u * 2.2) for u in np.linspace(0, 1, 12)], .014, "ink", 4)] + [slab([(-.17, .09), (.17, -.09), (.17, .09), (-.17, -.09)], .03, "red" if i % 2 else "tip", 0, at=(math.sin(u * 5) * .22 * u, 0, -1.1 - u * 2.2)) for i, u in enumerate((.25, .5, .75, 1.0))], 40, ao=False)
    # it has come from Paris
    w, piv = pair((.42, .1, 1.7), 1.7); leg = lambda z: .95 * (1 - z / 4.6) ** 1.9 + .05; t = []
    for sx in (-1, 1):
        for sy in (-1, 1): t.append(tube([(sx * leg(z), sy * leg(z), z) for z in np.linspace(0, 4.4, 12)], list(np.linspace(.12, .035, 12)), "wood", 4))
    for z, k in ((.95, 1.35), (2.05, 1.5)): t.append(box((0, 0, z), (leg(z) * 2 * k, leg(z) * 2 * k, .13), "wood", .02))
    for i in range(11):
        z0, z1 = .15 + i * .36, .15 + (i + 1) * .36
        if i in (2, 5): continue
        for s in (-1, 1): t += [tube([(-leg(z0), s * leg(z0), z0), (leg(z1), s * leg(z1), z1)], .018, "wood", 4), tube([(leg(z0), s * leg(z0), z0), (-leg(z1), s * leg(z1), z1)], .018, "wood", 4), tube([(s * leg(z0), -leg(z0), z0), (s * leg(z1), leg(z1), z1)], .018, "wood", 4), tube([(s * leg(z0), leg(z0), z0), (s * leg(z1), -leg(z1), z1)], .018, "wood", 4)]
    for s in (-1, 1): t += [tube([(math.cos(a) * .74, s * .78, math.sin(a) * .62 + .10) for a in np.linspace(.1, math.pi - .1, 11)], .03, "wood", 5)]
    made("iron", t + [box((0, 0, 4.42), (.16, .16, .14), "wood", .02), tube([(0, 0, 4.4), (0, 0, 5.0)], [.03, .01], "wood", 5)] + w, 50, piv)
    made("cloud", [fuse([ball(V(*p), r, "cream", 20) for p, r in (((0, 0, 0), (1.0, .7, .62)), ((-.85, .05, -.12), (.70, .55, .46)), ((.88, 0, -.10), (.74, .56, .50)), ((-.35, -.08, .42), (.62, .55, .52)), ((.42, .05, .50), (.56, .5, .46)), ((1.45, .05, -.28), (.42, .38, .30)), ((-1.42, 0, -.28), (.42, .36, .30)))], .075, "cream", 8, 1500)], 180)
    made("pie", pie_parts() + pair((1.25, .1, .3), 1.5)[0], 50, pair((1.25, .1, .3), 1.5)[1])


def pie_parts():
    """Also in world fourteen, where it is the size of a stadium."""
    p = [spun([(0, 0), (1.05, 0), (1.12, .05), (1.32, .42), (1.40, .44), (1.38, .48), (1.28, .47), (0, .40)], "tin", 40), spun([(0, .50), (1.18, .46), (1.22, .42)], "filling", 40)] + [spun([(0, .10), (.07, .09), (.115, .04), (.115, -.04), (.07, -.09), (0, -.10)], "crust", 8, at=(math.cos(a) * 1.29, math.sin(a) * 1.29, .53), rot=(math.pi / 2, 0, a + .5)) for a in (TAU * i / 36 for i in range(36))] + [tube([(math.cos(t) * 1.25, math.sin(t) * 1.25, .50) for t in (TAU * i / 40 for i in range(40))], .085, "crust", 8, closed=True)]
    for k in range(-3, 4):
        c = k * .34; l = math.sqrt(1.24 ** 2 - c * c)
        for ax in (0, 1): p.append(tube([(u, c, .56 + .045 * math.cos(u / .34 * math.pi + (k + ax) * math.pi) - .10 * (abs(u) / 1.3) ** 4) if ax == 0 else (c, u, .56 + .045 * math.cos(u / .34 * math.pi + (k + ax) * math.pi) - .10 * (abs(u) / 1.3) ** 4) for u in np.linspace(-l, l, 17)], .032, "crust", 8, flat=1)); move(p[-1], size=1)
    return p


WORLDS = {"shaft": shaft, "stairs": stairs, "tide": tide, "wings": wings}
