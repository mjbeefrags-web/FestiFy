"""The horse, and the things of the first four worlds."""
import math
from kit import *


def horse():
    """The rider's horse: carved, jointed, with an empty saddle. It turns up in every world, and it runs in the last one.
    Parts: 0 body, 1 neck and head, 2 to 5 upper legs, 6 to 9 lower legs (front left, front right, back left, back right), 10 tail."""
    b = fuse([ball(V(0, -.62, 1.62), (.36, .44, .42), "coat", 24), ball(V(0, .62, 1.62), (.37, .46, .43), "coat", 24), ball(V(0, 0, 1.58), (.33, .8, .37), "coat", 24)], .045, "coat", 8, 900)
    neck = fuse([tube([(0, -.78, 1.72), (0, -1.0, 2.05), (0, -1.16, 2.38), (0, -1.2, 2.55)], [.27, .22, .165, .15], "coat", 14), ball(V(0, -1.30, 2.55), (.145, .22, .16), "coat", 16, rot=(.5, 0, 0)), tube([(0, -1.34, 2.56), (0, -1.60, 2.34), (0, -1.74, 2.20)], [.135, .105, .085], "coat", 12)], .032, "coat", 5, 900, 1)
    ears = [tube([(s * .07, -1.18, 2.66), (s * .09, -1.17, 2.80), (s * .085, -1.18, 2.90)], [.045, .035, .004], "coat", 8, 1, flat=.6) for s in (-1, 1)]
    mane = [slab([(0, 0), (.13, .02), (.17, .12), (.10, .20), (0, .17)], .075, "mane", .02, at=(0, 0, 0), rot=(0, 0, math.pi / 2), part=1) for _ in range(6)]
    for i, o in enumerate(mane): k = i / 5; move(o, at=(0, -1.06 + .28 * k + (.05 if i == 0 else 0), 2.62 - .78 * k), rot=(.55 + .1 * k, 0, 0), size=1.25)
    eye = [ball(V(s * .125, -1.40, 2.55), (.022, .035, .038), "eye", 10, part=1) for s in (-1, 1)]
    legs, piv = [], [(0, 0, 1.5), (0, -.74, 1.78)]
    hips = [(-.27, -.66, 1.42), (.27, -.66, 1.42), (-.28, .70, 1.45), (.28, .70, 1.45)]
    for i, (x, y, z) in enumerate(hips):
        s = -1 if x < 0 else 1; back = y > 0; kn = V(x, y + (.10 if back else -.02), .80)
        legs += [tube([(x, y, z + .14), (x, y + .02, z - .1), (x, kn.y, kn.z + .02)], [.155, .15, .092], "coat", 12, 2 + i), spun([(0, -.045), (.13, -.045), (.15, -.02), (.15, .02), (.13, .045), (0, .045)], "peg", 16, at=(x + s * .13, y, z), rot=(0, math.pi / 2, 0), part=2 + i), ball(V(x + s * .185, y, z), .035, "brass", 8, part=2 + i)]
        legs += [ball(kn, (.095, .095, .095), "peg", 12, part=6 + i), tube([kn, (x, kn.y + (.06 if back else 0), .42), (x, kn.y + (.02 if back else 0), .16)], [.078, .058, .062], "coat", 10, 6 + i), spun([(0, 0), (.115, 0), (.105, .05), (.08, .16), (0, .17)], "hoof", 14, at=(x, kn.y - .02, 0), part=6 + i)]
    piv += hips + [(x, y + (.10 if y > 0 else -.02), .80) for x, y, z in hips] + [(0, 1.0, 1.78)]
    tail = tube([(0, 1.0, 1.80), (0, 1.24, 1.74), (0, 1.36, 1.44), (0, 1.36, 1.05), (0, 1.44, .82)], [.05, .10, .13, .10, .01], "mane", 10, 10)
    seat = fuse([ball(V(0, .02, 1.965), (.27, .33, .06), "saddle", 18), ball(V(0, .30, 2.05), (.22, .07, .11), "saddle", 14), ball(V(0, -.28, 2.02), (.09, .06, .10), "saddle", 12)], .028, "saddle", 4, 500); flaps = [slab([(-.24, 0), (.24, 0), (.20, -.42), (-.16, -.46)], .05, "saddle", .015, at=(s * .355, .02, 1.88), rot=(0, s * .10, math.pi / 2)) for s in (-1, 1)]
    straps = [tube([(math.cos(a) * .365, y, 1.60 + math.sin(a) * .40) for a in (TAU * i / 20 for i in range(20))], .022, "brass", 6, closed=True, flat=.5, up=(0, 1, 0)) for y in (-.16,)]; reins = tube([(-.10, -1.66, 2.29), (-.19, -1.35, 2.22), (-.16, -.9, 2.16), (0, -.42, 2.10), (.16, -.9, 2.16), (.19, -1.35, 2.22), (.10, -1.66, 2.29)], .014, "brass", 5, 1)
    return made("horse", [b, neck, *ears, *mane, *eye, *legs, tail, seat, *flaps, *straps, reins], 50, piv)


