"""The city the giant stands in: a film set of one, all model kits. Every building is put together bay by bay, floor by floor, and every
piece knows its own middle, so that when a fist goes through a wall Festi can throw the pieces of it, and later run the film backwards.

    blender -b --factory-startup -P build.py -- city"""
import gzip, json, math, os, struct
import bpy
import numpy as np

SCALE = 90.0; GROUND = -9.0; g = np.random.default_rng(7)
TUB = 15                                                   # the water tank he picks up: not part of a building, moved as one thing
PLAIN, LIT, WATER = 0, 1, 2
P, N, C, K, A, W, I, Z = [], [], [], [], [], [], [], []       # corners, normals, middles, colours, light, kind, which building, which piece
BRICK, OCHRE, CREAM, MILL, SLATE, STEEL, YELLOW = (.20, .070, .045), (.30, .165, .055), (.42, .36, .27), (.050, .115, .125), (.075, .080, .10), (.10, .11, .12), (.42, .24, .03)


def quad(a, b, c, d, col, core, who, seed, light=1.0, kind=PLAIN):
    """Four corners, anticlockwise from outside; `light` is one number, or one for each corner."""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d)); n = np.cross(b - a, d - a); n = n / (np.linalg.norm(n) + 1e-9); l = np.broadcast_to(light, 4)
    for p, q in zip((a, b, c, d), l): P.append(p); N.append(n); C.append(core); K.append(col); A.append(q); W.append(kind); I.append(who); Z.append(seed)


def box(o, x, y, z, col, core, who, seed, light=1.0, faces="xXyYzZ"):
    """A box from its middle and three half sides."""
    o, x, y, z = (np.asarray(v, float) for v in (o, x, y, z)); s = {"X": (x, y, z), "x": (-x, z, y), "Y": (y, z, x), "y": (-y, x, z), "Z": (z, x, y), "z": (-z, y, x)}
    for f in faces: n, u, v = s[f]; quad(o + n - u - v, o + n + u - v, o + n + u + v, o + n - u + v, col, core, who, seed, light)


def shade(col, much=.16): return tuple(np.clip(np.array(col) * (1 + g.uniform(-much, much)), 0, 1))


