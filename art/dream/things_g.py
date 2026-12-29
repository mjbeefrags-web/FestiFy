"""What the night is really about (dream-vice): what is on the table, what is in the blood, and what comes of it. Things, never anybody using them."""
import math, random
from kit import *


def ring(r, n, at=(0, 0, 0), a0=0): return [(at[0] + r * math.cos(a0 + i * TAU / n), at[1] + r * math.sin(a0 + i * TAU / n), at[2]) for i in range(n)]


def vice():
    # two foam cups, one in the other; what is in them is `syrup`
    foam = lambda z, k: spun([(0, z), (.40, z), (.42, z + .03), (.60, z + 1.42), (.64, z + 1.45), (.645, z + 1.50), (.60, z + 1.51), (.57, z + 1.46), (.555, z + 1.30)], k, 40)
    made("cup", [foam(0, "foam"), foam(.17, "foam"), spun([(0, 1.44), (.30, 1.445), (.565, 1.45)], "syrup", 40), *[box((.24 * math.cos(a) - .05, .24 * math.sin(a), 1.47), (.22, .20, .16), "ice", .04, (a, .4, a * 2)) for a in (.4, 2.3, 4.3)]], 40)
    # a chemist's bottle with its label, its lid, and what it holds
    label = spun([(.512, .35), (.515, .36), (.515, 1.02), (.512, 1.03)], "label", 40); lid = spun([(0, 1.62), (.56, 1.62), (.58, 1.60), (.58, 1.30), (.53, 1.28)], "lid", 48, wave=lambda a, z: 1 + (.02 * math.cos(a * 24) if z < 1.61 else 0))
    rng = random.Random(3); inside = [ball((.30 * math.cos(a) * rng.random() ** .5, .30 * math.sin(a), .12 + .10 * i % .8), (.13, .13, .05), "pill", 10, (rng.random() * 3, rng.random() * 3, 0)) for i, a in enumerate(rng.uniform(0, 6.28) for _ in range(16))]
    made("scrip", [*inside, spun([(0, 0), (.48, 0), (.50, .03), (.50, 1.16), (.44, 1.26), (.44, 1.32)], "amber", 40), label, lid], 40)
    # one tablet, scored across; a blister of ten
    made("tablet", [cut(cut(spun([(0, -.14), (.40, -.14), (.50, -.07), (.50, .07), (.40, .14), (0, .14)], "pill", 36), box((0, 0, .15), (1.2, .06, .10), "pill", 0)), box((0, 0, -.15), (1.2, .06, .10), "pill", 0))], 30)
    made("blister", [box((0, 0, 0), (1.5, .03, .72), "foil", .012), *[ball((x * .29, -.05, z), (.075, .035, .075), "pill", 10) for x in (-2, 0, 1, 2) for z in (-.17, .17)], *[ball((x * .29, -.03, z), (.11, .07, .11), "clear", 14) for x in (-2, -1, 0, 1, 2) for z in (-.17, .17)]], 35)
    # rolled by hand, lit: `ember` is the end that burns
    n = 26; path = [(-1.5 + 3.0 * i / n, .03 * math.sin(i * 1.3), .02 * math.sin(i * .9)) for i in range(n + 1)]; made("blunt", [tube(path, [(.10 + .07 * i / n) * (1 + .05 * math.sin(i * 2.1)) for i in range(n + 1)], "leafwrap", 16), tube([(1.50, 0, 0), (1.60, .01, 0), (1.68, .0, .01)], [.172, .165, .13], "ember", 16), *[ball((1.62 + .05 * math.cos(k), .10 * math.cos(k * 1.7), .10 * math.sin(k * 1.7)), .05, "ash", 6) for k in range(8)], tube([(-1.55, 0, 0), (-1.70, 0, .01)], [.085, .04], "leafwrap", 10)], 50)
    made("cig", [tube([(-1.0, 0, 0), (-.42, 0, 0)], .085, "cork", 18), tube([(-.42, 0, 0), (.98, 0, 0)], .083, "paper", 18), tube([(.98, 0, 0), (1.10, 0, 0), (1.15, 0, .0)], [.083, .078, .05], "ember", 18), tube([(1.12, 0, 0), (1.24, .02, -.02), (1.34, .01, -.06)], [.06, .05, .02], "ash", 8)], 40)
    # a blade, for shaving with; a note, rolled up; what they leave on the glass
    o = [(-.95, -.48), (-.86, -.48), (-.86, -.55), (.86, -.55), (.86, -.48), (.95, -.48), (.95, .48), (.86, .48), (.86, .55), (-.86, .55), (-.86, .48), (-.95, .48)]; slot = [(-.62, -.05), (-.44, -.05), (-.40, -.12), (-.24, -.12), (-.20, -.05), (.20, -.05), (.24, -.12), (.40, -.12), (.44, -.05), (.62, -.05), (.62, .05), (.44, .05), (.40, .12), (.24, .12), (.20, .05), (-.20, .05), (-.24, .12), (-.40, .12), (-.44, .05), (-.62, .05)]
    made("razor", [slab(o, .018, "steel", .006, holes=[slot]), slab([(-.86, -.55), (.86, -.55), (.86, -.49), (-.86, -.49)], .022, "edge", 0), slab([(-.86, .55), (-.86, .49), (.86, .49), (.86, .55)], .022, "edge", 0)], 30)
    turns = 3.4; N = 90; bm = bmesh.new(); rows = [[bm.verts.new((x, (.10 + .035 * i / N * turns) * math.cos(i / N * turns * TAU), (.10 + .035 * i / N * turns) * math.sin(i / N * turns * TAU))) for i in range(N + 1)] for x in (-1.1, -.55, 0, .55, 1.1)]
    for a, b in zip(rows, rows[1:]):
        for i in range(N): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bill = tag(new("roll", bm), "note"); w = bill.modifiers.new("s", "SOLIDIFY"); w.thickness = .010; made("roll", [solid(bill)], 40, ao=False)
    rng = random.Random(8); heap = [ball((-2.0 + 4.0 * i / 60 + rng.uniform(-.03, .03), rng.uniform(-.07, .07), .0), (rng.uniform(.06, .13), rng.uniform(.07, .14), rng.uniform(.04, .10)), "powder", 8) for i in range(61)]; made("line", [fuse(heap, .035, "powder", 2, 1400), *[ball((rng.uniform(-2.1, 2.1), rng.uniform(-.4, .4), .012), rng.uniform(.012, .03), "powder", 4) for _ in range(60)]], 50)
    # a needle: part 1 is the plunger
    sy = [spun([(0, -.02), (.17, 0), (.17, 1.9), (.24, 1.92), (.24, 1.98), (.17, 2.0)], "clear", 28), spun([(0, .04), (.145, .05), (.145, 1.05), (0, 1.06)], "blood", 24), spun([(.05, -.30), (.09, -.26), (.10, -.02), (0, 0)], "steel", 16), tube([(0, 0, -.30), (0, 0, -1.55), (.0, .0, -1.66)], [.024, .022, .002], "steel", 8), box((0, 0, 1.95), (.86, .22, .05), "clear", .02)] + [box((.165, -.03, .3 + i * .16), (.02, .10 if i % 2 else .16, .014), "ink", 0) for i in range(10)] + [spun([(0, 1.06), (.15, 1.07), (.15, 1.18), (0, 1.19)], "ink", 20, part=1), box((0, 0, 1.75), (.07, .07, 1.2), "clear", .01, part=1), spun([(0, 2.34), (.22, 2.34), (.22, 2.40), (0, 2.41)], "clear", 20, part=1)]; made("needle", sy[1:] + sy[:1], 40, [(0, 0, 0), (0, 0, 1.1)])
    # a spoon, bent, black underneath
    made("spoon", [cut(ball((0, 0, 0), (.36, .52, .17), "steel", 28), ball((0, 0, .14), (.33, .49, .19), "steel", 28)), tube([(0, .46, .03), (0, .70, .09), (0, 1.1, .06), (0, 1.6, -.10), (0, 2.1, -.08), (0, 2.5, .16), (0, 2.4, .42)], [.06, .055, .05, .06, .075, .085, .05], "steel", 12, flat=.35)], 45)
    # the heart. Parts: 0 it, 1 the pipes
    h = [ball((-.05, 0, -.10), (.62, .52, .70), "meat", 28), ball((.10, -.04, -.55), (.42, .40, .55), "meat", 24), ball((.20, -.05, -.88), (.22, .22, .30), "meat", 18), ball((-.38, .04, .42), (.34, .32, .32), "meat", 20), ball((.36, .02, .44), (.32, .30, .30), "meat", 20)]; heart = fuse(h, .035, "meat", 5, 5200)
    pipes = [tube([(-.05, -.02, .45), (-.06, -.02, .92), (.06, .02, 1.26), (.36, .06, 1.32), (.56, .12, 1.10), (.58, .20, .70)], [.20, .20, .19, .18, .16, .14], "pipe", 16, 1), tube([(.18, -.26, .35), (.20, -.24, .74), (.02, -.12, .98), (-.30, .0, 1.02), (-.62, .04, .96)], [.17, .165, .15, .12, .10], "vein", 14, 1), tube([(-.46, .06, .40), (-.48, .08, .95), (-.46, .08, 1.40)], [.14, .13, .11], "vein", 14, 1), *[tube([(x, .02, 1.24), (x * 1.3 + .02, .02, 1.55), (x * 1.6, .0, 1.80)], [.075, .065, .05], "pipe", 10, 1) for x in (.02, .20, .36)]]
    rng = random.Random(12); tree = BVHTree.FromObject(heart, bpy.context.evaluated_depsgraph_get()); lace = []
    for k in range(17):
        a = k * TAU / 17; p = V(.5 * math.cos(a), .45 * math.sin(a), .36); d = V(-p.x * .15 + rng.uniform(-.4, .4), rng.uniform(-.3, .3), -1).normalized(); pts, rs = [], []
        for i in range(12):
            near = tree.find_nearest(p); pts.append(tuple(near[0] + near[1] * .012)); rs.append(.034 * (1 - i / 13) + .004); d = (d + V(rng.uniform(-.5, .5), rng.uniform(-.5, .5), rng.uniform(-.2, .1))).normalized(); p = near[0] + d * .13
        lace.append(tube(pts, rs, "vein" if k % 2 else "pipe", 6))
    made("heart", [heart, *pipes, *lace], 60)
    # a skull that opens: part 1 is the jaw
    sk = fuse([ball((0, .10, .66), (.50, .62, .50), "bone", 28), ball((0, -.22, .36), (.34, .30, .26), "bone", 20), ball((-.30, -.28, .42), (.15, .20, .10), "bone", 14), ball((.30, -.28, .42), (.15, .20, .10), "bone", 14), ball((0, -.40, .72), (.36, .11, .07), "bone", 16), ball((0, -.40, .20), (.22, .16, .10), "bone", 16)], .032, "bone", 3, 9000)
    for at, r in (((-.185, -.56, .54), (.155, .34, .140)), ((.185, -.56, .54), (.155, .34, .140)), ((-.035, -.58, .32), (.045, .20, .10)), ((.035, -.58, .32), (.045, .20, .10)), ((-.40, -.12, .30), (.12, .22, .16)), ((.40, -.12, .30), (.12, .22, .16)), ((0, .02, .04), (.24, .42, .22))): cut(sk, ball(at, r, "bone", 18))
    jaw = fuse([ball((.36 * math.cos(a), -.10 - .44 * math.sin(a), -.16 - .02 * math.sin(a)), (.075, .075, .10 + .02 * math.sin(a)), "bone", 10) for a in (i * math.pi / 14 for i in range(15))] + [ball((s * .37, .0 + k * .05, -.10 + k * .12), (.06, .09, .10), "bone", 10) for s in (-1, 1) for k in range(4)], .03, "bone", 3, 2600, part=1)
    up = [box((.24 * math.cos(a), -.32 - .22 * math.sin(a), .115), (.058, .06, .12), "tooth", .016, (0, 0, a - math.pi / 2)) for a in (math.pi * (i + .5) / 12 for i in range(12))]; low = [box((.315 * math.cos(a), -.12 - .41 * math.sin(a), -.045), (.062, .055, .11), "tooth", .016, (0, 0, a - math.pi / 2), 1) for a in (math.pi * (i + 1.5) / 14 for i in range(12))]
    made("jaws", [sk, jaw, *up, *low, ball((-.185, -.30, .54), .042, "eye", 12), ball((.185, -.30, .54), .042, "eye", 12)], 50, [(0, 0, 0), (0, .06, .12)])
    # an eye, pulled out by the root
    rng = random.Random(4); root = [tube([(0, .42, 0), (.05, .70, -.04), (-.04, 1.0, -.16), (.06, 1.35, -.34), (.0, 1.75, -.60)], [.11, .09, .07, .05, .01], "nerve", 10)] + [tube([(0, .40, 0), (.14 * math.cos(a), .72, .14 * math.sin(a)), (.24 * math.cos(a + .6), 1.05, .20 * math.sin(a + .6) - .1), (.30 * math.cos(a + 1), 1.4, .2 * math.sin(a + 1) - .3)], [.05, .035, .025, .006], "vein", 6) for a in (0, 1.3, 2.5, 3.8, 5.1)]; made("eyeball", [ball((0, 0, 0), .5, "white", 40), *root], 60, ao=False)
    # a hand with nothing on it
    hand = [ball((x * .11 - .02, 0, .12 + .02 * math.sin(x)), (.065, .055, .09), "bone", 10) for x in (-1, 0, 1, 2)] + [ball((x * .10, 0, .02), (.06, .05, .05), "bone", 8) for x in (-1, 0, 1)]
    for k, (x, L, sp) in enumerate(((-.21, .30, -.55), (-.13, .40, -.16), (-.02, .45, -.02), (.10, .42, .12), (.21, .33, .30))):
        p = V(x, 0, .12 if k else .04); d = V(math.sin(sp), 0, math.cos(sp))
        for j in range(4 if k else 3): q = p + d * L * (.95 - .2 * j); c = p.lerp(q, .5); hand += [tube([tuple(p), tuple(p.lerp(q, .2)), tuple(c), tuple(p.lerp(q, .8)), tuple(q)], [.046 - .006 * j, .030 - .004 * j, .024 - .003 * j, .030 - .004 * j, .042 - .006 * j], "bone", 8)]; p = q + d * .012; d = (d + V(0, -.30, 0)).normalized()
    hand += [tube([(s * .06, 0, 0), (s * .08, 0, -.7), (s * .05, .02, -1.5)], [.055, .038, .06], "bone", 10) for s in (-1, 1)]; made("claw", hand, 50)
    ribs = [tube([(0, .02 * i, .20 * i - .1), (0, .02 * i, .20 * i)], [.085, .07], "bone", 10) for i in range(9)] + [tube([(s * .05, .02 * i, .2 * i), (s * w * .7, .16, .2 * i + .04), (s * w, -.10, .2 * i - .06), (s * w * .82, -.42, .2 * i - .18), (s * .10, -.56, .2 * i - .20)], [.035, .042, .040, .034, .022], "bone", 8, flat=.6) for s in (-1, 1) for i in range(2, 9) for w in (.34 + .28 * math.sin((i - .6) * .33),)] + [tube([(0, -.57, .25), (0, -.60, 1.0), (0, -.55, 1.5)], [.03, .055, .07], "bone", 8, flat=.5)] + [tube([(0, -.50, 1.50), (s * .30, -.36, 1.62), (s * .62, -.05, 1.66)], [.04, .035, .045], "bone", 8) for s in (-1, 1)]; made("ribs", ribs, 50)
    # a knife
    made("knife", [slab([(-.13, 0), (.13, 0), (.13, 1.45), (.05, 1.80), (-.13, 2.12)], .035, "steel", .012), slab([(.095, .02), (.135, .02), (.135, 1.46), (.05, 1.82), (-.13, 2.14), (.09, 1.45)], .012, "edge", 0), box((0, 0, -.02), (.42, .10, .08), "ink", .02), box((0, 0, -.48), (.20, .13, .86), "ink", .05), *[ball((0, -.065, z), .028, "steel", 8) for z in (-.22, -.5, -.78)]], 35)
    # a length of snake, to be laid nose to tail, and its head: part 1 is the lower jaw
    seg = spun([(.44, -.62), (.485, -.3), (.50, 0), (.485, .3), (.44, .62)], "scale", 28, wave=lambda a, z: 1 - .16 * max(0, -math.sin(a)) ** 2); made("coil", [seg], 80, ao=False)
    top = fuse([ball((0, .3, 0), (.42, .55, .30), "scale", 20), ball((0, -.35, .02), (.40, .55, .24), "scale", 20), ball((0, -.85, .0), (.25, .30, .17), "scale", 16), ball((-.27, -.20, .14), (.14, .24, .13), "scale", 12), ball((.27, -.20, .14), (.14, .24, .13), "scale", 12)], .04, "scale", 4, 2600); under = fuse([ball((0, .15, -.16), (.36, .5, .13), "belly", 16), ball((0, -.45, -.17), (.31, .45, .09), "belly", 16), ball((0, -.85, -.16), (.19, .22, .07), "belly", 12)], .035, "belly", 3, 1200, part=1)
    made("viper", [top, under, *[tube([(s * .15, -.92, -.06), (s * .15, -.98, -.28), (s * .13, -.90, -.50)], [.045, .032, .004], "tooth", 8) for s in (-1, 1)], *[ball((s * .33, -.34, .17), .085, "eye", 12) for s in (-1, 1)], tube([(0, -.9, -.10), (0, -1.3, -.13), (0, -1.6, -.08)], [.03, .025, .02], "tongue", 6, 1), *[tube([(0, -1.6, -.08), (s * .06, -1.78, -.03), (s * .14, -1.95, -.08)], [.02, .014, .003], "tongue", 6, 1) for s in (-1, 1)]], 60, [(0, 0, 0), (0, .42, -.10)])
    # what they hang by the bed, and what they put on your wrists
    made("drip", [spun([(0, .06), (.30, .17), (.38, .40), (.39, .95), (0, .96)], "blood", 24, wave=lambda a, z: .52 + .45 * abs(math.cos(a)) ** .5), tube([(0, 0, 0), (0, 0, -.18)], .05, "clear", 10), spun([(0, -.55), (.075, -.52), (.085, -.24), (.05, -.18)], "clear", 14), tube([(0, 0, -.55), (.02, 0, -1.4), (-.06, .02, -2.4), (.10, 0, -3.4), (.0, 0, -4.4)], .025, "blood", 6), spun([(0, 0), (.10, .02), (.36, .16), (.44, .40), (.45, 1.2), (.40, 1.42), (.10, 1.50), (0, 1.50)], "clear", 28, wave=lambda a, z: .55 + .45 * abs(math.cos(a)) ** .5), tube([(-.10, 0, 1.5), (-.08, 0, 1.68), (.08, 0, 1.68), (.10, 0, 1.5)], .025, "steel", 6)], 45)
    cuff = lambda x: [tube([(x + .36 * math.cos(a), 0, .36 * math.sin(a)) for a in (i * TAU / 36 for i in range(36))], .055, "steel", 8, closed=True, flat=1.7), box((x + (-.40 if x > 0 else .40), 0, 0), (.24, .13, .26), "steel", .03)]; made("cuffs", cuff(-.72) + cuff(.72) + [tube([(-.17 + .17 * k + .085 * math.cos(a), .06 * math.sin(a) * (k % 2), .06 * math.sin(a) * (1 - k % 2)) for a in (i * TAU / 12 for i in range(12))], .020, "steel", 5, closed=True) for k in range(3)], 45)
    # a mask for when there is no air
    gm = [fuse([ball((0, .05, .1), (.42, .42, .52), "ink", 24), ball((0, -.22, -.18), (.28, .26, .26), "ink", 18)], .035, "ink", 4, 2600)] + [spun([(.19, 0), (.21, .02), (.21, .10), (.17, .12)], "steel", 28, (s * .19, -.34, .20), (math.pi / 2, 0, s * .28)) for s in (-1, 1)] + [ball((s * .185, -.33, .20), (.165, .07, .165), "eye", 20, (0, 0, s * .28)) for s in (-1, 1)] + [spun([(0, 0), (.17, 0), (.19, .03), (.19, .30), (.15, .34), (0, .34)], "ink", 28, (0, -.42, -.26), (math.pi / 2 + .35, 0, 0), wave=lambda a, z: 1 + .025 * math.cos(a * 16)), tube([(0, -.70, -.40), (0, -.95, -.72), (.06, -.80, -1.25), (.0, -.45, -1.8), (-.1, -.2, -2.5)], [.115, .115, .115, .115, .11], "ink", 14)]; made("gasmask", gm, 45)
    # a rose with its thorns, a dead one
    petals = []
    for k in range(17): a = k * 2.4; r = .05 + .030 * k; tilt = .15 + k * .062; b = ball((0, 0, 0), (.12 + .013 * k, .018, .17 + .010 * k), "petal", 12); move(b, (0, 0, .15)); move(b, (r * math.cos(a), r * math.sin(a), 0), (-tilt, 0, a - math.pi / 2)); petals.append(b)
    made("blackrose", petals + [tube([(0, 0, .02), (.03, 0, -.6), (-.04, .02, -1.3), (.05, 0, -2.0)], [.05, .035, .035, .03], "thorn", 8)] + [spun([(.035, 0), (0, .14)], "thorn", 6, (.02 * math.cos(z), 0, -z), (math.pi / 2, 0, z * 3)) for z in (.4, .7, 1.0, 1.35, 1.7)], 60)
    # their colours are their own, whatever world they turn up in
    PAINTS[:] = ["v" + p for p in PAINTS]


WORLDS = {"vice": vice}
