"""Draws the performers' texture sheets: four squares each, laid flat against the resting body from the front, the back or the side.

    python textures/draw.py [name]    writes <name>.png (for Blender) and apps/web/src/festival/assets/stars/<name>.webp (for Festi)

Top left the face, top right the back of the jacket, bottom left the chest, bottom right the sleeves. Clear means "leave what is
under it". The faces are drawn and nobody's portrait; the lettering and the ink are our own."""
import math
import os
import random
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); N = 1024; random.seed(4)
new = lambda: Image.new("RGBA", (N, N), (0, 0, 0, 0))


def soft(im, r): return im.filter(ImageFilter.GaussianBlur(r))


def bleed(im):
    """Give clear pixels the colour of their neighbours, so edges don't go dark when the picture is made smaller."""
    out = im.copy()
    for r in (2, 6, 20): under = soft(im, r); a = under.getchannel("A"); rgb = Image.merge("RGB", under.split()[:3]); im = Image.composite(im, Image.merge("RGBA", (*rgb.split(), a)), im.getchannel("A").point(lambda v: 255 if v > 8 else 0))
    im.putalpha(out.getchannel("A")); return im


def face(dark=(38, 18, 13), lip=((98, 48, 41), (138, 74, 63)), iris=(52, 27, 16), brow_=27, browc=(14, 9, 8), arch=0, beard="patch", lash=0, lid_=.0062, eyes=None, marks=None, shine=(190, 128, 96), beardc=(16, 10, 9)):
    """0.22 m square, centred on the face, from 1.555 m up."""
    P = lambda x, z: (N * (.5 + x / .22), N * (1 - (z - 1.555) / .22)); k = N / .22; im = new()
    def layer(draw, blur=0):
        nonlocal im
        l = new(); draw(ImageDraw.Draw(l)); im = Image.alpha_composite(im, soft(l, blur) if blur else l)
    el = lambda d, x, z, w, h, c: d.ellipse([*(P(x - w, z + h)), *(P(x + w, z - h))], fill=c)
    layer(lambda d: [el(d, s * .032, 1.690, .024, .017, (*dark, 150)) for s in (-1, 1)], 22)                # sockets
    layer(lambda d: [el(d, s * .058, 1.632, .012, .030, (*dark, 90)) for s in (-1, 1)], 26)                  # under the cheekbones
    layer(lambda d: (d.line([P(-.010, 1.70), P(-.013, 1.662)], fill=(*dark, 100), width=16), d.line([P(.010, 1.70), P(.013, 1.662)], fill=(*dark, 100), width=16)), 11)
    layer(lambda d: d.polygon([P(-.004, 1.70), P(.004, 1.70), P(.006, 1.664), P(-.006, 1.664)], fill=(*shine, 90)), 12)
    for s in (-1, 1):
        q = lambda x, z: P(s * x, z)
        lid = [q(.017 + .030 * t, 1.6885 + lid_ * math.sin(math.pi * t) ** .8 + .0015 * t) for t in [i / 20 for i in range(21)]]; low = [q(.017 + .030 * t, 1.6885 - .0058 * math.sin(math.pi * t) + .0015 * t) for t in [i / 20 for i in range(20, -1, -1)]]
        white = new(); d = ImageDraw.Draw(white); d.polygon(lid + low, fill=(214, 204, 194, 255)); mask = white.getchannel("A"); el(d, s * .032, 1.6905, .0077, .0077, (*iris, 255)); el(d, s * .032, 1.6905, .0037, .0037, (8, 5, 5, 255)); el(d, s * .032 - .0026, 1.6930, .0015, .0015, (255, 255, 255, 255))
        top = new(); ImageDraw.Draw(top).line(lid, fill=(20, 8, 6, 200), width=26); white = Image.alpha_composite(white, soft(top, 7)); white.putalpha(ImageChops.multiply(white.getchannel("A"), mask)); im = Image.alpha_composite(im, white)
        layer(lambda d: d.line(lid, fill=(14, 7, 6, 255), width=12, joint="curve"), 1.5); layer(lambda d: d.line([(x, y - 24) for x, y in lid[2:-1]], fill=(*dark, 150), width=6, joint="curve"), 3); layer(lambda d: d.line(low, fill=(*dark, 150), width=5), 2)
        brow = [q(.012 + .040 * t, 1.7055 + (.0065 + arch) * math.sin(t * 2.1) - .002 * t) for t in [i / 16 for i in range(17)]]
        layer(lambda d: [d.line([brow[i], brow[i + 1]], fill=(*browc, 235), width=int(brow_ * (1 - .5 * i / 16))) for i in range(16)], 3)
    for s in (-1, 1): layer(lambda d: el(d, s * .0075, 1.6485, .0040, .0022, (16, 6, 5, 220)), 4)
    up = [P(-.025, 1.6165), P(-.012, 1.6225), P(-.004, 1.6245), P(0, 1.6230), P(.004, 1.6245), P(.012, 1.6225), P(.025, 1.6165), P(0, 1.6155)]
    layer(lambda d: d.polygon(up, fill=(*lip[0], 235)), 3); layer(lambda d: d.polygon([P(-.024, 1.6165), P(0, 1.6155), P(.024, 1.6165), P(.013, 1.6065), P(0, 1.6045), P(-.013, 1.6065)], fill=(*lip[1], 235)), 3)
    layer(lambda d: d.line([P(-.026, 1.6168), P(-.010, 1.6158), P(0, 1.6166), P(.010, 1.6158), P(.026, 1.6168)], fill=(28, 9, 8, 255), width=7), 2); layer(lambda d: el(d, 0, 1.6095, .010, .0022, (205, 140, 124, 90)), 7)
    if lash:
        for s in (-1, 1): layer(lambda d: [d.line([P(s * (.017 + .030 * u), 1.6885 + lid_ * math.sin(math.pi * u) ** .8 + .0015 * u), P(s * (.017 + .030 * u + .0045 * (u - .35)), 1.6885 + lid_ * math.sin(math.pi * u) ** .8 + .0015 * u + .0052)], fill=(10, 6, 6, 235), width=5) for u in [k / 12 for k in range(2, 13)]], 1)
    if eyes == "spiral":                                                                                       # black round them, white, and wound like a target
        for s in (-1, 1): layer(lambda d: (d.rounded_rectangle([*P(s * .032 - .0165, 1.6985), *P(s * .032 + .0165, 1.668)], 60, fill=(7, 7, 8, 255)), el(d, s * .032, 1.6890, .0158, .0098, (236, 236, 232, 255))), 2)
        for s in (-1, 1):
            pts = [P(s * .032 + s * (.0075 * q / 60) * math.cos(q * .33), 1.6890 + (.0075 * q / 60) * math.sin(q * .33)) for q in range(61)]; layer(lambda d: (d.line(pts, fill=(20, 20, 24, 255), width=6, joint="curve"), el(d, s * .032, 1.6890, .0014, .0014, (10, 10, 12, 255))), 1)
    hair = new(); d = ImageDraw.Draw(hair); ink = (*beardc, 130)
    def tuft(n, at, lean=5):
        for _ in range(n): x, z = P(*at()); d.line([x, z, x + random.uniform(-lean, lean), z + 10], fill=ink, width=2)
    U, G = random.uniform, random.gauss
    if beard in ("patch", "goatee", "full", "stubble"): tuft(500 if beard == "stubble" else 900, lambda: (lambda q: (q * .026, 1.6295 - .010 * abs(q) ** 2.2 + G(0, .0013)))(U(-1, 1)))
    if beard == "patch": tuft(900, lambda: (G(0, .009), 1.584 + G(0, .0045)), 2)
    if beard in ("goatee", "full"): tuft(2600, lambda: (lambda q: (q * .029, 1.600 - .024 * math.sqrt(max(0, 1 - q * q)) * U(.55, 1.15) + G(0, .0016)))(U(-1, 1)))
    if beard in ("full", "stubble"): tuft(9000 if beard == "full" else 3600, lambda: (lambda q, v: (q * (.050 + .026 * v), 1.572 + .078 * v ** 1.1 + G(0, .003)) if abs(q) > .55 or v < .25 else (q * .05, 1.571 + G(0, .004)))(U(-1, 1), U(0, 1)))
    im = Image.alpha_composite(im, soft(hair, 1.2))
    if marks: layer(lambda d: marks(d, P), 1.2)
    return im