def bay(o, u, n, w, h, style, who, wall, trim, glass, fine, seed):
    """One window of one floor: `o` the middle of its bottom edge, `u` along the wall, `n` out of it."""
    up = np.array((0, 1.0, 0)); core = o + up * h / 2 - n * .5; at = lambda x, y, d: o + u * x + up * y + n * d; col = shade(wall); hw, lo, hi = w * style["wide"] / 2, h * style["low"], h * style["high"]; arch = style.get("arch", 0) * hw; q = lambda *a, **k: quad(*a, core, who, seed, **k)
    W2 = w / 2; steps = 7 if arch else 1; xs = np.linspace(-hw, hw, steps + 1); top = [hi - arch + arch * math.sqrt(max(0, 1 - (x / hw) ** 2)) if arch else hi for x in xs]
    q(at(-W2, 0, 0), at(W2, 0, 0), at(W2, lo, 0), at(-W2, lo, 0), col, light=(.72, .72, .9, .9)); q(at(-W2, lo, 0), at(-hw, lo, 0), at(-hw, h, 0), at(-W2, h, 0), col, light=.95); q(at(hw, lo, 0), at(W2, lo, 0), at(W2, h, 0), at(hw, h, 0), col, light=.95)
    for i in range(steps):                                                                                           # over the window, and the way in to it
        q(at(xs[i], top[i], 0), at(xs[i + 1], top[i + 1], 0), at(xs[i + 1], h, 0), at(xs[i], h, 0), col, light=.92); q(at(xs[i], top[i], -.55), at(xs[i + 1], top[i + 1], -.55), at(xs[i + 1], top[i + 1], 0), at(xs[i], top[i], 0), trim, light=(.2, .2, .5, .5))
    q(at(-hw, lo, -.55), at(-hw, top[0], -.55), at(-hw, top[0], 0), at(-hw, lo, 0), trim, light=(.3, .3, .7, .7)); q(at(hw, lo, 0), at(hw, top[-1], 0), at(hw, top[-1], -.55), at(hw, lo, -.55), trim, light=(.7, .7, .3, .3)); q(at(-hw, lo, 0), at(hw, lo, 0), at(hw, lo, -.55), at(-hw, lo, -.55), trim, light=.8)
    lamp = g.uniform() < style["lamps"]; c = tuple(np.array(((1.0, .62, .25), (1.0, .80, .48), (.55, .78, 1.0))[g.choice(3, p=(.5, .35, .15))]) * g.uniform(.35, 1)) if lamp else shade(glass, .3)
    for i in range(steps): q(at(xs[i], lo, -.5), at(xs[i + 1], lo, -.5), at(xs[i + 1], top[i + 1], -.5), at(xs[i], top[i], -.5), c, light=(.55, .55, 1, 1) if lamp else .8, kind=LIT if lamp else PLAIN)
    q(at(W2, 0, -1.3), at(-W2, 0, -1.3), at(-W2, h, -1.3), at(W2, h, -1.3), SLATE, light=.35)                          # what you see of it from inside
    if fine:
        cols, rows, t = style["bars"]; tall = hi - lo
        for k in range(1, cols): x = -hw + 2 * hw * k / cols; y1 = float(np.interp(x, xs, top)); q(at(x - t, lo, -.36), at(x + t, lo, -.36), at(x + t, y1, -.36), at(x - t, y1, -.36), trim, light=.85)
        for k in range(1, rows): y = lo + (tall - arch) * k / rows; q(at(-hw, y - t, -.34), at(hw, y - t, -.34), at(hw, y + t, -.34), at(-hw, y + t, -.34), trim, light=.85)
        box(at(0, lo - .10, .16), u * (hw + .22), up * .10, n * .20, trim, core, who, seed, faces="XxYyZ")                                                   # the sill
        if arch: [q(at(xs[i] * 1.0, top[i], .10), at(xs[i + 1], top[i + 1], .10), at(xs[i + 1] * 1.16, top[i + 1] + .30, .10), at(xs[i] * 1.16, top[i] + .30, .10), trim, light=1.0) for i in range(steps)]
        if style.get("cage") and g.uniform() < .55: [box(at(-hw + 2 * hw * k / 7, (lo + hi) / 2, .22), u * .035, up * (tall / 2), n * .035, STEEL, core, who, seed, faces="xXZ") for k in range(8)]
        if g.uniform() < style.get("units", 0): box(at(g.uniform(-hw * .3, hw * .3), lo + .42, .35), u * .52, up * .36, n * .45, (.24, .24, .23), core, who, seed)
    p = style["pier"]
    if p: box(at(-W2, h / 2, p / 2), u * p, up * (h / 2), n * (p / 2), trim if style.get("trimmed") else col, core, who, seed, faces="xXZ")
    b = style["band"]
    if b: box(at(0, h - b / 2, b * .5), u * W2, up * (b / 2), n * (b * .5), trim, core, who, seed, faces="yYZ")


GRID = dict(wide=.74, low=.16, high=.86, bars=(4, 5, .055), lamps=.17, pier=.34, band=.34, units=.05)
OLD = dict(wide=.46, low=.22, high=.86, arch=1.0, bars=(2, 2, .075), lamps=.26, pier=0, band=.16, units=.10)
CAGED = dict(wide=.62, low=.24, high=.80, bars=(5, 3, .045), lamps=.20, pier=.46, band=.26, cage=1, units=.08, trimmed=1)
WORKS = dict(wide=.84, low=.12, high=.90, bars=(6, 6, .05), lamps=.12, pier=.22, band=.24, units=0)


