"""Paint for the toys (toy.py): a face, ink for the chest and the arms. Drawn here, ours, nobody's real tattoos.

    python textures/toys.py      writes toy_*.png next to this file"""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
import draw as D
HERE = os.path.dirname(os.path.abspath(__file__)); random.seed(11); U, G = random.uniform, random.gauss
INK = (8, 9, 14, 245); RED = (170, 26, 34, 190); GREEN = (30, 130, 58, 190)


def face(spiral):
    """0.22 m square, 1.555 m up. The shape is in the model; this is only what a brush would add."""
    N = 2048; k = N / .22; P = lambda x, z: (N * (.5 + x / .22), N * (1 - (z - 1.555) / .22)); im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    def layer(draw, blur=0):
        nonlocal im
        l = Image.new("RGBA", (N, N), (0, 0, 0, 0)); draw(ImageDraw.Draw(l)); im = Image.alpha_composite(im, l.filter(ImageFilter.GaussianBlur(blur)) if blur else l)
    el = lambda d, x, z, w, h, c: d.ellipse([*P(x - w, z + h), *P(x + w, z - h)], fill=c); dark = (26, 11, 8)
    layer(lambda d: [el(d, s * .036, 1.688, .023, .015, (*dark, 120)) for s in (-1, 1)], 40); layer(lambda d: [el(d, s * .058, 1.640, .012, .028, (*dark, 70)) for s in (-1, 1)], 50)
    if spiral:   # sockets black all the way round, blackest underneath, with a brushed edge
        layer(lambda d: [el(d, x * .036, 1.6795, .0285, .0225, (5, 5, 6, 245)) for x in (-1, 1)], 22); layer(lambda d: [el(d, x * .036, 1.6775, .0240, .0185, (3, 3, 4, 255)) for x in (-1, 1)], 7)
    lip = [(-.0325, 1.6070), (-.020, 1.6140), (-.0075, 1.6185), (0, 1.6165), (.0075, 1.6185), (.020, 1.6140), (.0325, 1.6070), (.020, 1.5965), (.008, 1.5925), (-.008, 1.5925), (-.020, 1.5965)]
    layer(lambda d: d.polygon([P(*q) for q in lip], fill=(92, 44, 38, 150)), 9); layer(lambda d: d.line([P(-.034, 1.6068), P(-.012, 1.6058), P(0, 1.6066), P(.012, 1.6058), P(.034, 1.6068)], fill=(24, 8, 7, 230), width=9), 4)
    def hairs(n, at, lean, long=20, a=170, w=3):
        def go(d):
            for _ in range(n): x, z = P(*at()); d.line([x, z, x + G(lean, 4), z + long], fill=(9, 6, 6, a), width=w)
        layer(go, 1.2)
    for s in (-1, 1):
        def brow():
            t = random.random(); return s * (.0165 + .042 * t), 1.7045 + .0075 * math.sin(t * 2.3) - .004 * t + G(0, .0017 * (1 - .55 * t))
        hairs(420 if spiral else 1500, brow, s * 11, 10, 120 if spiral else 200)
    if spiral: return D.bleed(im)   # smooth: a toy's face, nothing on it but the eyes
    hairs(1300, lambda: (lambda q: (q * .029, 1.6262 - .012 * abs(q) ** 2 + G(0, .0014)))(U(-1, 1)), 3, 16, 190); hairs(1500, lambda: (G(0, .0095), 1.576 + G(0, .0055)), 1, 18, 210)
    hairs(1700, lambda: (lambda s, t: (s * (.064 + .008 * (1 - t) + G(0, .003)), 1.585 + .075 * t))(random.choice((-1, 1)), random.random()), 0, 14, 105)
    return D.bleed(im)


def pen(im, pts, w, c=INK, wob=1.0):
    w = w * 1.45 if c == INK else w; d = ImageDraw.Draw(im); q = [(x + G(0, wob), y + G(0, wob)) for x, y in pts]; d.line(q, fill=c, width=int(w), joint="curve")
    for x, y in (q[0], q[-1]): d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=c)


def arc(x, y, r, a, b, n=26, rr=None): return [(x + (r + ((rr or r) - r) * i / n) * math.cos(a + (b - a) * i / n), y + (r + ((rr or r) - r) * i / n) * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]


def rose(im, x, y, r, tint=None):
    if tint: l = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r * .8, y - r * .8, x + r * .8, y + r * .8], fill=tint); im.alpha_composite(l.filter(ImageFilter.GaussianBlur(r * .12)))
    pen(im, arc(x, y, r * .10, 0, 9, 50, r * .42), r * .055)
    for i in range(6): a = i * 1.05 + .3; cx, cy = x + math.cos(a) * r * .55, y + math.sin(a) * r * .55; pen(im, arc(cx, cy, r * .40, a - 1.7, a + 1.7), r * .06); pen(im, arc(cx, cy, r * .28, a - 1.2, a + 1.0), r * .03)
    for a in (2.4, .7): pen(im, arc(x + math.cos(a) * r * 1.25, y + math.sin(a) * r * 1.25, r * .34, a + 1.9, a + 4.6), r * .05); pen(im, [(x + math.cos(a) * r * .95, y + math.sin(a) * r * .95), (x + math.cos(a) * r * 1.6, y + math.sin(a) * r * 1.6)], r * .04)


