"""What stands about in the dark, for any world that wants it (dream-night): people, birds, bones, iron, a fairground."""
import math, random
from kit import *


def body(pose, size=.035, tris=1500, hood=False, coat=0):
    """Somebody. `pose`: where the joints are; the flesh between them is melted into one."""
    p = {k: V(*v) for k, v in pose.items()}; lumps = []; limb = lambda a, b, r0, r1, n=5: [lumps.append(ball(tuple(p[a].lerp(p[b], i / n)), r0 + (r1 - r0) * i / n, "skin", 10)) for i in range(n + 1)]
    limb("hip", "chest", .155, .19, 5); limb("chest", "neck", .13, .07, 3); lumps.append(ball(tuple(p["head"]), (.098, .115, .135), "skin", 14))
    for s in "lr":
        limb("chest", "sho" + s, .13, .085, 3); limb("sho" + s, "elb" + s, .075, .058); limb("elb" + s, "han" + s, .055, .042); lumps.append(ball(tuple(p["han" + s]), (.05, .04, .065), "skin", 8)); limb("hip", "leg" + s, .14, .11, 2); limb("leg" + s, "kne" + s, .105, .075, 6); limb("kne" + s, "foo" + s, .072, .052, 6); f = p["foo" + s]; lumps.append(ball((f.x, f.y - .06, f.z - .02), (.055, .13, .05), "skin", 8))
    if hood: h = p["head"]; lumps.append(ball((h.x, h.y + .045, h.z + .02), (.135, .15, .165), "skin", 14)); limb("chest", "neck", .17, .125, 3)
    if coat: lumps += [ball((p["hip"].x, p["hip"].y + .02, p["hip"].z - i * coat / 6), .17 + i * .012, "skin", 12) for i in range(7)]
    return fuse(lumps, size, "skin", 4, tris)


STAND = dict(hip=(0, 0, .95), chest=(0, .01, 1.32), neck=(0, 0, 1.52), head=(0, -.03, 1.68), shol=(-.19, 0, 1.42), elbl=(-.26, .04, 1.14), hanl=(-.20, -.12, .96), shor=(.19, 0, 1.42), elbr=(.26, .04, 1.14), hanr=(.20, -.12, .96), legl=(-.09, 0, .88), knel=(-.11, -.02, .5), fool=(-.12, .02, .06), legr=(.09, 0, .88), kner=(.11, -.02, .5), foor=(.12, .02, .06))


def branch(at, way, long, r, deep, rng, out):
    pts, rs, p, d = [], [], V(*at), V(*way).normalized()
    for i in range(6): pts.append(tuple(p)); rs.append(r * (1 - .5 * i / 5)); d = (d + V(rng.uniform(-.28, .28), rng.uniform(-.28, .28), rng.uniform(-.10, .24))).normalized(); p = p + d * long / 5
    out.append(tube(pts, rs, "bark", 7 if deep > 1 else 5 if deep else 4))
    if deep:
        for k in range(3 if deep > 1 else 4): i = rng.randint(2, 5); a = rng.uniform(0, TAU); branch(pts[i], (d.x + math.cos(a) * 1.0, d.y + math.sin(a) * 1.0, d.z * .6 + rng.uniform(0, .5)), long * rng.uniform(.5, .72), rs[i] * .62, deep - 1, rng, out)