def building(who, x, z, wide, deep, floors, w, h, style, wall, trim, glass=(.020, .032, .045), fine=True, turn=0.0, stop=None, roof=()):
    """`x`, `z` its middle on the ground; `wide` and `deep` in windows of `w` metres; `turn` in degrees."""
    a = math.radians(turn); ux, uz = np.array((math.cos(a), 0, -math.sin(a))), np.array((math.sin(a), 0, math.cos(a))); mid = np.array((x, GROUND, z)); W2, D2 = wide * w / 2, deep * w / 2; up = np.array((0, 1.0, 0)); H = floors * h
    for f in range(floors):
        for i in range(wide): bay(mid + ux * (-W2 + w * (i + .5)) + uz * D2 + up * f * h, ux, uz, w, h, style, who, wall, trim, glass, fine, g.uniform())
        for i in range(deep):
            bay(mid + ux * W2 + uz * (D2 - w * (i + .5)) + up * f * h, -uz, ux, w, h, style, who, wall, trim, glass, fine, g.uniform()); bay(mid - ux * W2 + uz * (-D2 + w * (i + .5)) + up * f * h, uz, -ux, w, h, style, who, wall, trim, glass, fine, g.uniform())
        for i in range(wide):                                                                                         # floors, for when the front is off, and a wall down the middle of them
            c = mid + ux * (-W2 + w * (i + .5)) + up * (f + 1) * h; s = g.uniform(); box(c - up * .22, ux * (w / 2 - .05), uz * (D2 - 1.4), up * .20, SLATE, c, who, s, .55, "yYZz"); q = c - up * h / 2; quad(q - ux * w / 2 - up * h / 2, q + ux * w / 2 - up * h / 2, q + ux * w / 2 + up * h / 2, q - ux * w / 2 + up * h / 2, shade((.09, .07, .06)), q, who, s, .45)
    for s, n, u, long, off in ((1, uz, ux, W2, D2), (1, ux, -uz, D2, W2), (-1, -ux, uz, D2, W2)):                      # a cornice and a parapet, in lengths
        m = max(2, int(long * 2 / 3.2))
        for k in range(m): c = mid + n * off + u * (-long + 2 * long * (k + .5) / m) + up * H; sd = g.uniform(); box(c + n * .30 + up * .20, u * (long / m), up * .34, n * .55, trim, c, who, sd); box(c + up * .95, u * (long / m), up * .50, n * .16, shade(wall), c, who, sd)
        if fine: [box(mid + n * (off + .42) + u * t + up * (H - .42), u * .16, up * .30, n * .30, trim, mid + n * off + u * t + up * H, who, g.uniform(), .7, "xXzZ") for t in np.arange(-long + .5, long, 1.1)]
    n = max(2, int(W2 * 2 / 4))
    for i in range(n):
        for k in range(2): c = mid + ux * (-W2 + 2 * W2 * (i + .5) / n) + uz * (-D2 + D2 * (k + .5) * 2 / 2) + up * (H + .1); quad(c - ux * W2 / n + uz * D2 / 2, c + ux * W2 / n + uz * D2 / 2, c + ux * W2 / n - uz * D2 / 2, c - ux * W2 / n - uz * D2 / 2, SLATE, c, who, g.uniform(), .7)
    for kind, rx, rz in roof:
        c = mid + ux * rx * W2 + uz * rz * D2 + up * H; s = g.uniform()
        if kind == "hut": box(c + up * 1.7, ux * 2.0, up * 1.7, uz * 1.6, shade(wall), c, who, s); box(c + up * 3.5, ux * 2.2, up * .12, uz * 1.8, trim, c, who, s)
        if kind == "fans": [box(c + ux * k * 2.0 + up * .6, ux * .8, up * .6, uz * .8, STEEL, c, who, s) for k in (-1, 0, 1)]
        if kind == "tank": barrel(c + up * 3.0, 1.9, 3.4, who, s, (.16, .085, .045), roof=True); [box(c + ux * 1.3 * i + uz * 1.3 * k + up * 1.5, ux * .10, up * 1.5, uz * .10, STEEL, c, who, s) for i in (-1, 1) for k in (-1, 1)]
        if kind == "mast": box(c + up * 5, ux * .10, up * 5, uz * .10, STEEL, c, who, s); [box(c + up * (3 + 2 * k), ux * (1.6 - .4 * k), up * .05, uz * .05, STEEL, c, who, s) for k in range(3)]; quad(*[c + up * 10 + d for d in (-ux * .3 + uz * .1, ux * .3 + uz * .1, ux * .3 + uz * .1 + up * .6, -ux * .3 + uz * .1 + up * .6)], (1, .05, .03), c, who, s, 1, LIT)