def flames(im, x, y, w, h, n=5, c=INK):
    for i in range(n):
        u = (i + .5) / n - .5; b = x + u * w; t = h * (1 - 1.1 * abs(u)) * U(.85, 1.1); s = 1 if i % 2 else -1
        L = [(b - w / n * .5 + (w / n * .5 + s * w * .05 * math.sin(k * 3.6)) * k, y - t * k) for k in [j / 16 for j in range(17)]]; Rr = [(b + w / n * .5 + (-w / n * .5 + s * w * .05 * math.sin(k * 3.6)) * k, y - t * k) for k in [j / 16 for j in range(17)]]
        ImageDraw.Draw(im).polygon(L + Rr[::-1], fill=(c[0], c[1], c[2], 150)); pen(im, L, 7, c); pen(im, Rr, 7, c)


def wing(im, x, y, w, h, flip=1):
    for i in range(9): k = i / 8; pen(im, [(x + flip * w * u * (1 - .55 * k), y - h * math.sin(u * 2.2) * (1 - .75 * k) + h * .55 * k + h * .25 * u * u) for u in [j / 20 for j in range(21)]], 8 - 4 * k)


def cactus(im, x, y, h):
    for dx, y0, y1 in ((0, y, y - h),): pen(im, [(x, y0), (x, y1)], h * .20)
    for s, q in ((-1, .45), (1, .60)): pen(im, [(x, y - h * q), (x + s * h * .27, y - h * q), (x + s * h * .27, y - h * (q + .28))], h * .12)
    d = ImageDraw.Draw(im)
    for i in range(12): d.line([x - 3, y - h * i / 12, x + 3, y - h * i / 12 - 5], fill=(150, 160, 150, 160), width=3)


def bolt(im, x, y, h, c=INK): pen(im, [(x + h * .16, y - h), (x - h * .14, y - h * .46), (x + h * .15, y - h * .52), (x - h * .12, y)], h * .055, c)
def star(im, x, y, r): pen(im, [(x + math.cos(-1.571 + i * 2.513) * r, y + math.sin(-1.571 + i * 2.513) * r) for i in range(6)], r * .10)


def eye(im, x, y, r):
    pen(im, [(x + r * q, y - r * .5 * (1 - q * q)) for q in [j / 10 - 1 for j in range(21)]], r * .06); pen(im, [(x + r * q, y + r * .5 * (1 - q * q)) for q in [j / 10 - 1 for j in range(21)]], r * .06); pen(im, arc(x, y, r * .05, 0, 14, 60, r * .40), r * .05)
    for i in range(14): a = i * math.tau / 14; pen(im, [(x + math.cos(a) * r * 1.15, y + math.sin(a) * r * .85), (x + math.cos(a) * r * 1.42, y + math.sin(a) * r * 1.10)], r * .05)


def words(im, t, x, y, size, turn=0, c=INK):
    from PIL import ImageFont
    f = ImageFont.truetype("comicz.ttf", size); l = Image.new("RGBA", (int(size * len(t)), size * 2), (0, 0, 0, 0)); ImageDraw.Draw(l).text((l.width / 2, l.height / 2), t, font=f, fill=c, anchor="mm"); l = l.rotate(turn, expand=True, resample=Image.BICUBIC); im.alpha_composite(l, (int(x - l.width / 2), int(y - l.height / 2)))


def arm(k):
    """Unrolled: across is round the arm (the outside of it in the middle), down is shoulder to wrist."""
    im = Image.new("RGBA", (1024, 2048), (0, 0, 0, 0))
    if k == 0:
        wing(im, 330, 330, 420, 200); eye(im, 520, 560, 120); flames(im, 520, 900, 420, 230, 5); star(im, 300, 700, 48); pen(im, arc(760, 700, 60, 0, 6.3), 9); eye(im, 760, 700, 34); words(im, "HI", 300, 480, 110, 12); cactus(im, 800, 520, 170); rose(im, 430, 1120, 120, RED); star(im, 700, 1090, 60); words(im, "LOUD", 560, 1330, 130, 90); cactus(im, 420, 1560, 190); bolt(im, 640, 1690, 210); pen(im, [(240 + i * 10, 1770 + 16 * math.sin(i * .5)) for i in range(56)], 10); pen(im, [(240 + i * 10, 1810 + 16 * math.sin(i * .5)) for i in range(56)], 6)
    else:
        rose(im, 520, 330, 190); wing(im, 250, 330, 260, 140); star(im, 800, 420, 60); cactus(im, 250, 960, 190); words(im, "LOUD", 420, 830, 120, -10); rose(im, 340, 600, 90, RED); bolt(im, 690, 690, 220); wing(im, 700, 860, 420, 170, -1); l = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([560, 930, 690, 1020], fill=GREEN); im.alpha_composite(l.filter(ImageFilter.GaussianBlur(9))); flames(im, 470, 1290, 360, 240, 4); eye(im, 560, 1440, 95); star(im, 380, 1500, 55); words(im, "3AM", 520, 1640, 130); pen(im, [(260 + i * 10, 1760) for i in range(52)], 22); pen(im, [(260 + i * 10, 1800) for i in range(52)], 7)
    return D.bleed(im.filter(ImageFilter.GaussianBlur(1.1)))


