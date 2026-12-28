"""Usar el teléfono como enchiridion en 2027 · telefono-enchiridion-2027-es (es-419) · 1080x1920 · 30 fps.
Concept approved by Yael Méndez (2026-12-28): the Small Catechism (1529, the Enchiridion) as root + a real pasaje done on the phone.
Styles: Picasso line on cream (phone), Biblia del Oso woodcut frame (1529 beat), OSW gold (generations beat). Real footage: Playwright 390 px @2x of
the taller CommandPrompt/ae-package in Español (cap/cap_enc.py). Derived from tools/film_aprender.py.
---- (original header of film_aprender.py follows)
Yael's pedagogy (2026-12-28): one difficult passage = one difficult operation (inspect a .æ, fix one invalid manifest, rerun the test,
teach someone else), rest, next passage. Terminal output is real: osw_pkg.py inspect on pasaje.æ (LutheranInstitute/osw-package rev 5270b6b).
Derived from tools/film_iaamano.py (itself from film_luxar.py). Words: Yael Méndez, 2026-12-28 (voseo kept). Usage: film_iaamano.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/telefono-enchiridion-2027-es")
LAB = pathlib.Path("/workspace/work/luxar-lab")
AE = pathlib.Path("/workspace/work/ae-dude")
W, H, FPS = 1080, 1920, 30
CREAM, INK = (242, 237, 225), (17, 17, 17)
LINE = (243, 238, 227)          # #F3EEE3 cream line (on dark)
BLUE, YEL, GRN = (40, 100, 210), (240, 190, 40), (50, 160, 80)
GRID = (222, 222, 226)
COND = str(AE / "fonts/NimbusSansNarrow-Bold.otf")
MONO = "/workspace/work/fonts/JBM.ttf"
SANSB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
@functools.lru_cache(None)
def F(p, s): return ImageFont.truetype(p, s)

S = json.load(open(D / "script.json"))
def vodur(n):
    return max(wave.open(str(f)).getnframes() / wave.open(str(f)).getframerate() for f in (D / "vo").glob(f"{n:02d}-[!r]*.wav"))

# ---------- timeline ----------
SCENE_LINES = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12], [13]]
LEAD, GAP, TAIL = 0.05, 0.2, 0.1
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 3.4; XF = 0.35; L13_IN_NEON = 0.55; OSO_XF = 0.6; OSO_HOLD = 2.4
SCENE_TAIL = {1: 0.15, 4: 0.2, 6: 0.45, 11: 0.25, 12: 0.45}
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (0.6 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + (SCENE_TAIL.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
    fin0 = t
    total = fin0 + PIC_DUR - XF + NEON_DUR - OSO_XF + OSO_HOLD
    return scenes, starts, round(fin0, 3), round(total, 3)
SCENES, STARTS, FIN0, TOTAL = timeline()

# ---------- helpers ----------
def ease(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def fit(text, font, size, maxw, minsize=18):
    d = ImageDraw.Draw(Image.new("L", (1, 1)))
    while size > minsize and d.textlength(text, font=F(font, size)) > maxw: size -= 2
    return F(font, size)
def wrap(text, font, maxw):
    d = ImageDraw.Draw(Image.new("L", (1, 1))); out, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: out.append(cur); cur = w
    out.append(cur); return out

def resample(pts, step=3.0, seed=0, wob=1.6):
    """uniform spacing + static low-frequency wobble (hand-drawn, no frame jitter)"""
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); n = max(1, int(L / step))
        for k in range(1, n + 1): out.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    rng = random.Random(seed); ph = [rng.uniform(0, 6.28) for _ in range(4)]
    res = []
    for i, (x, y) in enumerate(out):
        u = i / 60.0
        res.append((x + wob * math.sin(u + ph[0]) + 0.6 * wob * math.sin(2.7 * u + ph[1]),
                    y + wob * math.sin(1.3 * u + ph[2]) + 0.6 * wob * math.sin(3.1 * u + ph[3])))
    return res
def arc(cx, cy, r, a0, a1, n=60, ry=None):
    ry = ry or r
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy - ry * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
def pen(d, path, frac, width=6, color=INK, tip=True):
    n = int(len(path) * min(1, max(0, frac)))
    if n > 1:
        d.line(path[:n], fill=color, width=width, joint="curve")
        if tip and frac < 1:
            x, y = path[n - 1]; d.ellipse((x - 9, y - 9, x + 9, y + 9), outline=BLUE, width=3)

def aestack(d, x, y, s=22):
    for k, c in enumerate((YEL, BLUE, GRN)): d.rectangle((x, y + k * (s + 4), x + s, y + k * (s + 4) + s), fill=c)
    d.text((x + s + 12, y + s * 1.5 + 4), "æ", font=F(SANSB, int(s * 1.6)), fill=INK, anchor="lm")

@functools.lru_cache(None)
def paper():
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    for x in range(0, W, 60): d.line((x, 0, x, H), fill=GRID, width=1)
    for y in range(0, H, 60): d.line((0, y, W, y), fill=GRID, width=1)
    for (x, y) in ((60, 140), (W - 60, 140), (60, H - 120), (W - 60, H - 120)):   # blueprint crosshairs
        d.line((x - 14, y, x + 14, y), fill=BLUE, width=2); d.line((x, y - 14, x, y + 14), fill=BLUE, width=2)
    return im


def header(d, kicker, title, a=1.0, size=300, y=150):
    d.text((60, y), kicker, font=fit(kicker, MONO, 30, W - 120), fill=BLUE)
    f = fit(title, COND, size, W - 120)
    ty = y + 66; top = d.textbbox((54, ty), title, font=f)[1]
    if top < y + 52: ty += (y + 52) - top          # accents (Á, Í) must not touch the kicker
    d.text((54, ty), title, font=f, fill=INK)
    bb = d.textbbox((54, ty), title, font=f)
    d.line((60, bb[3] + 22, W - 60, bb[3] + 22), fill=INK, width=4)
    return bb[3] + 22

def label(d, x, y, text, bg, size=56, fg=INK, anchor="mm", font=COND, pad=18):
    f = F(font, size); bb = d.textbbox((x, y), text, font=f, anchor=anchor)
    d.rectangle((bb[0] - pad, bb[1] - pad * 0.7, bb[2] + pad, bb[3] + pad * 0.7), fill=bg, outline=INK, width=3)
    d.text((x, y), text, font=f, fill=fg, anchor=anchor)

def quote_card(img, text, who, a, y0=760, size=92):
    if a <= 0: return
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    dd = ImageDraw.Draw(Image.new('L', (1, 1)))
    while size > 40 and max(dd.textlength(w, font=F(COND, size)) for w in text.split()) > W - 300: size -= 4
    f = F(COND, size); lines = wrap(text, f, W - 300)
    lh = int(size * 1.08); hh = 120 + lh * len(lines) + 90
    d.rectangle((80, y0, W - 80, y0 + hh), fill=CREAM + (255,), outline=INK + (255,), width=6)
    d.rectangle((80, y0, 104, y0 + hh), fill=YEL + (255,))
    for i, l in enumerate(lines): d.text((140, y0 + 70 + lh * i), l, font=f, fill=INK + (255,))
    d.text((140, y0 + 80 + lh * len(lines) + 20), who, font=F(MONO, 32), fill=BLUE + (255,))
    al = ov.getchannel("A").point(lambda v: int(v * a)); ov.putalpha(al); img.alpha_composite(ov)

def on(t, n, off=0.0): return t - (STARTS[n] + off)          # time since line n began (+offset)
NSC = len(SCENE_LINES)
GREY = (95, 95, 110)
RED = (196, 52, 40)
GREEN = (36, 140, 70)
PAPER2 = (252, 249, 240)
def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#Enchiridion", font=F(MONO, 26), fill=INK, anchor="ls")
    d.text((W - 60, H - 70), f"{k + 1:02d}/{NSC + 1:02d}", font=F(MONO, 26), fill=BLUE, anchor="rs")
    if source:
        f = fit(source, MONO, 22, W - 200, 14)
        if f.size >= 19: d.text((100, H - 112), source, font=f, fill=GREY, anchor="ls")
        else:
            for i, l in enumerate(wrap(source, F(MONO, 20), W - 200)[:3][::-1]):
                d.text((100, H - 112 - 28 * i), l, font=F(MONO, 20), fill=GREY, anchor="ls")
def pnt(t, k): return t - SCENES[k][0]
def base(k, src):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im); chrome(d, k, src); return im, d
def fade_in(v, dur=0.35): return ease(v / dur)
def verdict(d, x, y, ok, size=64, text=None):
    text = text or ("PASA" if ok else "FALLA")
    label(d, x, y, text, (214, 240, 220) if ok else (250, 214, 208), size, fg=GREEN if ok else RED)
def table(d, x0, y0, cols, rows, widths, rh=62, n=None, hl=None, size=30, head_bg=YEL):
    """spreadsheet-like table drawn in ink; n = number of body rows revealed; hl = {row: color}"""
    n = len(rows) if n is None else n
    xs = [x0]
    for w in widths: xs.append(xs[-1] + w)
    f = F(MONO, size); fb = F(MONO, size)
    d.rectangle((xs[0], y0, xs[-1], y0 + rh), fill=head_bg, outline=INK, width=3)
    for j, c in enumerate(cols): d.text((xs[j] + 14, y0 + rh / 2), c, font=fit(c, MONO, size, widths[j] - 20), fill=INK, anchor="lm")
    for i, r in enumerate(rows[:n]):
        y = y0 + rh * (i + 1)
        bg = (hl or {}).get(i, PAPER2)
        d.rectangle((xs[0], y, xs[-1], y + rh), fill=bg, outline=INK, width=2)
        for j, c in enumerate(r):
            col = INK
            if c in ("FAIL", "FALLA"): col = RED
            if c in ("PASS", "PASA"): col = GREEN
            d.text((xs[j] + 14, y + rh / 2), str(c), font=fit(str(c), MONO, size, widths[j] - 20), fill=col, anchor="lm")
    for x in xs[1:-1]: d.line((x, y0, x, y0 + rh * (n + 1)), fill=INK, width=2)
    return y0 + rh * (n + 1)


# ---------- Usar el teléfono como enchiridion en 2027 · scenes ----------
SERIF_R = "/workspace/work/oso/fonts/f2.ttf"; SERIF_B = "/workspace/work/oso/fonts/f3.ttf"; SERIF_I = "/workspace/work/oso/fonts/f1.ttf"
GBG = (14, 14, 12); GOLD = (232, 181, 58); GCREAM = (236, 226, 204)
SAGE = (214, 240, 220); ROSE = (250, 214, 208); DARK = (22, 22, 24)
OSO_INK = (28, 24, 20); OSO_RED = (150, 30, 24); OSO_GREY = (90, 80, 70)
ST = json.load(open(D / "cap/states.json"))
SPACE = "taller æ.store · commandprompt-ae-package.static.hf.space · captura 390 px, 2026-12-28"
IDEA = "idea de Yael Méndez · guion de Hark · 2026-12-28"

def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)

# ---- real Space captures (cap/s_<name>.png, 780 px wide = 390 css @2x) ----
@functools.lru_cache(None)
def cap_img(name, w):
    im = Image.open(D / f"cap/s_{name}.png").convert("RGB")
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def phone(im, name, ysrc, x, y, w, h):
    """window of capture `name` from capture-px ysrc, pasted into a line-drawn phone. returns (s, ysrc, x, y)"""
    s = w / 780; src = cap_img(name, w); y0 = int(ysrc * s)
    win = src.crop((0, y0, w, y0 + h))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), 34, fill=255)
    im.paste(win, (x, y), m)
    d = ImageDraw.Draw(im); d.rounded_rectangle((x - 18, y - 40, x + w + 18, y + h + 40), 56, outline=INK, width=6)
    d.rounded_rectangle((x + w // 2 - 60, y - 28, x + w // 2 + 60, y - 16), 6, fill=INK)
    return (s, ysrc, x, y)
def css2ph(geo, cx, cy):
    s, ysrc, x, y = geo; return x + cx * 2 * s, y + (cy * 2 - ysrc) * s
def ring_box(d, geo, box, frac, seed, color=YEL, pad=14, width=7):
    l, tp, w, h = box; x0, y0 = css2ph(geo, l, tp); x1, y1 = css2ph(geo, l + w, tp + h)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; rx, ry = (x1 - x0) / 2 + pad, (y1 - y0) / 2 + pad
    pen(d, resample(arc(cx, cy, rx, 200, 200 - 350, 90, ry), step=3, seed=seed, wob=2.0), frac, width, color)
B = {k: v["boxes"] for k, v in ST.items() if isinstance(v, dict) and "boxes" in v}

# ---- Biblia del Oso woodcut frame (oso-marco.png, top-anchored, as the final card) ----
@functools.lru_cache(None)
def oso_frame():
    fr = Image.open("/workspace/work/il-cutout/oso-marco.png").convert("RGB")
    fr = fr.resize((1080, round(fr.height * 1080 / fr.width)), Image.LANCZOS)
    return fr.crop((0, 0, 1080, 1920))
OCX, OCY = 540, 765
def oso_base(k, src):
    im = oso_frame().copy().convert("RGBA"); d = ImageDraw.Draw(im)
    d.text((W - 60, 40), f"{k + 1:02d}/{NSC + 1:02d}", font=F(MONO, 24), fill=OSO_GREY, anchor="ra")
    if src: d.text((540, 1898), src, font=fit(src, MONO, 18, W - 160, 12), fill=OSO_GREY, anchor="mm")
    return im, d
def oso_text(d, y, text, size, color=OSO_INK, font=None, a=1.0):
    font = font or SERIF_R
    f = fit(text, font, size, 900)
    c = tuple(int(CREAM[i] + (color[i] - CREAM[i]) * a) for i in range(3))
    d.text((540, y), text, font=f, fill=c, anchor="mm")

# 0 · title: ¿Qué es un enchiridion?
def scene0(t):
    im, d = base(0, IDEA); p = pnt(t, 0)
    d.text((60, 150), ">_ æ://motion_pictures/telefono-enchiridion-2027-es", font=fit(">_ æ://motion_pictures/telefono-enchiridion-2027-es", MONO, 30, W - 120), fill=BLUE)
    a = ease(p / 0.4)
    if a > 0:
        big(d, 54, 260, "¿QUÉ ES UN", 230)
        big(d, 54, 510, "ENCHIRIDION?", 230, BLUE)
        d.line((60, 790, 60 + (W - 120) * a, 790), fill=INK, width=4)
    if p > 0.8:
        d.text((60, 830), "Usar el teléfono como enchiridion en 2027", font=fit("Usar el teléfono como enchiridion en 2027", COND, 64, W - 120), fill=INK)
    # one continuous line: an open hand, palm up
    hand = [(170, 1560), (300, 1500), (430, 1490), (560, 1470), (700, 1400), (760, 1300), (800, 1220), (830, 1240), (810, 1330), (870, 1300),
            (920, 1250), (950, 1270), (900, 1360), (820, 1470), (700, 1560), (520, 1620), (330, 1650), (170, 1660)]
    pen(d, resample(hand, step=3, seed=11, wob=2.4), ease((p - 0.1) / 0.9), 6)
    if p > 0.9:
        bk = [(420, 1480), (420, 1330), (540, 1360), (660, 1330), (660, 1460), (540, 1490), (420, 1480), (540, 1490), (540, 1360)]
        pen(d, resample(bk, step=3, seed=12, wob=1.6), ease((p - 0.9) / 0.6), 6, BLUE)
    return im

# 1 · Greek: lo que se tiene a mano · un manual
def scene1(t):
    im, d = base(1, "en.wiktionary.org/wiki/enchiridion · gr. ἐγχειρίδιον ‘manual’, de ἐν ‘en’ + χείρ ‘mano’"); v = on(t, 2)
    d.text((60, 160), "EN GRIEGO", font=F(MONO, 34), fill=BLUE)
    d.text((540, 340), "ἐγχειρίδιον", font=F(SERIF_B, 170), fill=INK, anchor="mm")
    d.line((60, 470, W - 60, 470), fill=INK, width=4)
    if v > 0.2:
        for j, (g, es) in enumerate((("ἐν", "en"), ("χείρ", "mano"))):
            x = 300 + 480 * j
            d.text((x, 570), g, font=F(SERIF_R, 110), fill=INK, anchor="mm")
            d.text((x, 680), es, font=F(MONO, 48), fill=BLUE, anchor="mm")
        d.text((540, 570), "+", font=F(SANSB, 70), fill=GREY, anchor="mm")
    if v > 0.6:
        big(d, 54, 800, "LO QUE SE TIENE", 150)
        big(d, 54, 960, "A MANO", 190, BLUE)
    # a hand holding a small book, one line
    if v > 1.4:
        bk = [(380, 1560), (380, 1330), (540, 1370), (700, 1330), (700, 1560), (540, 1600), (380, 1560), (540, 1600), (540, 1370)]
        pen(d, resample(bk, step=3, seed=14, wob=1.8), ease((v - 1.4) / 0.8), 6)
        hd = [(240, 1700), (380, 1610), (540, 1650), (700, 1610), (840, 1700)]
        pen(d, resample(hd, step=3, seed=15, wob=2.0), ease((v - 1.8) / 0.6), 6, tip=False)
    if v > 2.2: label(d, 860, 1400, "UN MANUAL", YEL, 60)
    return im

# 2 · 1529 · title page set in type (woodcut frame)
def scene2(t):
    im, d = oso_base(2, "de.wikipedia.org/wiki/Der_Kleine_Katechismus · Concordia Triglotta (1921) · composición tipográfica, no facsímil"); v = on(t, 3); p = pnt(t, 2)
    a = lambda s: ease((p - s) / 0.5)
    oso_text(d, 560, "ENCHIRIDION.", 82, OSO_RED, SERIF_B, a(0.1))
    oso_text(d, 660, "Der kleine", 64, OSO_INK, SERIF_R, a(0.5))
    oso_text(d, 735, "Catechismus", 64, OSO_INK, SERIF_R, a(0.7))
    if p > 0.9: d.line((380, 800, 380 + 320 * a(0.9), 800), fill=OSO_INK, width=2)
    oso_text(d, 860, "D. Martin Luther", 46, OSO_INK, SERIF_I, a(1.1))
    oso_text(d, 960, "1529", 96, OSO_RED, SERIF_B, ease((v - 0.2) / 0.5))
    oso_text(d, 1700, "1529 · el Catecismo Menor", 64, OSO_INK, SERIF_B, ease((v - 1.4) / 0.5))
    oso_text(d, 1785, "conocido como Enchiridion", 54, OSO_RED, SERIF_I, ease((v - 2.6) / 0.5))
    return im

# 3 · a small handbook to teach at home, simply
def scene3(t):
    im, d = oso_base(3, "bookofconcord.org/small-catechism · trad. Bente y Dau (1921) · versión en español de Hark"); v = on(t, 4); p = pnt(t, 3)
    house = [(370, 960), (370, 720), (540, 580), (710, 720), (710, 960), (590, 960), (590, 840), (490, 840), (490, 960), (370, 960)]
    pen(d, resample(house, step=3, seed=31, wob=1.6), ease(p / 1.2), 5, OSO_INK)
    if p > 1.0:   # small open book on the sill
        bk = [(470, 760), (540, 775), (610, 760), (610, 700), (540, 715), (470, 700), (470, 760)]
        pen(d, resample(bk, step=3, seed=32, wob=1.0), ease((p - 1.0) / 0.5), 4, OSO_RED, tip=False)
    oso_text(d, 1700, "UN MANUAL PEQUEÑO", 70, OSO_INK, SERIF_B, ease((v - 0.1) / 0.4))
    oso_text(d, 1768, "«como el jefe de familia debe enseñarlo", 42, OSO_INK, SERIF_I, ease((v - 1.2) / 0.5))
    oso_text(d, 1816, "de manera sencilla a su casa»", 42, OSO_INK, SERIF_I, ease((v - 1.4) / 0.5))
    oso_text(d, 1858, "Catecismo Menor, 1529", 32, OSO_RED, SERIF_R, ease((v - 1.8) / 0.5))
    return im

# 4 · not everything at once: one part, then the next
PARTS = ["I. Los Diez Mandamientos", "II. El Credo", "III. El Padrenuestro", "IV. El Bautismo", "V. La Confesión", "VI. La Santa Cena"]
def scene4(t):
    im, d = oso_base(4, "Prefacio del Catecismo Menor · bookofconcord.org/small-catechism · versión en español de Hark"); v = on(t, 5)
    cur = int(min(len(PARTS) - 1, max(0, (v - 1.6) / 0.45))) if v > 1.6 else -1
    for j, ptxt in enumerate(PARTS):
        y = 520 + 92 * j
        hot = j == cur
        f = F(SERIF_B if hot else SERIF_R, 52 if hot else 44)
        d.text((540, y), ptxt, font=f, fill=OSO_RED if hot else (150, 140, 128), anchor="mm")
    if v > 0.1: oso_text(d, 1700, "NO TODO A LA VEZ", 76, OSO_INK, SERIF_B, ease((v - 0.1) / 0.4))
    oso_text(d, 1772, "«no todas las partes a la vez,", 44, OSO_INK, SERIF_I, ease((v - 1.6) / 0.5))
    oso_text(d, 1824, "sino una después de la otra»", 44, OSO_INK, SERIF_I, ease((v - 1.8) / 0.5))
    return im

# 5 · 2027: what we keep at hand is the phone
def scene5(t):
    im, d = base(5, IDEA); v = on(t, 6); p = pnt(t, 5)
    d.text((60, 160), "LO QUE TENEMOS A MANO", font=F(MONO, 34), fill=BLUE)
    big(d, 54, 210, "2027", 330, BLUE)
    if v > 1.4: big(d, 54, 600, "EL TELÉFONO", 200)
    # one line: phone held in a hand
    ph = [(380, 1700), (380, 950), (395, 915), (430, 900), (650, 900), (685, 915), (700, 950), (700, 1700), (685, 1735), (650, 1750), (430, 1750), (395, 1735), (380, 1700)]
    pen(d, resample(ph, step=3, seed=51, wob=1.6), ease(p / 1.4), 6)
    th = [(300, 1820), (330, 1600), (380, 1480), (430, 1440), (470, 1470), (430, 1560), (420, 1650)]
    pen(d, resample(th, step=3, seed=52, wob=2.0), ease((p - 1.1) / 0.6), 6, tip=False)
    pen(d, resample([(700, 1350), (760, 1380), (790, 1480), (770, 1650), (740, 1820)], step=3, seed=53, wob=2.0), ease((p - 1.3) / 0.6), 6, tip=False)
    if p > 1.8:
        for j in range(3): d.line((430, 1020 + 60 * j, 650 - 60 * (j == 2), 1020 + 60 * j), fill=BLUE, width=8)
    return im

# 6 · a handbook, not a feed: few lines, one difficulty, rest
def scene6(t):
    im, d = base(6, IDEA); v = on(t, 7); p = pnt(t, 6)
    header(d, "USALO COMO", "MANUAL, NO FEED", size=170)
    # left: an endless feed, scrolling fast, then crossed out
    x0, x1, yt, yb = 70, 470, 500, 1500
    d.rounded_rectangle((x0, yt, x1, yb), 40, outline=GREY, width=4)
    sc = (p * 900) % 220
    for j in range(7):
        y = yt + 30 + j * 220 - sc
        if yt + 10 < y < yb - 170: d.rounded_rectangle((x0 + 30, y, x1 - 30, y + 170), 16, fill=(225, 222, 214), outline=GREY, width=2)
    d.text(((x0 + x1) / 2, yb + 50), "feed", font=F(MONO, 40), fill=GREY, anchor="mm")
    pen(d, resample([(x0 - 10, yb + 10), (x1 + 10, yt - 10)], step=3, seed=61, wob=1.4), ease((v - 1.0) / 0.4), 9, RED, tip=False)
    # right: the handbook
    X0, X1 = 610, 1010
    d.rounded_rectangle((X0, yt, X1, yb), 40, outline=INK, width=6)
    d.text(((X0 + X1) / 2, yb + 50), "manual", font=F(MONO, 40), fill=INK, anchor="mm")
    if v > 1.9:
        for j in range(3): d.line((X0 + 50, yt + 100 + 60 * j, X1 - 50 - 80 * (j == 2), yt + 100 + 60 * j), fill=INK, width=8)
        d.text((X0 + 50, yt + 300), "pocas líneas", font=F(MONO, 34), fill=BLUE)
    if v > 2.9:
        label(d, (X0 + X1) / 2, yt + 480, "1 DIFICULTAD", YEL, 52)
    if v > 3.9:
        k = ease((v - 3.9) / 0.6)
        cx, cy = (X0 + X1) / 2, yt + 760
        d.ellipse((cx - 80, cy - 80, cx + 80, cy + 80), outline=INK, width=5)
        d.rectangle((cx - 34, cy - 45, cx - 12, cy + 45), fill=INK); d.rectangle((cx + 12, cy - 45, cx + 34, cy + 45), fill=INK)
        d.text((cx, cy + 130), "descanso", font=F(COND, 64), fill=tuple(int(CREAM[i] + (BLUE[i] - CREAM[i]) * k) for i in range(3)), anchor="mm")
    return im

# 7 · today's pasaje: open the taller on the phone (real capture)
def scene7(t):
    im, d = base(7, SPACE); v = on(t, 8); p = pnt(t, 7)
    d.text((60, 140), "EL PASAJE DE HOY", font=F(MONO, 34), fill=BLUE)
    big(d, 54, 250, "ABRÍ EL TALLER", 150)
    pw, ph = 640, 1060; x, y = (W - pw) // 2, 440
    geo = phone(im, "top", 0, x, y, pw, ph); d = ImageDraw.Draw(im)
    ring_box(d, geo, B["top"]["lang"], ease((v - 1.6) / 0.6), 71, pad=16)
    if v > 1.8: label(d, 850, 640, "Español", YEL, 46)
    d.text((540, 1600), "commandprompt-ae-package.static.hf.space", font=fit("commandprompt-ae-package.static.hf.space", MONO, 34, W - 140), fill=INK, anchor="mm")
    if v > 2.4:
        for j, (lab, c) in enumerate((("SIN CUENTA", SAGE), ("$0", YEL), ("15 MIN", (200, 220, 250)))):
            if v > 2.4 + 0.2 * j: label(d, 230 + 310 * j, 1700, lab, c, 46)
    return im

# 8 · try the example, then the copy with "30": HOLD (real capture)
def scene8(t):
    im, d = base(8, SPACE + " · pasaje-30.æ"); v = on(t, 9)
    bad = v > 1.7
    d.text((60, 160), "2 · LA COPIA CON «30»" if bad else "1 · PROBÁ EL EJEMPLO", font=F(MONO, 34), fill=RED if bad else BLUE)
    big(d, 54, 205, "HOLD" if bad else "PROBAR EJEMPLO .æ", 150, RED if bad else INK)
    pw, ph = 720, 1040; x, y = (W - pw) // 2, 470
    ys = 1240
    geo = phone(im, "bad" if bad else "demo", ys, x, y, pw, ph); d = ImageDraw.Draw(im)
    if not bad: ring_box(d, geo, B["demo"]["demo"], ease((v - 0.2) / 0.5), 81)
    else:
        ring_box(d, geo, B["bad"]["status"], ease((v - 2.3) / 0.6), 82, color=RED, pad=12)
        if v > 3.0: label(d, 540, 1660, "«30» ENTRE COMILLAS", ROSE, 54, fg=RED)
    return im

# 9 · the difficulty: 30 must be a number; without quotes it passes (root.json + real capture)
def scene9(t):
    im, d = base(9, SPACE + " · pasaje-ok.æ · root.json"); v = on(t, 10)
    d.text((60, 160), "LA DIFICULTAD", font=F(MONO, 34), fill=BLUE)
    d.rectangle((60, 220, W - 60, 330), fill=ROSE, outline=INK, width=3)
    d.text((90, 275), '-  "bytes": "30",', font=F(MONO, 52), fill=RED, anchor="lm")
    if v > 1.0:
        d.rectangle((60, 340, W - 60, 450), fill=SAGE, outline=INK, width=3)
        d.text((90, 395), '+  "bytes": 30,', font=F(MONO, 52), fill=GREEN, anchor="lm")
        d.text((W - 90, 395), "un número", font=F(MONO, 30), fill=GREEN, anchor="rm")
    if v > 2.3:
        pw, ph = 720, 980; x, y = (W - pw) // 2, 560
        geo = phone(im, "ok", 1640, x, y, pw, ph); d = ImageDraw.Draw(im)
        ring_box(d, geo, B["ok"]["preview"], ease((v - 2.8) / 0.5), 91, color=GREEN, pad=10)
        if v > 3.3: label(d, 540, 1650, "PASA · los digests coinciden", SAGE, 48, fg=GREEN)
    return im

# 10 · Descargar ejemplo: your copy; open it: the fingerprint matches (real capture)
def scene10(t):
    im, d = base(10, SPACE + " · sample.æ descargado y vuelto a abrir"); v = on(t, 11)
    mine = v > 2.4
    d.text((60, 160), "TU COPIA" if mine else "TOCÁ", font=F(MONO, 34), fill=BLUE)
    big(d, 54, 205, "LA HUELLA COINCIDE" if mine else "DESCARGAR EJEMPLO", 140, GREEN if mine else INK)
    pw, ph = 720, 900; x, y = (W - pw) // 2, 440
    geo = phone(im, "mine" if mine else "top", 1240, x, y, pw, ph); d = ImageDraw.Draw(im)
    if not mine: ring_box(d, geo, B["top"]["dl"], ease((v - 0.2) / 0.5), 101, pad=12)
    else: ring_box(d, geo, B["mine"]["digest"], ease((v - 2.6) / 0.5), 102, color=GREEN, pad=10)
    if mine and v > 3.0:
        a = ST["demo"]["digest"]; b = ST["mine"]["digest"]; assert a == b
        y0 = 1450
        d.text((90, y0), "ejemplo", font=F(MONO, 32), fill=GREY); d.text((330, y0), a[:12] + "…" + a[-6:], font=F(MONO, 40), fill=INK)
        d.text((90, y0 + 70), "tu copia", font=F(MONO, 32), fill=GREY); d.text((330, y0 + 70), b[:12] + "…" + b[-6:], font=F(MONO, 40), fill=INK)
        d.text((90, y0 + 150), "SHA-256 =", font=F(MONO, 36), fill=GREEN)
        pen(d, resample([(330, y0 + 170), (360, y0 + 200), (420, y0 + 130)], step=2, seed=103, wob=0.8), ease((v - 3.3) / 0.3), 8, GREEN, tip=False)
    return im

# 11 · OSW gold: a mano → en el bolsillo → en casa · explain it at home
def gold_paper():
    im = Image.new("RGB", (W, H), GBG); d = ImageDraw.Draw(im)
    d.rectangle((24, 24, W - 24, H - 24), outline=(70, 66, 56), width=1)
    for (x, y) in ((44, 44), (W - 44, 44), (44, H - 44), (W - 44, H - 44)):
        d.ellipse((x - 10, y - 10, x + 10, y + 10), outline=(120, 112, 92), width=1); d.line((x - 16, y, x + 16, y), fill=(120, 112, 92)); d.line((x, y - 16, x, y + 16), fill=(120, 112, 92))
    d.ellipse((90, 330, W - 90, 1230), outline=(48, 46, 40), width=1)
    d.line((540, 270, 540, 1290), fill=(40, 38, 34)); d.line((60, 780, W - 60, 780), fill=(40, 38, 34))
    return im.convert("RGBA")
STAIR = [(90, 1180), (220, 1180), (220, 1060), (360, 1060), (360, 940), (500, 940), (500, 820), (640, 820), (640, 700), (780, 700), (780, 580), (960, 580)]
def scene11(t):
    im = gold_paper(); d = ImageDraw.Draw(im); v = on(t, 12); p = pnt(t, 11)
    d.text((540, 150), "Tu copia, comprobada.", font=F(SERIF_B, 76), fill=GCREAM, anchor="mm")
    pen(d, resample(STAIR, step=3, seed=111, wob=2.0), ease(p / 1.4), 6, GOLD, tip=False)
    for j, (x, y) in enumerate(STAIR[1:-1:2]):
        if p > 0.25 + 0.2 * j:
            r = 18 + 3 * (5 - j)
            pen(d, resample(arc(x + 60, y - r - 6, r, 270, -90, 40), step=3, seed=120 + j, wob=1.0), ease((p - 0.25 - 0.2 * j) / 0.3), 4, GOLD, tip=False)
    if p > 1.4:   # the handbook at the top step: a book that is also a phone
        bx, by = 990, 470
        d.rounded_rectangle((bx - 34, by - 60, bx + 34, by + 60), 10, outline=GOLD, width=5)
        for j in range(3): d.line((bx - 20, by - 30 + 22 * j, bx + 20 - 12 * (j == 2), by - 30 + 22 * j), fill=GOLD, width=3)
    y0 = 1400; xs = [200, 540, 880]; labs = [("a mano", "1529"), ("en el bolsillo", "2027"), ("en casa", "hoy")]
    pipe = resample([(90, y0 - 50), (W - 90, y0 - 50)] + arc(W - 90, y0, 50, 90, -90, 30) + [(90, y0 + 50)] + arc(90, y0, 50, 270, 90, 30), step=3, seed=114, wob=1.2)
    pen(d, pipe, ease((p - 0.3) / 1.2), 4, GOLD, tip=False)
    for j, (x, (lab, yr)) in enumerate(zip(xs, labs)):
        if p > 0.8 + 0.35 * j:
            d.ellipse((x - 12, y0 - 62, x + 12, y0 - 38), outline=GOLD, width=4, fill=GOLD if v > 2.4 else GBG)
            d.text((x, y0 + 6), lab, font=F(SERIF_I, 44), fill=GCREAM, anchor="mm")
            d.text((x, y0 + 110), yr, font=F(SERIF_R, 36), fill=(170, 160, 140), anchor="mm")
            if j < 2: d.text(((x + xs[j + 1]) / 2, y0 - 50), "→", font=F(SANSB, 30), fill=GOLD, anchor="mm")
    if v > 1.6:
        a = ease((v - 1.6) / 0.5)
        col = tuple(int(GBG[i] + (GOLD[i] - GBG[i]) * a) for i in range(3))
        d.text((540, 1660), "Explicásela a alguien en casa.", font=fit("Explicásela a alguien en casa.", SERIF_B, 74, W - 140), fill=col, anchor="mm")
    d.text((540, 1770), "Human://sourceware · æ:///", font=F(SERIF_R, 36), fill=(170, 160, 140), anchor="mm")
    d.text((60, H - 40), "#opensourceware", font=F(MONO, 24), fill=GCREAM, anchor="ls")
    d.text((W - 60, H - 40), f"{12:02d}/{NSC + 1:02d}", font=F(MONO, 24), fill=GOLD, anchor="rs")
    return im

# 12 · close: shared intelligence, human authority + credits
def scene12(t):
    im, d = base(12, "Película CC BY 4.0 · código GPL-3.0-or-later · approved_by_principal: false"); v = on(t, 13)
    if v > -0.1: big(d, 54, 200, "INTELIGENCIA", 190)
    if v > 0.2: big(d, 54, 400, "COMPARTIDA.", 190, BLUE)
    if v > 1.0: big(d, 54, 640, "AUTORIDAD", 190)
    if v > 1.2: big(d, 54, 840, "HUMANA.", 190, BLUE)
    if v > 1.4: pen(d, resample([(60, 1080), (W - 60, 1080)], step=3, seed=131, wob=1.0), ease((v - 1.4) / 0.6), 5, INK, tip=False)
    cr = [("idea", "Yael Méndez · 2026-12-28"), ("raíz", "Catecismo Menor, 1529 (Enchiridion)"), ("taller", "æ.store · CommandPrompt/ae-package"),
          ("pasaje", "pasaje-30.æ · pasaje-ok.æ (en la sala)"), ("voces", "wætz M2 +2.0 · Asimov F2 −1.5"), ("película", "Yæl Méndez · CC BY 4.0")]
    for j, (a, b) in enumerate(cr):
        if v > 1.5 + 0.1 * j:
            y = 1140 + 70 * j
            d.text((60, y), a, font=F(MONO, 30), fill=GREY); d.text((280, y), b, font=fit(b, MONO, 32, W - 340), fill=INK)
    return im

DRAW = [scene0, scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10, scene11, scene12]

def enc_args(out):
    return ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", str(out)]

def render_scene(k, frames=None):
    s0, s1 = SCENES[k]; n0, n1 = round(s0 * FPS), round(s1 * FPS)
    if frames:
        for fr in frames: DRAW[k]((n0 + fr) / FPS).convert("RGB").save(D / f"chk_{k}_{fr}.png")
        return
    p = subprocess.Popen(enc_args(D / f"seg{k}.mp4"), stdin=subprocess.PIPE)
    for i in range(n0, n1): p.stdin.write(DRAW[k](i / FPS).convert("RGB").tobytes())
    p.stdin.close(); p.wait(); print("seg", k, n1 - n0, "frames")

def card_png():
    im = Image.new("RGBA", (W, 420), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((W // 2, 110), "EL TELÉFONO COMO ENCHIRIDION", font=fit("EL TELÉFONO COMO ENCHIRIDION", COND, 140, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 200, W - 140, 200), fill=LINE + (255,), width=3)
    d.text((W // 2, 252), "Inteligencia compartida. Autoridad humana.", font=fit("Inteligencia compartida. Autoridad humana.", MONO, 36, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 318), "idea de Yæl Méndez · #Enchiridion", font=fit("idea de Yæl Méndez · #Enchiridion", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
    im.save(D / "card.png")

def finale():
    """æ dude Picasso draw → fade → neon (with hum) → crossfade → Biblia del Oso final card (L://, #Enchiridion)."""
    card_png()
    subprocess.run(["python3", str(D / "oso_card.py"), "#Enchiridion", str(D / "card_oso.png")], check=True)
    off2 = PIC_DUR - XF + NEON_DUR - OSO_XF
    fc = (f"[0:v]setpts=PTS/{PIC_SPEED},fps={FPS},format=yuv420p[p];"
          f"[1:v]trim=0:{NEON_DUR},setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[n];"
          f"[2:v]format=rgba,fade=t=in:st=2.2:d=0.6:alpha=1[c];"
          f"[n][c]overlay=0:1505:enable='gte(t,2.0)'[nc];"
          f"[p][nc]xfade=transition=fade:duration={XF}:offset={PIC_DUR - XF:.3f}[pn];"
          f"[3:v]fps={FPS},format=yuv420p[o];"
          f"[pn][o]xfade=transition=fade:duration={OSO_XF}:offset={off2:.3f}[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(AE / "picasso/ae-logo-picasso-draw.mp4"), "-i", str(AE / "neon/ae-logo-neon-live.mp4"),
                    "-loop", "1", "-t", str(NEON_DUR), "-i", str(D / "card.png"),
                    "-loop", "1", "-t", str(OSO_HOLD + OSO_XF + 0.1), "-i", str(D / "card_oso.png"), "-filter_complex", fc, "-map", "[v]",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-r", str(FPS), "-pix_fmt", "yuv420p", str(D / f"seg{NSC}.mp4")], check=True)
    print("finale", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(D / f"seg{NSC}.mp4")], capture_output=True, text=True).stdout)