def barrel(c, r, h, who, seed, col, roof=False, open_=False, sides=20, core=None):
    up = np.array((0, 1.0, 0)); core = c if core is None else core; ring = lambda a, rr, y: c + np.array((math.cos(a) * rr, y, math.sin(a) * rr)); T = np.linspace(0, math.tau, sides + 1)
    for a, b in zip(T, T[1:]):
        k = shade(col, .22); quad(ring(b, r, 0), ring(a, r, 0), ring(a, r, h), ring(b, r, h), k, core, who, seed, (.6, .6, 1, 1)); quad(ring(a, r, 0), ring(b, r, 0), c, c, k, core, who, seed, .5)
        for y in (.12, .5, .88): quad(ring(b, r * 1.03, h * y - .10), ring(a, r * 1.03, h * y - .10), ring(a, r * 1.03, h * y + .10), ring(b, r * 1.03, h * y + .10), STEEL, core, who, seed)
        if roof: quad(ring(b, r * 1.12, h), ring(a, r * 1.12, h), c + up * (h + r * .62), c + up * (h + r * .62), shade(SLATE), core, who, seed)
        if open_: quad(ring(a, r * .94, h * .1), ring(b, r * .94, h * .1), ring(b, r * .94, h), ring(a, r * .94, h), k, core, who, seed, (.3, .3, .8, .8)); quad(ring(b, r * 1.06, h), ring(a, r * 1.06, h), ring(a, r * .92, h + .05), ring(b, r * .92, h + .05), STEEL, core, who, seed); quad(ring(b, r * .95, h * .86), ring(a, r * .95, h * .86), c + up * h * .86, c + up * h * .86, (.04, .22, .50), core, who, seed, 1, WATER)
        if open_: m = (a + b) / 2; box(ring(m, r * 1.05, h + .55), (.05, 0, 0), (0, .55, 0), (0, 0, .05), STEEL, core, who, seed); p, q = ring(a, r * 1.05, h + 1.05), ring(b, r * 1.05, h + 1.05); quad(q, p, p + up * .12, q + up * .12, STEEL, core, who, seed)