def night():
    # people
    made("hood", body({**STAND, "head": (0, -.07, 1.66)}, hood=True), 60)
    made("raver", body({**STAND, "elbl": (-.36, -.04, 1.62), "hanl": (-.27, -.10, 1.94), "elbr": (.38, 0, 1.58), "hanr": (.36, -.12, 1.88), "head": (.02, .05, 1.69), "kner": (.13, -.12, .52), "foor": (.13, .06, .08)}), 60)
    made("faller", body(dict(hip=(0, 0, 0), chest=(.02, -.10, .36), neck=(.04, -.12, .56), head=(.10, -.10, .72), shol=(-.18, -.10, .46), elbl=(-.44, -.24, .56), hanl=(-.62, -.42, .74), shor=(.21, -.08, .45), elbr=(.48, .08, .48), hanr=(.70, .02, .66), legl=(-.10, 0, -.07), knel=(-.22, -.30, -.34), fool=(-.30, -.06, -.68), legr=(.10, 0, -.07), kner=(.22, .06, -.46), foor=(.40, .30, -.76))), 60)
    made("kneel", body(dict(hip=(0, .06, .46), chest=(0, -.06, .80), neck=(0, -.12, .98), head=(0, -.24, 1.07), shol=(-.18, -.08, .88), elbl=(-.21, -.26, .68), hanl=(-.03, -.40, .84), shor=(.18, -.08, .88), elbr=(.21, -.26, .68), hanr=(.03, -.40, .84), legl=(-.10, .04, .42), knel=(-.13, -.28, .10), fool=(-.12, .26, .06), legr=(.10, .04, .42), kner=(.13, -.28, .10), foor=(.12, .26, .06)), hood=True), 60)
    # an angel, tired of it
    robe = spun([(0, 0), (.62, 0), (.60, .12), (.44, .7), (.33, 1.3), (.27, 1.7), (.33, 2.1), (.30, 2.42), (.12, 2.56), (0, 2.58)], "stone", 40, wave=lambda a, z: 1 + (.10 * math.sin(a * 9 + z) + .05 * math.sin(a * 17)) * max(0, 1 - z / 2.2)); head = fuse([ball((0, -.10, 2.74), (.16, .19, .21), "stone", 16), ball((0, -.02, 2.80), (.21, .23, .24), "stone", 16), ball((0, .02, 2.58), .19, "stone", 12)], .03, "stone", 4, 900)
    arms = [tube([(s * .30, 0, 2.34), (s * .42, -.12, 2.0), (s * .26, -.36, 1.86), (s * .04, -.44, 2.04)], [.11, .10, .09, .05], "stone", 10) for s in (-1, 1)]; fan = []
    for s in (-1, 1):
        for k in range(11): a = .25 + k * .17; L = 1.9 - .085 * k; r = (s * .20, .22, 2.25 - k * .055); e = V(s * (.35 + math.sin(a) * L * .8), .42 + .03 * k, 2.35 + math.cos(a) * L); d = e - V(*r); fan.append(tube([tuple(V(*r) + d * t + V(s * .22 * math.sin(t * 3.1), .10 * math.sin(t * 3), 0)) for t in (0, .25, .5, .75, .95, 1)], [.03, .085, .11, .10, .06, .01], "stone", 6, flat=.25))
    made("angel", [robe, head, *arms, *fan, box((0, 0, -.22), (1.5, 1.5, .44), "stone", .04), box((0, 0, -.6), (1.9, 1.9, .36), "stone", .04)], 45)
    # bones
    sk = fuse([ball((0, .08, .63), (.46, .58, .47), "bone", 26), ball((0, -.22, .32), (.31, .28, .24), "bone", 18), ball((-.28, -.27, .39), (.14, .18, .09), "bone", 12), ball((.28, -.27, .39), (.14, .18, .09), "bone", 12), ball((0, -.36, .14), (.20, .15, .11), "bone", 14), ball((0, -.37, .67), (.34, .11, .07), "bone", 14)], .030, "bone", 3, 6000)
    for at, r in (((-.17, -.52, .50), (.145, .31, .130)), ((.17, -.52, .50), (.145, .31, .130)), ((-.034, -.54, .30), (.042, .19, .09)), ((.034, -.54, .30), (.042, .19, .09)), ((-.37, -.10, .27), (.12, .20, .15)), ((.37, -.10, .27), (.12, .20, .15))): cut(sk, ball(at, r, "bone", 16))
    chin = fuse([ball((.31 * math.cos(a), -.08 - .40 * math.sin(a), -.17 - .02 * math.sin(a)), (.07, .07, .085 + .02 * math.sin(a)), "bone", 9) for a in (i * math.pi / 12 for i in range(13))] + [ball((s * .32, .0 + k * .05, -.12 + k * .11), (.055, .08, .09), "bone", 9) for s in (-1, 1) for k in range(4)], .03, "bone", 3, 1600)
    teeth = [box(((.225 if up else .27) * math.cos(a), (-.28 if up else -.12) - (.22 if up else .36) * math.sin(a), .035 if up else -.075), (.050, .05, .105), "bone", .012, (0, 0, a - math.pi / 2)) for up in (0, 1) for a in (math.pi * (i + .5) / 11 for i in range(11))]; made("skull", [sk, chin, *teeth, ball((-.17, -.27, .50), .04, "eye", 10), ball((.17, -.27, .50), .04, "eye", 10)], 45)
    horn = [tube([(s * .16, 0, .95), (s * .55, 0, .98), (s * 1.0, -.03, 1.08), (s * 1.42, -.08, 1.36), (s * 1.62, -.10, 1.72)], [.10, .095, .075, .045, .008], "bone", 12) for s in (-1, 1)]; face = fuse([ball((0, .02, .84), (.24, .17, .20), "bone", 16), ball((0, -.02, .52), (.15, .12, .30), "bone", 16), ball((0, -.05, .14), (.125, .10, .18), "bone", 14)], .028, "bone", 3)
    for s in (-1, 1): cut(face, ball((s * .16, -.14, .74), (.065, .12, .075), "bone", 12)); cut(face, ball((s * .055, -.16, .06), (.035, .10, .07), "bone", 10))
    made("longhorn", [face, *horn], 50)
    # a tree with nothing left to drop
    rng = random.Random(5); out = []; branch((0, 0, -.2), (.05, 0, 1), 4.2, .34, 3, rng, out); out += [tube([(0, 0, .5), (math.cos(a) * .5, math.sin(a) * .5, .12), (math.cos(a) * 1.2, math.sin(a) * 1.2, -.15)], [.22, .13, .03], "bark", 6) for a in (.3, 1.5, 2.8, 4.1, 5.3)]; made("deadtree", out, 60, ao=False)
    # a crow: wings are parts 1 and 2
    b = fuse([ball((0, 0, 0), (.10, .26, .10), "feather", 14), ball((0, -.24, .06), (.075, .10, .075), "feather", 12), ball((0, .28, -.01), (.05, .16, .03), "feather", 10)], .022, "feather", 3, 380); beak = tube([(0, -.32, .06), (0, -.40, .045), (0, -.46, .02)], [.03, .02, .003], "bone", 6)
    wing = []
    for s, part in ((-1, 1), (1, 2)):
        for k in range(8): t = k / 7; root = (s * (.06 + .34 * t), -.10 + .05 * t, .05); L = .34 + .16 * math.sin(t * 2.6); a = .15 + 1.15 * t; wing.append(slab([(0, -.035), (L, -.012), (L, .012), (0, .035)], .008, "feather", 0, root, (math.pi / 2, 0, (math.pi / 2 - a * .9) if s > 0 else (math.pi / 2 + a * .9)), part))
        wing.append(tube([(s * .06, -.10, .05), (s * .26, -.16, .07), (s * .46, -.08, .05)], [.045, .035, .012], "feather", 6, part))
    made("crow", [b, beak, *wing], 60, [(0, 0, 0), (-.06, 0, .05), (.06, 0, .05)], ao=False)
    # iron and stone
    bars = [tube([(x * .22, 0, 0), (x * .22, 0, 1.9)], .016, "iron", 6) for x in range(-6, 7)] + [spun([(0, 0), (.04, .05), (.012, .10), (.045, .15), (0, .32)], "iron", 6, (x * .22, 0, 1.88)) for x in range(-6, 7)] + [box((0, 0, z), (2.9, .035, .05), "iron", .008) for z in (.25, 1.65)] + [box((-1.45, 0, 1.05), (.12, .12, 2.1), "iron", .02), ball((-1.45, 0, 2.2), .10, "iron", 12)]; made("fence", bars, 40, ao=False)
    arc = [(-.42, 0), (.42, 0), (.42, .95)] + [(.42 * math.cos(a), .95 + .30 * math.sin(a)) for a in (i * math.pi / 10 for i in range(1, 10))] + [(-.42, .95)]; made("grave", [slab(arc, .16, "stone", .02), slab([(-.30, .25), (.30, .25), (.30, .95), (-.30, .95)], .02, "dark", 0, (0, -.085, 0)), box((0, 0, .02), (1.1, .4, .14), "stone", .02)], 40)
    made("cross", [box((0, 0, .9), (.17, .14, 1.9), "stone", .025), box((0, 0, 1.28), (.92, .14, .17), "stone", .025), box((0, 0, .05), (.6, .42, .24), "stone", .03)], 40)
    # a fairground: the roof of a carousel and its pole, and a big wheel
    N = 48; roof = spun([(4.6, 0), (4.6, .10), (2.6, 1.0), (1.0, 1.9), (.3, 2.6), (.12, 3.1), (0, 3.4)], "canvasa", N, wave=lambda a, z: 1 - .05 * abs(math.sin(a * 6)) * (1 if z > .05 else 0)); repaint(roof, "canvasb", lambda c: int((math.atan2(c.y, c.x) + math.pi) / TAU * 12 + .5) % 2 == 0); scal = [slab([(-.30, 0), (.30, 0), (.26, -.38), (.12, -.52), (0, -.60), (-.12, -.52), (-.26, -.38)], .05, "gilt", .01, (4.62 * math.cos(a), 4.62 * math.sin(a), .08), (0, 0, a + math.pi / 2)) for a in (i * TAU / 48 * 1.0 for i in range(0, 48))]; lit = [ball((4.72 * math.cos(a), 4.72 * math.sin(a), .16), .055, "bulb", 6) for a in (i * TAU / 48 for i in range(48))]
    made("canopy", [roof, *scal, *lit, spun([(4.55, -.02), (.8, -.10), (.8, -3.6), (1.1, -3.8), (4.8, -3.85), (4.85, -4.0), (0, -4.0)], "mirror", N), *[box((.84 * math.cos(a), .84 * math.sin(a), -1.9), (.04, .46, 3.0), "gilt", .01, (0, 0, a)) for a in (i * TAU / 10 for i in range(10))]], 40)
    made("rod", [tube([(.03 * math.cos(i * 1.1), .03 * math.sin(i * 1.1), i * .1) for i in range(41)], .035, "gilt", 7), ball((0, 0, 0), .07, "gilt", 10)], 60, ao=False)
    R = 9; wh = [tube([(r * math.cos(a), y, r * math.sin(a)) for a in (i * TAU / 64 for i in range(64))], .07, "iron", 5, closed=True) for r in (R, R - .9) for y in (-.6, .6)] + [tube([(0, y, 0), (R * math.cos(a), y, R * math.sin(a))], .035, "iron", 4) for a in (i * TAU / 16 for i in range(16)) for y in (-.6, .6)] + [ball((R * math.cos(a), y, R * math.sin(a)), .09, "bulb", 6) for a in (i * TAU / 64 for i in range(64)) for y in (-.66, .66)] + [ball((q * R * math.cos(a), -.64, q * R * math.sin(a)), .06, "bulb", 5) for a in (i * TAU / 16 for i in range(16)) for q in (.25, .4, .55, .7)]
    for i in range(16): a = i * TAU / 16; x, z = R * math.cos(a), R * math.sin(a); wh += [box((x, 0, z - .75), (.8, .9, .7), "canvasa" if i % 2 else "canvasb", .06), box((x, 0, z - .10), (.95, 1.0, .06), "gilt", .02)]
    made("wheel", [*wh, spun([(0, -.9), (.45, -.9), (.45, .9), (0, .9)], "gilt", 20, rot=(math.pi / 2, 0, 0))], 40, ao=False)
    # what watches from above: rotors are parts 1 and 2
    heli = [fuse([ball((0, -.9, 0), (.72, 1.05, .72), "dark", 20), ball((0, .1, .12), (.66, 1.0, .62), "dark", 18), ball((0, 1.1, .3), (.30, .9, .26), "dark", 14)], .08, "dark", 4, 1500), tube([(0, 1.6, .36), (0, 4.2, .62)], [.18, .08], "dark", 10), slab([(-.05, 0), (.05, 0), (.03, 1.1), (-.03, 1.1)], .5, "dark", .01, (0, 4.2, .4)), ball((0, -1.55, -.10), (.52, .5, .42), "glass", 16), tube([(0, .1, .6), (0, .1, 1.02)], .10, "iron", 10), ball((0, -1.0, -.86), .16, "bulb", 12), ball((-.68, .2, -.1), .06, "red", 8), ball((.68, .2, -.1), .06, "red", 8)] + [tube([(s * .62, -1.7, -1.02), (s * .62, -1.5, -1.12), (s * .62, .9, -1.12)], .045, "iron", 6) for s in (-1, 1)] + [tube([(s * .4, y, -.5), (s * .62, y, -1.12)], .035, "iron", 6) for s in (-1, 1) for y in (-.7, .4)] + [box((0, .1, 1.04), (9.6, .22, .03), "dark", .01, (0, 0, a), 1) for a in (0, math.pi / 2)] + [box((.14, 4.35, .8), (.03, .10, 1.5), "dark", .01, part=2)]
    made("heli", heli, 45, [(0, 0, 0), (0, .1, 1.04), (.14, 4.35, .8)])
    # southern night: a pump that never stops nodding (part 1), a water tower
    pj = [box((0, .2, .1), (1.4, 4.6, .2), "iron", .02)] + [tube([(s * .5, y, .2), (s * .08, .3, 3.0)], .07, "iron", 6) for s in (-1, 1) for y in (-.5, 1.1)] + [box((0, 0, 3.1), (.24, 4.2, .34), "iron", .03, part=1), slab([(-.55, -.7), (-.1, -.8), (.12, 0), (-.1, .8), (-.55, .7), (-.28, 0)], .3, "iron", .02, (0, -2.1, 3.1), (0, 0, math.pi / 2), 1), box((0, 2.0, 2.7), (.7, .8, .7), "iron", .04, part=1), tube([(0, -2.55, 0), (0, -2.55, 2.4)], .025, "iron", 5), box((0, 1.7, .7), (.8, 1.0, 1.0), "iron", .04), ball((0, 0, 3.4), .06, "red", 8)]
    made("pump", pj, 40, [(0, 0, 0), (0, .3, 3.05)])
    wt = [spun([(0, 0), (1.6, .3), (2.1, 1.0), (2.1, 2.7), (1.2, 3.4), (.1, 3.9), (0, 4.2)], "iron", 28, (0, 0, 9))] + [tube([(math.cos(a) * 2.9, math.sin(a) * 2.9, 0), (math.cos(a) * 1.8, math.sin(a) * 1.8, 9.8)], .11, "iron", 6) for a in (.78, 2.35, 3.92, 5.5)] + [tube([(math.cos(a) * r, math.sin(a) * r, z) for a in (.78, 2.35, 3.92, 5.5)], .04, "iron", 4, closed=True) for r, z in ((2.6, 2.8), (2.25, 5.8))] + [tube([(0, 0, 0), (0, 0, 9)], .16, "iron", 8), tube([(math.cos(a) * 2.35, math.sin(a) * 2.35, 9.9) for a in (i * TAU / 24 for i in range(24))], .035, "iron", 4, closed=True), ball((0, 0, 13.3), .10, "red", 8)]; made("tank", wt, 40)
    # a stage lamp, a microphone hanging, an iron bed, a crown
    made("spot", [spun([(0, -.55), (.20, -.5), (.24, -.2), (.24, .3), (.30, .36), (.30, .42)], "iron", 24, (0, 0, .5), (math.pi / 2, 0, 0)), spun([(0, .40), (.27, .40)], "bulb", 24, (0, 0, .5), (math.pi / 2, 0, 0)), tube([(-.34, 0, .5), (-.36, 0, 1.0), (0, 0, 1.12), (.36, 0, 1.0), (.34, 0, .5)], .03, "iron", 6)], 40)
    made("mic", [spun([(0, 0), (.10, .02), (.13, .16), (.13, .34), (.09, .46), (0, .50)], "gilt", 24, wave=lambda a, z: 1 + .035 * math.sin(a * 24)), spun([(.135, .20), (.15, .22), (.15, .27), (.135, .29)], "iron", 24), tube([(0, 0, .5), (0, 0, 6)], .014, "iron", 5)], 50)
    bed = [box((0, 0, .5), (1.5, 2.1, .28), "cloth", .10, seg=3), box((0, -.05, .66), (1.56, 1.7, .10), "cloth", .05, seg=3), box((-.36, .78, .74), (.62, .42, .18), "cloth", .08, seg=3), box((.36, .78, .74), (.62, .42, .18), "cloth", .08, seg=3)] + [tube([(s * .78, y, 0), (s * .78, y, h)], .03, "iron", 8) for s in (-1, 1) for y, h in ((1.08, 1.5), (-1.08, .95))] + [tube([(-.78, y, h), (0, y, h + .22), (.78, y, h)], .026, "iron", 7) for y, h in ((1.08, 1.45), (-1.08, .9))] + [tube([(x * .13, y, .35), (x * .13, y, h + .2 - .22 * (x * .13 / .78) ** 2)], .012, "iron", 5) for x in range(-5, 6) for y, h in ((1.08, 1.45), (-1.08, .9))]; made("bed", bed, 40)
    made("crown", [spun([(.52, 0), (.56, .02), (.56, .22), (.52, .24), (.50, .12)], "gilt", 40)] + [tube([(.54 * math.cos(a), .54 * math.sin(a), .2), (.62 * math.cos(a), .62 * math.sin(a), .5), (.60 * math.cos(a), .60 * math.sin(a), .82)], [.09, .05, .006], "gilt", 8) for a in (i * TAU / 9 for i in range(9))] + [ball((.60 * math.cos(a), .60 * math.sin(a), .84), .045, "red", 10) for a in (i * TAU / 9 for i in range(9))], 45)
    # a doorway with nothing behind it: part 1 is the door
    fr = [box((s * .56, 0, 1.08), (.12, .22, 2.16), "wood", .015) for s in (-1, 1)] + [box((0, 0, 2.2), (1.36, .24, .14), "wood", .015)]; leaf = [box((0, 0, 1.06), (.98, .05, 2.08), "wood", .01, part=1)] + [box((x, -.03, z), (.36, .03, h), "wood", .02, part=1) for x in (-.23, .23) for z, h in ((.55, .7), (1.5, .9))] + [ball((.40, -.07, 1.02), .035, "gilt", 10, part=1)]; made("doorway", fr + leaf, 40, [(0, 0, 0), (-.49, 0, 0)])


WORLDS = {"night": night}