def velvet():
    horse()
    # a front porch, adrift: four steps, a deck, two posts, a peaked roof, a wall with a door ajar
    o = [box((0, -.1, -.10), (4.2, 2.6, .20), "boards", .03)] + [box((x, -.1, .012), (.27, 2.62, .03), "boards", .008) for x in np.arange(-1.92, 2.0, .295)] + [box((0, -1.55 - i * .30, -.26 - i * .19), (1.7, .34, .16), "boards", .02) for i in range(4)] + [box((s * .92, -2.05, -.60), (.10, 1.35, .24), "trim", .02, rot=(.56, 0, 0)) for s in (-1, 1)]
    for x in (-1.9, 1.9): o += [box((x, -1.25, 1.25), (.16, .16, 2.5), "trim", .025), box((x, -1.25, .12), (.26, .26, .24), "trim", .03), box((x, -1.25, 2.40), (.28, .28, .14), "trim", .03)]
    for s in (-1, 1): o += [box((s * 1.40, -1.25, .92), (.86, .07, .07), "trim", .015), box((s * 1.40, -1.25, .22), (.86, .06, .06), "trim", .015)] + [box((s * (1.06 + i * .17), -1.25, .57), (.045, .045, .68), "trim", .01) for i in range(5)]
    for s in (-1, 1): o += [box((s * 1.2, -.15, 3.10), (2.75, 3.0, .10), "shingle", .02, rot=(0, s * .50, 0))] + [box((s * (.35 + i * .34), -.15, 3.62 - i * .186), (.36, 3.06, .07), "shingle", .012, rot=(0, s * .42, 0)) for i in range(7)]
    o += [slab([(-2.15, 2.5), (2.15, 2.5), (0, 3.65)], .10, "siding", .01, at=(0, -1.32, 0))] + [box((0, -1.40, 2.52), (4.5, .16, .16), "trim", .025)]
    o += [box((x, 1.12, 1.25), (1.42, .12, .155), "siding", .012, rot=(.10, 0, 0), part=0) if False else box((x, 1.12, .10 + i * .165), (1.44, .10, .18), "siding", .012, rot=(-.14, 0, 0)) for x in (-1.36, 1.36) for i in range(15)] + [box((0, 1.12, 2.36), (1.3, .10, .34), "siding", .012)]
    o += [box((s * .60, 1.05, 1.08), (.14, .20, 2.16), "trim", .02) for s in (-1, 1)] + [box((0, 1.05, 2.20), (1.34, .22, .14), "trim", .02)] + [box((0, 1.16, 1.08), (1.08, .02, 2.12), "inside", 0)]
    door = [box((.52, 0, 1.06), (1.02, .06, 2.08), "door", .015)] + [box((.52, s * .035, z), (.62, .02, h), "trim", .01) for s in (-1, 1) for z, h in ((.52, .62), (1.40, .82))] + [ball(V(.93, -.07, 1.02), .045, "brass", 10)]; o += [move(d, at=(-.52, 1.02, .01), rot=(0, 0, -.85)) for d in door]
    o += [tube([(0, -.4, 2.62), (0, -.4, 2.30)], .012, "brass", 6), spun([(0, .34), (.05, .33), (.16, .20), (.17, .17), (0, .19)], "brass", 18, at=(0, -.4, 1.98)), ball(V(0, -.4, 2.10), .085, "bulb", 14)]
    o += [box((-1.3, .2, .44), (.62, .58, .07), "trim", .02), box((-1.3, .47, .86), (.62, .06, .78), "trim", .02, rot=(-.16, 0, 0))] + [tube([(-1.3 + s * .27, -.32, .10), (-1.3 + s * .27, .10, .035), (-1.3 + s * .27, .62, .14)], .028, "trim", 6) for s in (-1, 1)] + [box((-1.3 + s * .27, y, .25), (.045, .045, .38), "trim", .01) for s in (-1, 1) for y in (-.05, .42)]
    made("porch", o, 35)
    made("bulb", [spun([(0, .60), (.16, .575), (.27, .49), (.32, .36), (.30, .22), (.20, .08), (.13, .0)], "bulb", 18), spun([(.13, .02), (.155, 0), (.15, -.05), (.165, -.07), (.15, -.09), (.165, -.12), (.15, -.14), (.165, -.17), (.13, -.21), (.06, -.27), (0, -.28)], "brass", 18)], 60)
    # the edge of a stage: a scalloped shell with a lamp in it
    fan = [tube([(0, 0, 0), (math.sin(a) * .22, -.03, math.cos(a) * .22 + .02), (math.sin(a) * .43, .03, math.cos(a) * .43 + .03)], [.01, .055, .068], "gilt", 8) for a in np.linspace(-1.35, 1.35, 13)]; made("shell", fan + [box((0, -.03, -.03), (.72, .22, .07), "gilt", .02), ball(V(0, -.10, .09), .075, "bulb", 12)], 50)
    # the rope that holds a curtain back
    made("tassel", [spun([(0, .62), (.05, .60), (.11, .52), (.13, .42), (.10, .33), (.07, .30), (.13, .26), (.14, .22), (.09, .18)], "gilt", 18)] + [tube([(math.cos(a) * r, math.sin(a) * r, .20), (math.cos(a) * r * 1.35, math.sin(a) * r * 1.35, -.15), (math.cos(a) * r * 1.45, math.sin(a) * r * 1.45, -.50 - .06 * (i % 3))], [.024, .022, .014], "gilt", 5) for r, n in ((.10, 13), (.05, 7)) for i, a in ((i, TAU * i / n) for i in range(n))], 60)