def lattice(who, a, b, r, bays, col):
    """A square steel tower, or an arm: four legs and a zigzag."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, (.3, .1, .95)); u /= np.linalg.norm(u); v = np.cross(d, u); long = np.linalg.norm(b - a); L = [u + v, u - v, -u - v, -u + v]
    def stick(p, q, t, core, s): e = (q - p) / 2; f = e / (np.linalg.norm(e) + 1e-9); x = np.cross(f, (.2, .5, .84)); x /= np.linalg.norm(x); box((p + q) / 2, e, x * t, np.cross(f, x) * t, col, core, who, s, .95, "yYzZ")
    for k in range(bays):
        p, q = a + d * long * k / bays, a + d * long * (k + 1) / bays; core, s = (p + q) / 2, g.uniform()
        for i in range(4): stick(p + L[i] * r, q + L[i] * r, .13, core, s); stick(p + L[i] * r, q + L[(i + 1) % 4] * r, .07, core, s); stick(q + L[i] * r, q + L[(i + 1) % 4] * r, .07, core, s)


def build(here):
    building(0, -25, -32, 5, 3, 11, 3.6, 3.6, GRID, BRICK, CREAM, turn=14, roof=(("hut", .4, -.2), ("fans", -.4, 0)))                    # left of him: this is the one the arm goes through
    building(1, 26, -33, 5, 3, 9, 3.7, 3.7, CAGED, OCHRE, CREAM, turn=-13, roof=(("tank", -.3, -.1), ("fans", .5, .1)))                  # right of him: a foot
    building(2, -43, -22, 4, 3, 7, 3.4, 3.8, OLD, OCHRE, CREAM, turn=24, roof=(("hut", 0, 0),))
    building(3, 45, -23, 4, 3, 8, 3.4, 3.7, WORKS, MILL, STEEL, turn=-24, roof=(("mast", .3, 0), ("fans", -.4, 0)))
    building(4, -15, -60, 5, 2, 15, 4.0, 3.8, WORKS, SLATE, STEEL, fine=False, turn=5, roof=(("mast", 0, 0),))
    building(5, 14, -63, 5, 2, 13, 4.2, 3.9, GRID, BRICK, SLATE, fine=False, turn=-4, roof=(("tank", .3, 0),))
    building(6, -46, -53, 5, 2, 12, 4.0, 3.9, CAGED, MILL, CREAM, fine=False, turn=16, roof=(("tank", 0, 0),))
    building(7, 47, -54, 5, 2, 14, 4.0, 3.9, OLD, BRICK, CREAM, fine=False, turn=-16, roof=(("mast", 0, 0),))
    building(8, -66, -34, 4, 3, 9, 4.0, 3.9, GRID, SLATE, STEEL, fine=False, turn=30); building(9, 68, -36, 4, 3, 10, 4.0, 3.9, WORKS, BRICK, STEEL, fine=False, turn=-30, roof=(("tank", 0, 0),))
    lattice(10, (35, GROUND, -45), (35, 42, -45), 1.1, 18, YELLOW); lattice(10, (49, 40, -45), (6, 40, -47), .8, 16, YELLOW); box((47, 38.6, -45), (1.6, 0, 0), (0, 1.3, 0), (0, 0, 1.2), SLATE, np.array((47., 39, -45)), 10, .5)
    lattice(11, (17.5, GROUND, -25), (17.5, 9.6, -25), 2.3, 7, STEEL)                                                 # what the tub stands on
    barrel(np.array((17.5, 9.8, -25.)), 4.3, 5.4, TUB, .5, (.10, .17, .22), open_=True, sides=28, core=np.array((17.5, 12.4, -25.)))
    n = len(P); me = bpy.data.meshes.new("city"); f = np.arange(n).reshape(-1, 4); back = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); me.from_pydata([tuple(v) for v in back(np.array(P))], [], [tuple(map(int, q)) for q in f]); ob = bpy.data.objects.new("City", me); bpy.context.scene.collection.objects.link(ob)
    col = me.color_attributes.new("colour", "FLOAT_COLOR", "POINT"); col.data.foreach_set("color", np.c_[np.array(K) * np.array(A)[:, None], np.ones(n)].astype(np.float32).ravel()); me.attributes.new("building", "INT", "POINT").data.foreach_set("value", np.array(I, np.int32))
    m = bpy.data.materials.new("City"); m.use_nodes = True; t = m.node_tree; c = t.nodes.new("ShaderNodeVertexColor"); c.layer_name = "colour"; t.links.new(c.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"]); t.nodes["Principled BSDF"].inputs["Roughness"].default_value = .7; me.materials.append(m)
    print("CITY", n, "points", n // 2, "triangles", "tallest", round(max(p[1] for p in P), 1)); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "festival-city.blend"), compress=True); export(here, f)


def export(here, f):
    n = len(P); q15 = lambda a: np.rint(np.clip(a, -1, 1) * 32767).astype(np.int16); i = np.array(I); pos = np.zeros((n, 4), np.int16); pos[:, :3] = q15(np.array(P) / SCALE); pos[:, 3] = i * 1000; core = np.zeros((n, 4), np.int16); core[:, :3] = q15(np.array([tuple(c) for c in C]) / SCALE); core[:, 3] = q15(np.array(Z))
    nor = np.zeros((n, 4), np.int8); nor[:, :3] = np.rint(np.array(N) * 127); w = np.array(W); nor[:, 3] = w * 40; paint = np.zeros((n, 4), np.uint8); paint[:, :3] = np.rint(np.sqrt(np.clip(np.array(K), 0, 1)) * 255); paint[:, 3] = np.rint(np.clip(np.array(A), 0, 1) * 255); tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]], 1).reshape(-1)
    head, blobs, size = {"scale": SCALE, "vertices": n, "indices": len(tri)}, [], 0
    for k, a in (("position", pos), ("core", core), ("normal", nor), ("paint", paint), ("index", tri.astype(np.uint32))): b = a.tobytes(); head[k] = size; b += b"\0" * (-len(b) % 4); blobs.append(b); size += len(b)
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); out = os.path.normpath(os.path.join(here, "..", "..", "apps", "web", "src", "festival", "assets", "city.pack"))
    with open(out, "wb") as h: h.write(gzip.compress(b"FEST" + struct.pack("<I", len(j)) + j + b"".join(blobs), 9, mtime=0))
    print("OUT city.pack", round(os.path.getsize(out) / 1e6, 2), "MB")