# ---------- audio ----------
SR = 48000
def score(dur):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    n = lambda m: 440 * 2 ** ((m - 69) / 12)
    # original procedural progression in E minor: Em C G D Em C Am B7sus, 76 bpm
    chords = [[40, 52, 55, 59], [36, 48, 52, 55], [43, 50, 55, 59], [38, 50, 54, 57], [40, 52, 55, 59], [36, 48, 52, 55], [45, 52, 57, 60], [47, 52, 54, 59]]
    seg = 60 / 76 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 76; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
            out[mm] += 0.05 * np.sin(2 * np.pi * n(ch[(j + 1) % 4] + 12) * u) * np.exp(-u * 3.5)
        st += seg; k += 1
    out *= np.clip((dur - t) / 2.0, 0, 1) * np.clip(t / 1.0, 0, 1)
    return out / np.max(np.abs(out)) * 0.5

def audio():
    import soundfile as sf, librosa
    N = int(TOTAL * SR) + SR; vo = np.zeros(N); act = np.zeros(N)
    for l in S:
      fs = sorted((D / "vo").glob(f"{l['n']:02d}-[!r]*.wav")); g = 1.0 if len(fs) == 1 else 0.72
      for fpath in fs:
        a, sr = sf.read(str(fpath), dtype="float32")
        if a.ndim > 1: a = a.mean(1)
        a = g * librosa.resample(a, orig_sr=sr, target_sr=SR); i = int(STARTS[l["n"]] * SR)
        vo[i:i + len(a)] += a; act[max(0, i - int(0.15 * SR)):i + len(a) + int(0.2 * SR)] = 1
    k = int(0.25 * SR); duck = np.convolve(act, np.ones(k) / k, "same")
    sc = score(TOTAL); sc = np.pad(sc, (0, N - len(sc)))
    gain = 0.30 * (1 - 0.72 * duck)
    # finale: score swells a bit while the line draws, neon hum after ignition
    fz = int(FIN0 * SR); gain[fz:] = np.maximum(gain[fz:], 0.20)
    # «descanso»: the score drops to a hush for the rest beat after line 7, then comes back
    r0 = int((STARTS[7] + vodur(7)) * SR); r1 = int(SCENES[6][1] * SR) + int(0.3 * SR)
    env = np.ones(N); env[r0:r1] = 0.25; k2 = int(0.2 * SR); env = np.convolve(env, np.ones(k2) / k2, "same"); gain *= env
    na, nsr = sf.read("/tmp/neon.wav", dtype="float32")
    if na.ndim > 1: na = na.mean(1)
    i = int((FIN0 + PIC_DUR - XF) * SR); na = na[:int(NEON_DUR * SR)].copy(); fo = int(OSO_XF * SR); na[-fo:] *= np.linspace(1, 0, fo); vo[i:i + len(na)] += 0.5 * na[:max(0, min(len(na), N - i))]
    mix = vo + sc * gain; mix = mix[:int(TOTAL * SR)]
    mix = mix / max(1e-6, np.max(np.abs(mix))) * 0.89
    sf.write(str(D / "premix.wav"), mix.astype("float32"), SR, subtype="PCM_16")
    print("audio", len(mix) / SR)

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "timeline":
        print(json.dumps({"scenes": SCENES, "starts": STARTS, "fin0": FIN0, "total": TOTAL}, indent=1))
    elif cmd == "scene":
        k = int(sys.argv[2]); fr = [int(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else None
        render_scene(k, fr)
    elif cmd == "finale": finale()
    elif cmd == "audio": audio()