def tower(kind):
    """Windows are painted `glass`, a floor to each `own`, so that they can light one by one."""
    o = []; r = np.random.default_rng(kind + 3)
    def stack(w, d, z0, z1, step, inset=.0):
        out = [box((0, 0, (z0 + z1) / 2), (w - .24, d - .24, z1 - z0), "core", 0)]; n = int((z1 - z0) / step)
        for i in range(n):
            z = z0 + (i + .5) * step; out.append(box((0, 0, z + step * .42), (w, d, step * .20), "stone", .02, seg=1))
            for s in (-1, 1): out += [box((0, s * (d / 2 - .09), z - step * .08), (w - .2, .04, step * .72), "glass", 0), box((s * (w / 2 - .09), 0, z - step * .08), (.04, d - .2, step * .72), "glass", 0)]
        for x in np.linspace(-w / 2 + .1, w / 2 - .1, 5): out += [box((x, s * d / 2, (z0 + z1) / 2), (.13, .13, z1 - z0), "stone", .02, seg=1) for s in (-1, 1)]
        for y in np.linspace(-d / 2 + .1, d / 2 - .1, 5)[1:-1]: out += [box((s * w / 2, y, (z0 + z1) / 2), (.13, .13, z1 - z0), "stone", .02, seg=1) for s in (-1, 1)]
        return out
    if kind == 0: o += stack(3, 3, 0, 13, 1) + [box((0, 0, 13.2), (3.3, 3.3, .4), "stone", .05)] + [box((x, y, 13.8), (.9, .7, .8), "core", .04) for x, y in ((-.7, .5), (.6, -.4))] + [tube([(.9, .9, 13), (.9, .9, 16.5)], [.05, .02], "core", 6), ball(V(.9, .9, 16.5), .09, "beacon", 8)]
    if kind == 1:
        for (w, z0, z1) in ((3.6, 0, 6), (2.7, 6, 12), (1.8, 12, 17)): o += stack(w, w, z0, z1, 1) + [box((0, 0, z1), (w + .22, w + .22, .26), "stone", .04)]
        o += [spun([(.8, 0), (.62, .8), (.30, 1.7), (.07, 2.4), (.05, 4.4), (0, 4.5)], "stone", 8, at=(0, 0, 17)), ball(V(0, 0, 21.5), .10, "beacon", 8)]
    if kind == 2: o += stack(4.2, 2.6, 0, 8, 1) + [box((0, 0, 8.15), (4.5, 2.9, .3), "stone", .04)] + [tube([(math.cos(a) * .55 - 1, math.sin(a) * .55, 8.2), (math.cos(a) * .42 - 1, math.sin(a) * .42, 9.4)], .05, "core", 5) for a in (.8, 2.4, 3.9, 5.5)] + [spun([(0, 0), (.75, 0), (.78, .9), (0, 1.5)], "core", 14, at=(-1, 0, 9.3))]
    return made(f"tower{kind}", o, 30, reach=1.6)


