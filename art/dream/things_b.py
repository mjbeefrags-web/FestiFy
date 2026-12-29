"""The things of worlds five to eight."""
import math
from kit import *
from things_a import horse


def nave():
    horse()
    ring = [(math.cos(a), math.sin(a)) for a in (TAU * i / 8 for i in range(8))]
    p = [spun([(.62, 0), (.66, .10), (.60, .20), (.62, .30), (.50, .42)], "stone", 24), spun([(.42, .3), (.40, 7.0)], "stone", 20)] + [tube([(x * .44, y * .44, .35), (x * .42, y * .42, 6.95)], .10, "stone", 8, caps=False) for x, y in ring] + [spun([(.52, 6.9), (.58, 6.98), (.54, 7.08), (.62, 7.35), (.86, 7.75), (.90, 7.95), (.90, 8.1), (0, 8.1)], "stone", 24)]
    p += [tube([(math.cos(a) * .58, math.sin(a) * .58, 7.12), (math.cos(a) * .74, math.sin(a) * .74, 7.45), (math.cos(a) * .92, math.sin(a) * .92, 7.60), (math.cos(a) * .90, math.sin(a) * .90, 7.42)], [.10, .11, .07, .03], "stone", 6) for a in (TAU * (i + .5) / 8 for i in range(8))]; made("pillar", p, 40, reach=1.6)
    # a pointed arch, from one pillar to the next, with the wall over it: 7 across, 4.2 up
    def pointed(w, h, n=14): r = (h * h + w * w) / (2 * w); a1 = math.asin(min(1, h / r)); L = [(w - r + r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, a1, n)]; return L + [(-x, z) for x, z in L[::-1][1:]]
    a = [slab([(-3.5, 0), (-3.5, 5.0), (3.5, 5.0), (3.5, 0)] + pointed(2.85, 3.9), .75, "stone", 0)] + [tube([(x, s * .40, z) for x, z in pointed(2.85 + d, 3.9 + d * 1.3, 18)], r, "stone", 8) for s in (-1, 1) for d, r in ((.06, .13), (.34, .08))] + [box((0, 0, 5.05), (7, 1.1, .28), "stone", .05), box((0, 0, 4.86), (7, .92, .12), "stone", .03)]
    a += [tube([(math.cos(t) * .42, s * .36, 4.35 + math.sin(t) * .42) for t in (TAU * i / 28 for i in range(28))], .06, "stone", 7, closed=True, up=(0, 1, 0)) for s in (-1, 1)] + [spun([(0, 0), (.40, 0)], "glassb", 16, at=(0, s * .385, 4.35), rot=(math.pi / 2, 0, 0)) for s in (-1, 1)]; made("arch", a, 35, reach=2)
    made("candle", [spun([(0, 0), (.085, 0), (.085, .04), (.080, .55), (.070, .60), (.045, .585), (0, .57)], "wax", 14, wave=lambda a, z: 1 + .06 * math.sin(a * 3 + z * 9)), tube([(.07, .02, .57), (.09, .025, .42), (.088, .02, .30)], [.018, .020, .012], "wax", 6), tube([(-.03, .07, .56), (-.035, .09, .47)], [.016, .014], "wax", 6), tube([(0, 0, .56), (.004, 0, .66)], .007, "wick", 5), spun([(0, .61), (.030, .66), (.036, .71), (.020, .80), (0, .90)], "flame", 10)], 60)
    # the rose window. `glassa` to `glassd` are lit from behind
    w = [tube([(math.cos(t) * r, 0, math.sin(t) * r) for t in (TAU * i / 72 for i in range(72))], q, "stone", 9, closed=True, up=(0, 1, 0)) for r, q in ((3.0, .20), (2.72, .08), (1.72, .09), (.62, .10))]
    for i in range(12):
        t = TAU * i / 12; w += [tube([(math.cos(t) * .62, 0, math.sin(t) * .62), (math.cos(t) * 1.72, 0, math.sin(t) * 1.72)], .055, "stone", 7)] + [tube([(math.cos(t + TAU / 24) * 2.22 + math.cos(u) * .40, 0, math.sin(t + TAU / 24) * 2.22 + math.sin(u) * .40) for u in (TAU * j / 18 for j in range(18))], .06, "stone", 6, closed=True, up=(0, 1, 0))]
        g = lambda r0, r1, a0, a1, n=5: [(math.cos(a_) * r1, math.sin(a_) * r1) for a_ in np.linspace(a0, a1, n)] + [(math.cos(a_) * r0, math.sin(a_) * r0) for a_ in np.linspace(a1, a0, n)]
        w += [slab(g(.62, 1.72, t + .03, t + TAU / 12 - .03), .03, "glassa" if i % 2 else "glassb", 0), slab([(math.cos(t + TAU / 24) * 2.22 + math.cos(u) * .38, math.sin(t + TAU / 24) * 2.22 + math.sin(u) * .38) for u in (TAU * j / 14 for j in range(14))], .03, "glassc" if i % 3 else "glassd", 0), slab(g(2.1, 2.72, t - .10, t + .10, 4), .02, "glassd", 0, at=(0, .03, 0))]
    w += [slab([(math.cos(u) * .6, math.sin(u) * .6) for u in (TAU * j / 20 for j in range(20))], .03, "glassd", 0)] + [tube([(0, 0, 0), (math.cos(t) * .6, 0, math.sin(t) * .6)], .035, "stone", 6) for t in (TAU * i / 6 for i in range(6))]; made("rose", w, 40)
    t = [box((0, .05, .62), (1.25, 1.15, .22), "gilt", .05), box((0, .05, .80), (1.05, .98, .20), "cushion", .09, seg=3), box((0, .62, 1.75), (1.20, .16, 2.2), "gilt", .05), box((0, .52, 1.75), (.88, .08, 1.6), "cushion", .04)] + [box((s * .66, .05, 1.12), (.14, 1.05, .14), "gilt", .04) for s in (-1, 1)] + [tube([(s * .66, -.46, 1.12), (s * .66, -.60, 1.06), (s * .66, -.55, .92), (s * .66, -.46, .95)], .07, "gilt", 8) for s in (-1, 1)] + [tube([(s * .54, y, .56), (s * .62, y * 1.08, .30), (s * .56, y * 1.02, 0)], [.10, .07, .09], "gilt", 9) for s in (-1, 1) for y in (-.42, .52)] + [spun([(0, .5), (.03, .46), (.10, .30), (.06, .18), (.11, .1), (0, 0)], "gilt", 12, at=(s * .55, .62, 2.85)) for s in (-1, 1)] + [slab([(-.6, 0), (.6, 0), (.42, .28), (.20, .30), (0, .72), (-.20, .30), (-.42, .28)], .14, "gilt", .03, at=(0, .62, 2.84)), box((0, -.2, .12), (1.7, 1.9, .22), "stone", .04)]; made("throne", t, 40)
    made("tv", [box((0, .05, .62), (1.25, .95, .98), "wood", .07, seg=3), box((-.12, -.44, .64), (.86, .06, .74), "wick", .05), spun([(0, .10), (.20, .085), (.36, .04), (.44, 0)], "screen", 20, at=(-.12, -.45, .64), rot=(math.pi / 2, 0, 0)), box((.47, -.44, .64), (.20, .05, .74), "gilt", .02)] + [spun([(0, .05), (.055, .05), (.06, 0)], "wick", 12, at=(.47, -.46, z), rot=(math.pi / 2, 0, 0)) for z in (.84, .66)] + [tube([(0, .1, 1.10), (s * .42, .15, 1.72)], .012, "gilt", 5) for s in (-1, 1)] + [tube([(s * .5, y, .14), (s * .56, y, 0)], [.05, .025], "wood", 7) for s in (-1, 1) for y in (-.3, .4)], 45)