def lettered(im, text, x, y, size, fill, edge, font="impact.ttf", gap=.90, tilt=9, w=20):
    f = ImageFont.truetype(font, size); wide = sum(f.getlength(c) * gap for c in text); x -= wide / 2
    for c in text:
        a = f.getlength(c); l = Image.new("RGBA", (int(size * 1.7),) * 2, (0, 0, 0, 0)); ImageDraw.Draw(l).text((size * .85, size * .85), c, font=f, fill=fill, stroke_width=w, stroke_fill=edge, anchor="mm")
        l = l.rotate(random.uniform(-tilt, tilt), resample=Image.BICUBIC); im.alpha_composite(l, (max(0, int(x + a / 2 - size * .85)), max(0, int(y - size * .85 + random.uniform(-size * .05, size * .05))))); x += a * gap


def worn(im, much=.30):
    """Old paint on leather: rubbed thin, and cracked."""
    g = Image.effect_noise((N // 4, N // 4), 90).resize((N, N), Image.BICUBIC).point(lambda v: 255 if v > 256 * much * .55 else 70); d = ImageDraw.Draw(g)
    for _ in range(230):
        x, y = random.uniform(0, N), random.uniform(0, N); p = [(x, y)]
        for _ in range(random.randint(2, 6)): x += random.gauss(0, 22); y += random.gauss(0, 22); p.append((x, y))
        d.line(p, fill=30, width=random.choice((2, 2, 3)))
    im.putalpha(ImageChops.multiply(im.getchannel("A"), soft(g, 1))); return im


CREAM, SKY, CHALK, CLEAR = (232, 218, 176, 255), (56, 146, 196, 255), (206, 204, 200, 235), (0, 0, 0, 0); INK = (22, 20, 26, 175)


def words(lines, bolt=False, much=.30):
    """Painted lines: (text, x, y, size, fill, edge[, font[, outline]])."""
    im = new()
    for l in lines: x = [*l, *("impact.ttf", 14)[len(l) - 6:]]; lettered(im, *x[:6], x[6], .92, 8, x[7])
    if bolt:
        d = ImageDraw.Draw(im)
        for k in range(3): d.line([(x + random.gauss(0, 4), y + random.gauss(0, 4)) for x, y in ((560, 560), (480, 680), (545, 668), (465, 810))], fill=CHALK, width=12, joint="curve")
    return worn(im, much)


def sun():
    """Ink of our own: a sun, wings, a ladder of lines."""
    im = new(); d = ImageDraw.Draw(im); ink = INK; c = (512, 330)
    d.ellipse([c[0] - 62, c[1] - 62, c[0] + 62, c[1] + 62], outline=ink, width=9); d.ellipse([c[0] - 30, c[1] - 30, c[0] + 30, c[1] + 30], fill=ink)
    for i in range(18): a = math.tau * i / 18; r = 128 if i % 2 else 100; d.line([c[0] + 76 * math.cos(a), c[1] + 76 * math.sin(a), c[0] + r * math.cos(a), c[1] + r * math.sin(a)], fill=ink, width=8)
    for s in (-1, 1):
        for i in range(8): r = 370 - i * 26; d.arc([c[0] + s * 130 - (0 if s > 0 else r), c[1] - 150 + i * 22, c[0] + s * 130 + (r if s > 0 else 0), c[1] + 120 + i * 22], *((200, 300) if s > 0 else (240, 340)), fill=ink, width=8)
    for i in range(6): y = 640 + i * 46; w = 150 - i * 20; d.line([(512 - w, y), (512, y + 20), (512 + w, y)], fill=ink, width=8, joint="curve")
    return soft(im, 1.4)


def broken(c, fill, x=512, y=470, r=210):
    """A heart with a crack down it."""
    im = new(); d = ImageDraw.Draw(im); p = [(x + r * .062 * 16 * math.sin(a) ** 3, y - r * .062 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in [math.tau * k / 90 for k in range(90)]]
    d.polygon(p, fill=fill); d.line(p + p[:1], fill=c, width=16, joint="curve"); d.line([(x + r * a, y + r * b) for a, b in ((.02, -.42), (-.16, -.12), (.14, .10), (-.08, .36), (.03, 1.0))], fill=(8, 8, 10, 255), width=22, joint="curve"); return im


def flower(c, x=512, y=470, r=230):
    im = new()
    for k in range(9): l = new(); ImageDraw.Draw(l).ellipse([x - r * .20, y - r, x + r * .20, y - r * .25], fill=(*c, 235)); im = Image.alpha_composite(im, l.rotate(40 * k, center=(x, y), resample=Image.BICUBIC))
    ImageDraw.Draw(im).ellipse([x - r * .28, y - r * .28, x + r * .28, y + r * .28], fill=(222, 178, 70, 255)); return im


def drip(c):
    """A blot running down the front."""
    im = new(); d = ImageDraw.Draw(im); g = random.Random(3); d.ellipse([340, 250, 690, 520], fill=c)
    for k in range(9): x = 365 + k * 37; l = g.randint(430, 860); d.rounded_rectangle([x - 13, 380, x + 13, l], 13, fill=c); d.ellipse([x - 19, l - 22, x + 19, l + 18], fill=c)
    return im


def sleeves(a=None, b=None):
    """The right sleeve in the top half and the left in the bottom: shoulder at the left, cuff at the right."""
    im = new()
    for l, y in ((a, 256), (b, 768)):
        if l: lettered(im, l[0], 560, y, l[1], l[2], l[3], l[4], .95, 7, l[5])
    return worn(im, .36)


def dots(d, P):  # three small marks under one eye, a line through a brow
    for k in range(3): x, y = P(.040 + k * .006, 1.672 - k * .001); d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(18, 16, 20, 220))
    d.line([P(-.034, 1.718), P(-.038, 1.703)], fill=(150, 100, 80, 200), width=9)
def tears(d, P):
    """For the one who is missed: a small heart by one eye, a branch over a brow, two words."""
    x, y = P(-.047, 1.668); r = 15; d.polygon([(x + r * .062 * 16 * math.sin(a), y - r * .062 * 13 * math.cos(a)) if False else (x + r * math.sin(a) ** 3, y - r * (.81 * math.cos(a) - .31 * math.cos(2 * a) - .12 * math.cos(3 * a) - .06 * math.cos(4 * a))) for a in [math.tau * k / 40 for k in range(40)]], fill=(20, 18, 24, 225))
    b = [P(.020, 1.722), P(.030, 1.729), P(.044, 1.731), P(.056, 1.727)]; d.line(b, fill=(20, 18, 24, 205), width=7, joint="curve")
    for (x, y), s in zip(b[1:], (1, -1, 1)): d.line([(x, y), (x + 14, y - 30 * s)], fill=(20, 18, 24, 205), width=6)
    d.text(P(.042, 1.6625), "still here", font=ImageFont.truetype("segoescb.ttf", 40), fill=(20, 18, 24, 215), anchor="mm")
def bars(d, P):
    for s in (-1, 1): d.line([P(s * .030, 1.671), P(s * .044, 1.669)], fill=(24, 22, 28, 200), width=8)
    d.text(P(0, 1.726), "stay up", font=ImageFont.truetype("segoescb.ttf", 44), fill=(24, 22, 28, 190), anchor="mm")


PALE, OLIVE, BROWN = dict(dark=(120, 70, 58), shine=(255, 226, 210)), dict(dark=(92, 50, 36), shine=(246, 196, 162)), dict(dark=(58, 28, 20), shine=(220, 158, 124)); ROSE = ((168, 92, 88), (196, 116, 110)); TAN = ((140, 78, 66), (172, 104, 90))
S = "segoescb.ttf"
SHEETS = {
    "rodeo": lambda: (face(), words([("NO", 512, 170, 170, SKY, CREAM), ("SLEEP", 512, 370, 200, SKY, CREAM), ("ALL", 300, 640, 100, CLEAR, CHALK, S, 5), ("RAGE", 730, 650, 100, CLEAR, CHALK, S, 5)], True), sun(), sleeves(("LOUD", 190, CHALK, CLEAR, S, 0), ("LOUDER", 170, SKY, CREAM, "impact.ttf", 10))),
    "mind": lambda: (face(beard=None, lid_=.009, eyes="spiral", brow_=20), new(), sun(), new()),
    "seventeen": lambda: (face(**OLIVE, lip=TAN, beard="patch", brow_=22, lid_=.0050, marks=tears), words([("STILL", 512, 210, 190, CHALK, CLEAR, S, 0), ("HERE", 512, 420, 190, CHALK, CLEAR, S, 0)], True, .36), worn(broken((200, 200, 206, 255), (110, 14, 22, 255)), .3), sleeves(("alone", 170, CHALK, CLEAR, S, 0), ("together", 150, CHALK, CLEAR, S, 0))),
    "ovation": lambda: (face(**OLIVE, lip=TAN, beard="full", brow_=30), words([("NORTH", 512, 260, 190, (196, 150, 62, 255), CLEAR, "impact.ttf", 0), ("SIDE", 512, 470, 190, (196, 150, 62, 255), CLEAR, "impact.ttf", 0)], much=.12), new(), new()),
    "bloom": lambda: (face(**BROWN, lip=((140, 62, 62), (176, 88, 84)), beard=None, brow_=17, arch=.0025, lash=1, lid_=.0072), words([("WAVES", 512, 330, 190, (190, 226, 206, 255), CLEAR, "impact.ttf", 0)], much=.2), flower((232, 150, 176)), new()),
    "acid": lambda: (face(**PALE, lip=ROSE, iris=(70, 110, 140), beard=None, brow_=17, browc=(60, 42, 34), lash=1, lid_=.0052), words([("DON'T", 512, 230, 180, (150, 236, 40, 255), CLEAR, S, 0), ("BLINK", 512, 440, 180, (150, 236, 40, 255), CLEAR, S, 0)], much=.15), drip((132, 224, 32, 255)), new()),
    "nile": lambda: (face(**OLIVE, lip=TAN, iris=(66, 40, 22), beard=None, brow_=30), new(), new(), new()),
    "cairo": lambda: (face(**OLIVE, lip=TAN, iris=(60, 36, 20), beard="stubble", brow_=30), new(), new(), new()),
    "compton": lambda: (face(beard="goatee", brow_=26, lid_=.0056), words([("GOOD", 512, 230, 200, CREAM, CLEAR, "impact.ttf", 0), ("BLOCK", 512, 450, 200, CREAM, CLEAR, "impact.ttf", 0)], much=.15), new(), new()),
    "eightmile": lambda: (face(**PALE, lip=ROSE, iris=(70, 118, 160), beard="stubble", brow_=20, browc=(70, 46, 32), beardc=(74, 48, 34), lid_=.0058), words([("ONE", 512, 230, 200, CHALK, CLEAR, "impact.ttf", 0), ("SHOT", 512, 450, 200, CHALK, CLEAR, "impact.ttf", 0)], much=.3), new(), new()),
    "dusk": lambda: (face(beard="patch", brow_=26), new(), new(), new()),
    "metro": lambda: (face(beard="goatee", brow_=26), words([("BOOM", 512, 330, 230, (206, 40, 30, 255), CREAM, "impact.ttf", 10)], much=.2), new(), new()),
    "cactus": lambda: (face(beard="patch", brow_=24, marks=None), new(), new(), new()),
    "posty": lambda: (face(**PALE, lip=ROSE, iris=(84, 116, 140), beard="full", brow_=22, browc=(74, 48, 32), beardc=(84, 54, 34), marks=bars), words([("SORRY", 512, 230, 170, CREAM, CLEAR, S, 0), ("NOT SORRY", 512, 420, 130, CREAM, CLEAR, S, 0)], much=.3), words([("LUCKY", 512, 420, 200, (206, 60, 34, 255), CREAM, "impact.ttf", 10)], much=.3), new()),
}

if __name__ == "__main__":
    out = os.path.join(HERE, "..", "..", "..", "apps", "web", "src", "festival", "assets", "stars"); os.makedirs(out, exist_ok=True)
    for name in sys.argv[1:] or SHEETS:
        random.seed(4); sheet = Image.new("RGBA", (N * 2, N * 2), CLEAR); [sheet.paste(bleed(im), at) for im, at in zip(SHEETS[name](), ((0, 0), (N, 0), (0, N), (N, N)))]
        sheet.save(os.path.join(HERE, name + ".png"), optimize=True)
        if name in ("rodeo", "mind"): continue   # those two are painted by toys.py and baked by ../toybox.py
        sheet.resize((N, N), Image.LANCZOS).save(os.path.join(out, name + ".webp"), quality=84, method=6, exact=True); print(name, os.path.getsize(os.path.join(out, name + ".webp")))