def city():
    horse(); [tower(k) for k in range(3)]
    seat = [box((0, .05, .42), (2.0, .92, .30), "cloth", .10, seg=3)] + [box((s * .49, -.02, .62), (.96, .82, .22), "cloth", .09, seg=3) for s in (-1, 1)] + [box((s * .49, .40, .95), (.95, .26, .62), "cloth", .10, rot=(-.16, 0, 0), seg=3) for s in (-1, 1)] + [box((s * 1.10, .02, .60), (.30, .98, .66), "cloth", .12, seg=3) for s in (-1, 1)] + [box((-.70, .10, .88), (.46, .16, .42), "cushion", .07, rot=(-.4, .15, .3), seg=3)] + [box((s * .95, y, .14), (.08, .08, .26), "wood", .01) for s in (-1, 1) for y in (-.35, .42)]
    blanket = [box((.62, -.44, .66), (.62, .06, .52), "cushion", .02, rot=(.1, 0, 0))]; made("sofa", seat + blanket, 60)
    # a small house with somebody home
    h = [box((0, 0, 1.35), (4.4, 3.6, 2.7), "siding", .02)] + [box((0, 0, .20 + i * .21), (4.46, 3.66, .03), "trim", 0) for i in range(12)] + [slab([(-2.2, 2.7), (2.2, 2.7), (0, 4.3)], 3.6, "siding", .01)]
    h += [box((s * 1.22, 0, 3.52), (3.0, 4.3, .13), "shingle", .02, rot=(0, s * .629, 0)) for s in (-1, 1)] + [box((1.2, .8, 4.2), (.55, .55, 1.5), "brick", .02), box((1.2, .8, 4.98), (.68, .68, .12), "trim", .02)]
    h += [box((0, -2.35, .22), (4.4, 1.3, .20), "boards", .02), box((0, -2.45, 2.42), (4.7, 1.6, .12), "shingle", .02, rot=(.16, 0, 0))] + [box((x, -2.9, 1.3), (.12, .12, 2.1), "trim", .015) for x in (-2.05, -.7, .7, 2.05)] + [box((s * 1.38, -2.9, .85), (1.3, .05, .05), "trim", .01) for s in (-1, 1)] + [box((s * (.85 + i * .18), -2.9, .58), (.035, .035, .55), "trim", 0) for s in (-1, 1) for i in range(7)] + [box((0, -3.2 - i * .25, .12 - i * .10), (1.2, .28, .12), "boards", .01) for i in range(2)]
    h += [box((0, -1.82, 1.32), (.92, .06, 2.0), "door", .01), box((0, -1.84, 1.62), (.44, .06, .5), "pane", .01)]
    for x, y, r in ((-1.4, -1.81, 0), (1.4, -1.81, 0), (-2.21, .4, 1), (2.21, .4, 1), (-2.21, -.9, 1), (2.21, -.9, 1)): w, d = ((1.0, .07) if not r else (.07, 1.0)); h += [box((x, y, 1.55), (w, d, 1.05), "pane", 0), box((x, y, 1.55), (w * (.06 if not r else 1.3), d * (1.3 if not r else .06), 1.1), "trim", 0), box((x, y, 1.55), (w * 1.12 if not r else .09, d * 1.12 if r else .09, .06), "trim", 0), box((x, y, 1.0), (w * 1.2 if not r else .16, d * 1.2 if r else .16, .08), "trim", .01), box((x, y, 2.1), (w * 1.2 if not r else .13, d * 1.2 if r else .13, .09), "trim", .01)]
    h += [box((0, -1.83, 3.35), (.6, .06, .6), "pane", 0), box((0, -1.85, 3.35), (.05, .06, .66), "trim", 0), box((0, -1.85, 3.35), (.66, .06, .05), "trim", 0), ball(V(.62, -1.95, 2.02), .07, "pane", 10)]; made("house", h, 32, reach=1.4)
    made("lamp", [spun([(.16, 0), (.17, .10), (.10, .22), (.075, .5), (.06, 4.4)], "iron", 12), tube([(0, 0, 4.3), (0, -.12, 4.72), (0, -.50, 4.96), (0, -.92, 4.94)], .045, "iron", 8), spun([(0, .16), (.10, .14), (.24, .02), (.25, -.02)], "iron", 16, at=(0, -.98, 4.86)), ball(V(0, -.98, 4.84), (.16, .16, .11), "pane", 14), box((.0, 0, 3.4), (.5, .04, .16), "iron", .01)], 50)
    f = [spun([(0, -6.4), (.28, -6.15), (.52, -5.6), (.68, -4.7), (.72, -3.4), (.72, 3), (.60, 4.4), (.34, 5.8), (.10, 6.6), (0, 6.7)], "plane", 20, rot=(-math.pi / 2, 0, 0))]
    for s in (-1, 1): f += [slab([(0, -1.3), (6.2, .75), (6.2, 1.35), (0, 1.0)], .14, "plane", .03, rot=(math.pi / 2, 0, 0)) if s == 1 else move(slab([(0, -1.3), (6.2, .75), (6.2, 1.35), (0, 1.0)], .14, "plane", .03, rot=(math.pi / 2, 0, 0)), size=(-1, 1, 1)), move(slab([(0, 4.9), (2.2, 5.8), (2.2, 6.3), (0, 6.1)], .10, "plane", .02, rot=(math.pi / 2, 0, 0)), at=(0, 0, .15), size=(s, 1, 1)), spun([(.0, -.9), (.30, -.85), (.36, -.2), (.30, .7), (.12, 1.0), (0, 1.0)], "iron", 14, at=(s * 2.1, -.55, -.52), rot=(-math.pi / 2, 0, 0))] + [ball(V(s * .69, y, .14), (.05, .09, .12), "pane", 6) for y in np.arange(-4.3, 3.6, .55)]
    f += [slab([(4.5, .5), (6.0, 2.7), (6.7, 2.7), (6.2, .4)], .10, "cushion", .02, rot=(0, 0, math.pi / 2))]
    for o in f:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    made("plane", f, 45)
    # the corner: a milk crate, and a hoop with no net
    c = [box((0, 0, .02), (.62, .62, .04), "crate", .01)] + [box((x, y, .24), (.05, .05, .46), "crate", .01) for x in (-.29, .29) for y in (-.29, .29)] + [box((0, s * .30, z), (.60, .035, .075), "crate", .008) for s in (-1, 1) for z in (.06, .22, .45)] + [box((s * .30, 0, z), (.035, .60, .075), "crate", .008) for s in (-1, 1) for z in (.06, .22, .45)] + [box((x, s * .30, .26), (.03, .025, .42), "crate", 0) for s in (-1, 1) for x in (-.15, 0, .15)] + [box((s * .30, y, .26), (.025, .03, .42), "crate", 0) for s in (-1, 1) for y in (-.15, 0, .15)]; made("crate", c, 40)
    made("hoop", [tube([(0, .5, 0), (0, .5, 3.2), (0, .1, 3.5)], .06, "iron", 9), box((0, 0, 3.55), (1.8, .05, 1.1), "trim", .02), box((0, -.03, 3.35), (.60, .02, .44), "door", 0), box((0, -.035, 3.35), (.52, .02, .36), "trim", 0), tube([(math.cos(t) * .24, -.32 + math.sin(t) * .24, 3.14) for t in (TAU * i / 28 for i in range(28))], .018, "door", 6, closed=True), box((0, -.05, 3.14), (.12, .08, .08), "door", .01)], 50)