def jungle():
    horse()
    def tiles(at, r, seg, m="mirror", part=0, sq=(1, 1, 1)):
        """A ball of flat mirrors, each its own way round."""
        out = bmesh.new(); rows = seg // 2; own = []
        for j in range(rows):
            la = math.pi * ((j + .5) / rows - .5); n = max(4, int(seg * math.cos(la)))
            for i in range(n):
                lo = TAU * i / n; c = V(math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)); u = V(-math.sin(lo), math.cos(lo), 0); w = c.cross(u); g = .90; a, b = math.cos(la) * math.pi / n * g, math.pi / rows / 2 * g; k = 1.012
                vs = [out.verts.new(V(*[(c * k + u * x + w * y)[q] * r * sq[q] for q in range(3)]) + at) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]; out.faces.new(vs); own += [float(RNG.random())] * 4
        o = tag(new("tiles", out), m, part); o.data.attributes["own"].data.foreach_set("value", own); return o
    # one piece of the crawler: a mirrorball with four feet. Parts 1 to 4: feet
    legs = lambda: [x for i, (s, y) in enumerate(((-1, -.30), (1, -.30), (-1, .30), (1, .30))) for x in (tube([(s * .55, y, -.62), (s * .78, y, -.92), (s * .82, y - .02, -1.12)], [.13, .11, .10], "skin", 9, 1 + i), ball(V(s * .84, y - .10, -1.16), (.14, .22, .09), "boot", 12, part=1 + i))]; piv = [(0, 0, 0), (-.55, -.30, -.62), (.55, -.30, -.62), (-.55, .30, -.62), (.55, .30, -.62)]
    made("segment", [ball(V(0, 0, 0), .97, "core", 24), tiles(V(0, 0, 0), 1, 30), *legs()], 25, piv, reach=.6)
    made("crawlhead", [ball(V(0, 0, 0), .97, "core", 24), tiles(V(0, .0, 0), 1, 30), *legs()] + [ball(V(s * .40, -.80, .30), (.30, .22, .34), "eye", 18) for s in (-1, 1)] + [ball(V(s * .38, -.985, .27), (.13, .08, .17), "pupil", 12) for s in (-1, 1)] + [tube([(s * .30, -.35, .85), (s * .48, -.60, 1.45), (s * .62, -1.0, 1.72)], [.05, .035, .03], "skin", 8) for s in (-1, 1)] + [ball(V(s * .62, -1.02, 1.74), .13, "glow", 12) for s in (-1, 1)] + [tube([(-.36, -.98, -.22), (-.18, -1.04, -.34), (0, -1.05, -.37), (.18, -1.04, -.34), (.36, -.98, -.22)], .035, "pupil", 7)] + [spun([(0, .46), (.30, .44), (.32, .04), (.52, .02), (.52, 0), (0, 0)], "boot", 24, at=(0, .05, .92), rot=(.12, 0, 0)), spun([(.325, .14), (.327, .05)], "glow", 24, at=(0, .05, .92), rot=(.12, 0, 0))], 30, piv, reach=.6)
    wing = lambda s, p: [slab([(s * x, z) for x, z in ((0, .05), (.35, .52), (.95, .78), (1.15, .60), (1.02, .18), (.55, -.08), (.80, -.42), (.62, -.72), (.30, -.62), (0, -.12))][::s], .02, "wing", 0, part=p), spun([(0, .01), (.17, 0)], "eye", 14, at=(s * .74, -.018, .42), rot=(math.pi / 2, 0, 0), part=p), spun([(0, .02), (.08, .008)], "pupil", 12, at=(s * .74, -.022, .42), rot=(math.pi / 2, 0, 0), part=p)]
    made("moth", wing(-1, 1) + wing(1, 2) + [ball(V(0, 0, 0), (.09, .10, .34), "skin", 12)] + [tube([(s * .03, 0, .30), (s * .16, -.02, .52), (s * .26, -.02, .56)], [.012, .010, .018], "skin", 5) for s in (-1, 1)], 40, [(0, 0, 0), (0, 0, 0), (0, 0, 0)])
    cap = lambda w, h: spun([(0, h), (w * .45, h * .93), (w * .8, h * .66), (w, h * .22), (w * .98, h * .10), (w * .90, h * .12), (w * .25, h * .34)], "cap", 28)
    made("mushroom", [tube([(0, 0, 0), (.06, 0, .6), (0, 0, 1.3)], [.20, .13, .12], "stem", 14), move(cap(.85, .75), at=(0, 0, .95))] + [ball(V(math.cos(a) * r, math.sin(a) * r, .95 + .75 * (1 - (r / .95) ** 2.4)), (.08, .08, .04), "glow", 9) for a, r in ((.3, .35), (1.5, .55), (2.6, .30), (3.7, .60), (4.9, .42), (5.7, .66), (.9, .72))] + [tube([(math.cos(a) * .18, math.sin(a) * .18, 1.20), (math.cos(a) * .76, math.sin(a) * .76, 1.04)], .012, "glow", 4) for a in (TAU * i / 20 for i in range(20))], 50)
    # leaves: a big one with a rib, and a fern
    bm = bmesh.new(); n = 16; rows = []
    for j in range(n + 1): u = j / n; w = .62 * math.sin(math.pi * u ** .8) ** .8 * (1 - .15 * (j % 2)); y = -2.3 * u; z = 1.5 * u - 1.25 * u * u; rows.append([bm.verts.new((k * w, y, z + abs(k) * .24 * w)) for k in (-1, -.5, 0, .5, 1)])
    for a, b in zip(rows, rows[1:]):
        for i in range(4): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    made("leaf", [tag(new("leaf", bm), "leaf"), tube([(0, -2.3 * u, 1.5 * u - 1.25 * u * u + .012) for u in np.linspace(0, .97, 12)], list(np.linspace(.045, .008, 12)), "vein", 5)], 60)
    f = [tube([(0, -2.0 * u, 1.9 * u - 1.3 * u * u) for u in np.linspace(0, 1, 12)], list(np.linspace(.03, .006, 12)), "vein", 5)]
    for i in range(1, 17):
        u = i / 17; l = .75 * math.sin(math.pi * u ** .7) + .06
        for s in (-1, 1): f.append(slab([(0, -.045), (l * .5, -.06), (l, 0), (l * .5, .06), (0, .045)], .008, "leaf", 0, at=(0, -2.0 * u, 1.9 * u - 1.3 * u * u), rot=(.5, 0, (0 if s > 0 else math.pi) - s * .45)))
    made("fern", f, 60, ao=False)