def chest():
    """0.44 m square from 1.00 m up, straight on."""
    im = Image.new("RGBA", (2048, 2048), (0, 0, 0, 0)); C = 1024
    for s in (-1, 1): pen(im, [(C + s * (30 + 110 * math.sin(t * 3.0) * (1 - .3 * t)), 900 - 330 * t) for t in [i / 24 for i in range(25)]], 13)      # something with wings, between the ribs
    wing(im, C + 20, 700, 210, 150); wing(im, C - 20, 700, 210, 150, -1); bolt(im, C, 960, 260); flames(im, 470, 1010, 250, 420, 4); flames(im, 1590, 960, 210, 330, 3)
    rose(im, 640, 330, 92, RED); star(im, 1440, 300, 34); wing(im, 1290, 760, 330, 190); wing(im, 760, 760, 330, 190, -1); eye(im, C, 470, 80); rose(im, 1660, 640, 100); rose(im, 390, 560, 110); cactus(im, 1500, 1250, 230); star(im, 560, 1240, 70); pen(im, [(620 + i * 40, 1420 + 14 * math.sin(i)) for i in range(21)], 8); words(im, "RAGE", C, 1350, 130); words(im, "NO SLEEP", 1420, 420, 74, -8); d = ImageDraw.Draw(im); d.line([1350, 520, 1350, 590], fill=GREEN, width=12); d.line([1325, 545, 1375, 545], fill=GREEN, width=12)
    return D.bleed(im.filter(ImageFilter.GaussianBlur(1.3)))


def eyeball(spiral):
    im = Image.new("RGBA", (512, 512), (228, 222, 214, 255) if not spiral else (240, 240, 236, 255)); d = ImageDraw.Draw(im)
    if spiral:
        pen(im, arc(256, 256, 8, 0, 15.6, 220, 138), 19, (14, 15, 20, 255), .6); d.ellipse([240, 240, 272, 272], fill=(14, 15, 20, 255)); pen(im, arc(256, 256, 158, 0, 6.3, 60), 11, (14, 15, 20, 255), .6)
    else:
        for i in range(46): a = U(0, 6.28); pen(im, [(256 + math.cos(a + G(0, .03)) * r, 256 + math.sin(a + G(0, .03)) * r) for r in range(250, int(U(130, 190)), -14)], U(2, 5), (176, 40, 34, 150), 3)
        d.ellipse([256 - 104] * 2 + [256 + 104] * 2, fill=(30, 15, 9, 255)); d.ellipse([256 - 96] * 2 + [256 + 96] * 2, fill=(74, 40, 22, 255))
        for i in range(90): a = i * .0698; d.line([256 + math.cos(a) * 52, 256 + math.sin(a) * 52, 256 + math.cos(a) * U(78, 95), 256 + math.sin(a) * U(78, 95)], fill=(110, 64, 34, 150), width=3)
        d.ellipse([256 - 50] * 2 + [256 + 50] * 2, fill=(5, 4, 4, 255))
    return im


if __name__ == "__main__":
    s = lambda im, n: im.save(os.path.join(HERE, f"toy_{n}.png"), optimize=True)
    s(face(False), "face"); s(face(True), "face_mind"); s(arm(0), "arm_L"); s(arm(1), "arm_R"); s(chest(), "chest"); s(eyeball(False), "eye"); s(eyeball(True), "eye_mind")
    sleeve = lambda t, c: (lambda im: (words(im, t, 512, 1000, 250, 90, c), D.bleed(im))[1])(Image.new("RGBA", (1024, 2048), (0, 0, 0, 0)))
    s(sleeve("ALL RAGE", (232, 228, 216, 255)), "sleeve_L"); s(sleeve("LOUDER", (232, 228, 216, 255)), "sleeve_R")
    im = Image.new("RGBA", (2048, 128), (0, 0, 0, 0)); [words(im, "RAGE", 128 + i * 256, 58, 62, 0, (18, 18, 22, 255)) for i in range(8)]; s(im, "band")
    q = Image.open(os.path.join(HERE, "rodeo.png")); s(q.crop((1240, 40, 1840, 500)), "back")