def fur():
    horse()
    a = [TAU * i / 44 for i in range(44)]; q = lambda c, s: (math.copysign(abs(c) ** .72, c), math.copysign(abs(s) ** .72, s))
    link = tube([(0, q(math.cos(t), math.sin(t))[0] * 1.0, q(math.cos(t), math.sin(t))[1] * .62) for t in a], .215, "gold", 16, closed=True, up=(1, 0, 0)); studs = [ball(V(s * .185, q(math.cos(t), math.sin(t))[0] * 1.0, q(math.cos(t), math.sin(t))[1] * .62), .052, "stone", 7) for s in (-1, 1) for t in (TAU * i / 40 for i in range(40))]; made("link", [link, *studs], 60)
    n = 8; rows = [(.0, .0), (.56, .0), (.80, -.17), (1.0, -.35), (1.0, -.39), (.48, -1.0), (0, -1.55)]; bm = bmesh.new(); R = []
    for j, (r, z) in enumerate(rows): R.append([bm.verts.new((r * math.cos(TAU * (i + (.5 if j in (2, 5) else 0)) / (n * (1 if j < 2 else 2)) if j > 1 else TAU * i / n), r * math.sin(TAU * (i + (.5 if j in (2, 5) else 0)) / (n * (1 if j < 2 else 2)) if j > 1 else TAU * i / n), z)) for i in range(n if j < 2 else n * 2)])
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); made("diamond", [tag(new("d", bm), "ice")], 1, ao=False)
    c = [spun([(0, 2.9), (.05, 2.88), (.07, 2.2), (.16, 2.0), (.10, 1.8), (.22, 1.45), (.30, 1.25), (.16, 1.0), (.10, .7), (.20, .45), (.10, .2), (0, .05)], "gold", 20)]
    for R_, z, k, h in ((1.75, 1.05, 12, .55), (1.05, 1.75, 8, .45)):
        c.append(tube([(math.cos(t) * R_, math.sin(t) * R_, z) for t in (TAU * i / 48 for i in range(48))], .035, "gold", 8, closed=True))
        for i in range(k):
            t = TAU * i / k; x, y = math.cos(t), math.sin(t); c += [tube([(x * .15, y * .15, z - .05), (x * R_ * .5, y * R_ * .5, z - .32), (x * R_ * .9, y * R_ * .9, z - .18), (x * R_, y * R_, z)], .030, "gold", 7), spun([(0, .0), (.10, .02), (.12, .06), (.04, .08)], "gold", 10, at=(x * R_, y * R_, z)), spun([(.036, .07), (.036, h)], "wax", 8, at=(x * R_, y * R_, z)), spun([(0, h - .02), (.035, h + .06), (.022, h + .15), (0, h + .24)], "flame", 8, at=(x * R_, y * R_, z))]
            for j in range(1, 6): u = (i + j / 6) * TAU / k; dip = math.sin(math.pi * j / 6) * .30; c.append(ball(V(math.cos(u) * R_ * .97, math.sin(u) * R_ * .97, z - .10 - dip), .046, "ice", 6))
            c.append(spun([(0, 0), (.055, -.11), (0, -.30)], "ice", 6, at=(x * R_, y * R_, z - .05)))
    made("chandelier", c, 40)
    made("hanger", [tube([(-1.5, 0, 0), (-.75, 0, .42), (0, 0, .62), (.75, 0, .42), (1.5, 0, 0)], [.09, .12, .15, .12, .09], "gold", 12, flat=.7), tube([(0, 0, .6), (0, 0, .92), (.06, 0, 1.0), (.22, 0, 1.10), (.26, 0, 1.30), (.10, 0, 1.46), (-.12, 0, 1.40), (-.17, 0, 1.26)], .038, "gold", 9), tube([(-1.42, 0, .02), (1.42, 0, .02)], .05, "gold", 9)], 60)

    # a bath the length of a boat. Yours is the end with no taps
    rim = lambda t, k=1.0, z=0: (math.cos(t) * (1.02 + .06 * math.sin(t)) * k, math.sin(t) * 2.35 * k, z + .16 * max(0, math.sin(t)) ** 2)
    bm = bmesh.new(); rows = [(.30, .10), (.62, .10), (.82, .24), (.94, .62), (.98, 1.0), (1.0, 1.10), (1.075, 1.16), (1.10, 1.10), (1.06, 1.04), (1.01, .98), (.96, .60), (.84, .14), (.62, -.02), (.30, -.04)]; R = [[bm.verts.new(V(*rim(TAU * i / 48, k, 0)) * 1 + V(0, 0, z - .16 * max(0, math.sin(TAU * i / 48)) ** 2 * (1 - min(1, z)))) for i in range(48)] for k, z in rows]
    for a_, b_ in zip(R, R[1:]):
        for i in range(48): bm.faces.new((a_[i], a_[(i + 1) % 48], b_[(i + 1) % 48], b_[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); tub = tag(new("tub", bm), "gold"); feet = [fuse([ball(V(x, y, -.16), (.17, .20, .15), "gold", 12)] + [ball(V(x + dx * (1 if x > 0 else -1) * .5, y - .16 + abs(dx) * .4, -.27), (.055, .11, .06), "gold", 10) for dx in (-.16, 0, .16)] + [tube([(x, y, -.12), (x * .92, y, .12), (x * .8, y * .95, .22)], [.11, .13, .16], "gold", 10)], .035, "gold", 4, 420) for x in (-.72, .72) for y in (-1.45, 1.45)]
    taps = [tube([(x, -2.20, 1.10), (x, -2.24, 1.38), (x, -2.12, 1.50), (x, -1.92, 1.44)], .05, "gold", 9) for x in (-.22, .22)] + [tube([(x - .10, -2.24, 1.42), (x + .10, -2.24, 1.42)], .026, "gold", 7) for x in (-.22, .22)] + [ball(V(x, -2.24, 1.47), .05, "ice", 8) for x in (-.22, .22)]; made("bath", [tub, *feet, *taps], 50)


def bottle():
    horse()
    made("tumbler", [spun([(0, .0), (.40, 0), (.43, .03), (.48, 1.02), (.46, 1.05), (.44, 1.02), (.39, .16), (0, .14)], "glass", 24, wave=lambda a, z: 1 - .045 * (abs(math.cos(a * 5)) if .1 < z < .75 else 0)), spun([(0, .15), (.385, .17), (.415, .52), (0, .52)], "drink", 24), box((.10, .02, .50), (.26, .26, .26), "ice", .03, rot=(.3, .5, .2)), box((-.12, -.08, .42), (.24, .24, .24), "ice", .03, rot=(.8, .2, .5))], 40)
    made("stool", [spun([(0, .78), (.34, .79), (.40, .74), (.40, .66), (.36, .62), (0, .62)], "leather", 24), spun([(.41, .72), (.425, .70), (.41, .66)], "chrome", 24)] + [spun([(.05, .62), (.05, .08), (.10, .05), (.32, .02), (.33, 0), (0, 0)], "chrome", 20)] + [tube([(math.cos(t) * .26, math.sin(t) * .26, .24) for t in (TAU * i / 24 for i in range(24))], .018, "chrome", 6, closed=True)] + [tube([(math.cos(t) * .04, math.sin(t) * .04, .24), (math.cos(t) * .26, math.sin(t) * .26, .24)], .012, "chrome", 5) for t in (0, TAU / 3, TAU * 2 / 3)], 40)
    arch = lambda w, h, n=18: [(-w, 0), *[(-w * math.cos(math.pi * i / n), h + w * math.sin(math.pi * i / n)) for i in range(n + 1)], (w, 0)]
    j = [slab(arch(.80, 1.05), .72, "wood", .04), slab(arch(.62, 1.05), .10, "screen", .02, at=(0, -.36, .0))] + [tube([(-r, -.40, .05), *[(-r * math.cos(math.pi * i / 18), -.40, 1.05 + r * math.sin(math.pi * i / 18)) for i in range(19)], (r, -.40, .05)], .042, m, 10) for r, m in ((.74, "neonA"), (.655, "neonB"))] + [box((0, -.46, .92), (1.10, .14, .20), "chrome", .03, rot=(.5, 0, 0))] + [box((-.45 + i * .1, -.53, .93), (.065, .03, .07), "neonB" if i % 3 else "neonA", .008, rot=(.5, 0, 0)) for i in range(10)] + [box((-.42 + i * .12, -.415, .45), (.035, .05, .62), "chrome", .01) for i in range(8)] + [spun([(0, 0), (.30, 0), (.30, .02), (0, .02)], "disc", 24, at=(0, -.42, 1.32), rot=(math.pi / 2, 0, 0)), box((0, 0, .02), (1.72, .80, .08), "chrome", .02)]; made("jukebox", j, 40)
    r = .13; out = [(0, 0), (0, 1.35)]; cact = [tube([(0, 0, 0), (0, 0, .7), (0, 0, 1.45)], .075, "neonG", 10), tube([(0, 0, .55), (-.30, 0, .57), (-.42, 0, .70), (-.42, 0, 1.08)], .06, "neonG", 10), tube([(0, 0, .75), (.28, 0, .77), (.38, 0, .90), (.38, 0, 1.22)], .06, "neonG", 10)] + [ball(V(*p), .075, "neonG", 10) for p in ((0, 0, 1.45), (-.42, 0, 1.08), (.38, 0, 1.22))] + [ball(V(.06, -.02, 1.58), .06, "neonA", 8), tube([(-.6, 0, -.06), (.6, 0, -.06)], .045, "neonA", 8), box((0, .12, .7), (.05, .05, 1.5), "chrome", .01)]; made("cactus", cact, 60)
    made("ladder", [tube([(s * .30, 0, 0), (s * .30, 0, 6)], .035, "wood", 8) for s in (-1, 1)] + [tube([(-.30, 0, .25 + i * .42), (.30, 0, .25 + i * .42)], .025, "wood", 7) for i in range(14)], 60)
    # the only one with no trouble at all. Parts: 1 to 4 flippers, 5 head
    shell = spun([(0, .34), (.30, .31), (.55, .22), (.72, .06), (.76, -.02), (.66, -.08), (0, -.13)], "shell", 24); move(shell, size=(1, 1.18, 1)); plates = [spun([(0, .030), (.15, .026), (.185, 0)], "plate", 6, at=(x, y, z), rot=rot) for x, y, z, rot in [(0, 0, .325, (0, 0, 0))] + [(math.cos(t) * .37, math.sin(t) * .44, .255, (-math.sin(t) * .42, math.cos(t) * .42, 0)) for t in (TAU * i / 6 for i in range(6))]]
    fl = lambda s, y, l, a, p: move(ball(V(0, 0, 0), (l, .17, .045), "skin", 14, part=p), at=(s * (.62 + l * .7), y, -.03), rot=(0, 0, a * s)); made("turtle", [shell, *plates, fl(-1, -.55, .46, -.45, 1), fl(1, -.55, .46, -.45, 2), fl(-1, .68, .26, .6, 3), fl(1, .68, .26, .6, 4), tube([(0, -.80, 0), (0, -1.0, .06), (0, -1.12, .10)], [.12, .11, .12], "skin", 10, 5), ball(V(0, -1.18, .11), (.15, .19, .14), "skin", 16, part=5)] + [ball(V(s * .115, -1.26, .15), (.03, .04, .035), "eye", 8, part=5) for s in (-1, 1)], 50, [(0, 0, 0), (-.62, -.55, 0), (.62, -.55, 0), (-.55, .62, 0), (.55, .62, 0), (0, -.82, .02)])
    made("receiver", [fuse([tube([(-.42, 0, .10), (-.20, 0, .20), (.20, 0, .20), (.42, 0, .10)], [.075, .07, .07, .075], "phone", 12), spun([(0, .10), (.15, .08), (.17, -.02), (.15, -.06), (0, -.06)], "phone", 18, at=(-.45, 0, .02)), spun([(0, .10), (.15, .08), (.17, -.02), (.15, -.06), (0, -.06)], "phone", 18, at=(.45, 0, .02))], .024, "phone", 4, 700)] + [ball(V(s * .45 + math.cos(t) * .07, math.sin(t) * .07, -.045), .012, "eye", 5) for s in (-1, 1) for t in (TAU * i / 6 for i in range(6))], 50)
    made("cube", [box((0, 0, 0), (.5, .5, .5), "ice", .06, seg=3)], 50)


WORLDS = {"velvet": velvet, "city": city, "fur": fur, "bottle": bottle}