def boardroom():
    horse()
    c = [box((0, 0, 1.0), (.92, 1.05, 2.0), "steel", .03)]
    for i in range(4): z = .28 + i * .48; c += [box((0, -.54, z), (.82, .05, .43), "steel", .02), box((0, -.60, z + .02), (.28, .05, .05), "ink", .012), box((0, -.575, z + .13), (.26, .02, .10), "paper", .004)]
    c += [box((0, .02, 2.03), (.98, 1.1, .07), "steel", .02), slab([(-.30, 0), (.30, 0), (.30, .42), *[(math.cos(a) * .30, .42 + math.sin(a) * .30) for a in np.linspace(.2, math.pi - .2, 9)], (-.30, .42)], .12, "stone", .02, at=(0, .1, 2.06))]; made("cabinet", c, 35)
    # somebody important, and what is left of the face
    at = V(0, -.04, 1.86); k = .60; b = lambda c, r, n=18: ball(at + V(*c) * k, tuple(x * k for x in r), "plaster", n)
    skull = fuse([b((0, .10, .36), (.46, .56, .47), 24), b((0, -.22, .06), (.34, .30, .26)), b((-.30, -.28, .12), (.15, .20, .10), 12), b((.30, -.28, .12), (.15, .20, .10), 12), b((0, -.40, .42), (.36, .11, .07), 14), b((0, -.40, -.10), (.22, .16, .10), 14), *[b((.34 * math.cos(a), -.10 - .42 * math.sin(a), -.42), (.08, .08, .11), 8) for a in (q * math.pi / 10 for q in range(11))], *[b((s * .36, .03, -.42 + q * .11), (.06, .09, .10), 8) for s in (-1, 1) for q in range(4)]], .026, "plaster", 3, 3000)
    for c, r in (((-.185, -.56, .24), (.155, .34, .14)), ((.185, -.56, .24), (.155, .34, .14)), ((-.035, -.58, .02), (.045, .20, .10)), ((.035, -.58, .02), (.045, .20, .10))): cut(skull, b(c, r, 14))
    teeth = [box(tuple(at + V(.25 * math.cos(a), -.33 - .22 * math.sin(a), z) * k), (.034, .034, .062), "plaster", .006, (0, 0, a - math.pi / 2)) for a in (math.pi * (q + .5) / 10 for q in range(10)) for z in (-.20, -.31)]
    skin = fuse([tube([(0, .05, .42), (0, .05, .62), (0, .05, .95), (0, .05, 1.22), (0, .06, 1.42)], [.30, .44, .54, .54, .24], "suit", 20, flat=1, up=(1, 0, 0))] + [ball(V(s * .50, .06, 1.22), (.23, .26, .22), "suit", 16) for s in (-1, 1)], .04, "suit", 4, 1400); move(skin, size=(1, .74, 1)); neck = [tube([(0, .04, 1.36), (0, .02, 1.72)], [.07, .06], "plaster", 10), *[ball((0, .03, 1.42 + q * .07), (.085, .08, .028), "plaster", 8) for q in range(5)]]
    flap = [slab([(0, 1.52), (s * .15, 1.60), (s * .32, 1.18), (s * .20, 1.10), (s * .06, .66)][::s], .07, "collar", .012, at=(0, -.385, 0), rot=(.06, 0, 0)) for s in (-1, 1)]; tie = [slab([(-.065, 1.52), (.065, 1.52), (.045, 1.40), (-.045, 1.40)], .10, "tie", .01, at=(0, -.37, 0)), slab([(-.04, 1.40), (.04, 1.40), (.10, .84), (0, .70), (-.10, .84)], .06, "tie", .008, at=(0, -.44, 0), rot=(.05, 0, 0))]
    made("bust", [skin, skull, *teeth, *neck, *flap, *tie, spun([(.30, .46), (.32, .40), (.22, .32), (.22, .14), (.42, .06), (.44, 0), (0, 0)], "stone", 24), box((0, 0, -.55), (1.0, 1.0, 1.1), "stone", .04), box((0, -.51, -.5), (.6, .03, .22), "gilt", .01)], 45)
    seat = [box((0, 0, .62), (.72, .70, .16), "leather", .07, seg=3), box((0, .34, 1.18), (.68, .14, .95), "leather", .07, rot=(-.10, 0, 0), seg=3)] + [box((0, .27, .92 + i * .22), (.60, .05, .025), "ink", .008, rot=(-.1, 0, 0)) for i in range(3)] + [tube([(s * .40, .22, .62), (s * .42, .2, .92), (s * .42, -.22, .94), (s * .40, -.24, .66)], .035, "steel", 7) for s in (-1, 1)] + [tube([(0, 0, .55), (0, 0, .20)], .05, "steel", 9)] + [x for a in (TAU * i / 5 for i in range(5)) for x in (tube([(0, 0, .20), (math.cos(a) * .38, math.sin(a) * .38, .10)], [.045, .03], "steel", 7), ball(V(math.cos(a) * .39, math.sin(a) * .39, .045), .05, "ink", 8))]; made("chair", seat, 45)
    made("desk", [box((0, 0, .74), (.98, .62, .05), "wood", .015), box((0, .02, .62), (.86, .50, .16), "steel", .02)] + [tube([(s * .42, y, .60), (s * .45, y * 1.1, 0)], .022, "steel", 6) for s in (-1, 1) for y in (-.22, .24)] + [box((0, .62, .44), (.46, .40, .04), "wood", .015), box((0, .84, .78), (.46, .04, .26), "wood", .015)] + [tube([(s * .2, .8, .78), (s * .2, .78, .42), (s * .22, .86, 0)], .02, "steel", 6) for s in (-1, 1)], 45)
    lp = [(math.cos(a) * 3.4, math.sin(a) * 1.15) for a in (TAU * i / 40 for i in range(40))]; made("table", [slab(lp, .12, "wood", .03, at=(0, 0, .86), rot=(math.pi / 2, 0, 0)), box((-1.6, 0, .42), (.35, 1.0, .82), "steel", .03), box((1.6, 0, .42), (.35, 1.0, .82), "steel", .03)] + [box((x, s * .75, .93), (.34, .24, .012), "paper", 0, rot=(0, 0, x * .07)) for x in (-2, -1, 0, 1, 2) for s in (-1, 1)], 40)
    made("tie", [slab([(-.08, 0), (.08, 0), (.06, -.17), (-.06, -.17)], .10, "tie", .02), slab([(-.05, -.17), (.05, -.17), (.14, -1.15), (0, -1.38), (-.14, -1.15)], .05, "tie", .01)], 45)
    # the zip: the slider and its tab, and one tooth (it is used four hundred times)
    made("zip", [fuse([box((0, 0, 0), (.50, .26, .42), "brass", .08, seg=3), box((-.16, 0, .24), (.18, .26, .30), "brass", .06, rot=(0, -.32, 0)), box((.16, 0, .24), (.18, .26, .30), "brass", .06, rot=(0, .32, 0))], .032, "brass", 4, 900), slab([(-.12, 0), (.12, 0), (.16, -.75), (.10, -.92), (-.10, -.92), (-.16, -.75)], .07, "brass", .02, at=(0, -.22, .02), holes=[[(math.cos(-a) * .07, -.72 + math.sin(-a) * .07) for a in (TAU * i / 12 for i in range(12))]]), tube([(0, -.13, .10), (0, -.26, .10), (0, -.26, -.06)], .04, "brass", 8)], 45); made("tooth", [box((0, 0, 0), (.30, .20, .10), "brass", .02), ball(V(.15, 0, 0), (.09, .09, .07), "brass", 9)], 45)


WORLDS = {"nave": nave, "jungle": jungle, "boardroom": boardroom}
