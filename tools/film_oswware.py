"""Opensourceware since 1517 · opensourceware-since-1517-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
Derived from tools/film_elenco.py. Usage: film_oswware.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/osw-since-1517-es")
ACAD = pathlib.Path("/workspace/work/agentic-cad/out")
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
SCENE_LINES = [[1], [2, 3], [4, 5], [6, 7], [8, 9, 10], [11, 12]]
LAST = 13
LEAD, GAP, TAIL = 0.35, 0.30, 0.35
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 5.0; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (1.3 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + (0.8 if k == 4 else TAIL); scenes.append((round(s0, 3), round(t, 3)))
    fin0 = t; starts[LAST] = round(fin0 + PIC_DUR - XF + L13_IN_NEON, 3)
    total = fin0 + PIC_DUR - XF + NEON_DUR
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

ORANGE = (236, 124, 28)
def orange(d, cx, cy, r, line=INK, w=3):
    """drawn 🍊: one hand line circle (orange fill, ink line) + stem + leaf loop"""
    p = resample(arc(cx, cy, r, 100, 460, 72), step=2.0, seed=int(r * 7), wob=max(0.4, r / 40))
    d.polygon(p, fill=ORANGE); d.line(p, fill=line, width=w, joint="curve")
    d.line((cx, cy - r, cx + r * 0.08, cy - r * 1.32), fill=line, width=w)
    leaf = [(cx + r * 0.08, cy - r * 1.2), (cx + r * 0.55, cy - r * 1.55), (cx + r * 1.0, cy - r * 1.3), (cx + r * 0.5, cy - r * 1.05), (cx + r * 0.08, cy - r * 1.2)]
    d.polygon(leaf, fill=GRN); d.line(leaf, fill=line, width=max(2, w - 1), joint="curve")
    d.ellipse((cx - r * 0.42, cy - r * 0.5, cx - r * 0.2, cy - r * 0.28), fill=(250, 200, 120))
def tag(d, x, y, font, size, color, anchor="l"):
    """#CLI🍊LLC with the orange drawn (emoji fonts are not used); y = baseline"""
    f = F(font, size); a, b = "#CLI", "LLC"; wa = d.textlength(a, font=f); wb = d.textlength(b, font=f)
    r = size * 0.36; gap = size * 0.16; tot = wa + 2 * r + 2 * gap + wb
    x0 = x - tot / 2 if anchor == "m" else x
    d.text((x0, y), a, font=f, fill=color, anchor="ls")
    asc = f.getbbox("C", anchor="ls")[1]
    orange(d, x0 + wa + gap + r, y + asc / 2 + r * 0.12, r, line=color, w=max(2, int(size / 12)))
    d.text((x0 + wa + 2 * gap + 2 * r, y), b, font=f, fill=color, anchor="ls")
    return tot

def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    tag(d, 60, H - 70, MONO, 26, INK)
    d.text((W - 60, H - 70), f"{k + 1:02d}/08", font=F(MONO, 26), fill=BLUE, anchor="rs")
    if source:
        f = fit(source, MONO, 22, W - 200, 14)
        if f.size >= 19: d.text((100, H - 112), source, font=f, fill=(95, 95, 110), anchor="ls")
        else:
            for i, l in enumerate(wrap(source, F(MONO, 20), W - 200)[:2][::-1]):
                d.text((100, H - 112 - 28 * i), l, font=F(MONO, 20), fill=(95, 95, 110), anchor="ls")

def header(d, kicker, title, a=1.0, size=300, y=150):
    d.text((60, y), kicker, font=fit(kicker, MONO, 30, W - 120), fill=BLUE)
    f = fit(title, COND, size, W - 120)
    d.text((54, y + 66), title, font=f, fill=INK)
    bb = d.textbbox((54, y + 66), title, font=f)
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

# ---------- scenes (t = absolute film time) ----------
NSC = len(SCENE_LINES)
GREY = (95, 95, 110)
def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#OPENSOURCEWARE", font=F(MONO, 26), fill=INK, anchor="ls")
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

# ----- 0 · title: open source is "ware" -----
def g_ware(y=1180):
    """one line: < / > (code) → open book (libros) → mug (cosas)"""
    p = [(110, y), (150, y), (110, y + 50), (150, y + 100), (165, y + 100), (215, y - 10), (230, y - 10), (230, y), (240, y),
         (290, y + 50), (250, y + 100), (300, y + 100)]
    bx = 360
    p += [(bx, y + 100), (bx, y - 20), (bx + 90, y - 40), (bx + 160, y - 10), (bx + 230, y - 40), (bx + 320, y - 20), (bx + 320, y + 100),
          (bx + 230, y + 80), (bx + 160, y + 110), (bx + 160, y - 10), (bx + 160, y + 110), (bx + 90, y + 80), (bx, y + 100), (bx + 330, y + 100)]
    mx = 760
    p += [(mx, y + 100), (mx, y - 30), (mx + 160, y - 30), (mx + 160, y + 10)] + arc(mx + 160, y + 40, 40, 90, -90, 30) + [(mx + 160, y + 80), (mx + 160, y + 100), (mx, y + 100), (mx + 200, y + 100), (W - 90, y + 100)]
    return resample(p, seed=41)
SRC0 = "«ware»: cosas que se hacen (software, hardware, …) · idea de la película: Yael Méndez"
def scene0(t):
    im, d = base(0, SRC0); u = pnt(t, 0)
    a = ease(u / 0.6)
    d.text((60, 150), ">_ æ://motion_pictures/opensourceware-since-1517-es", font=fit(">_ æ://motion_pictures/opensourceware-since-1517-es", MONO, 30, W - 120), fill=BLUE)
    if a > 0:
        f = fit("Opensourceware", COND, 230, W - 120)
        d.text((54, 220), "Opensourceware", font=f, fill=INK)
        bb = d.textbbox((54, 220), "Opensourceware", font=f)
        d.text((54, bb[3] + 30), "since 1517", font=F(COND, int(f.size * 0.92)), fill=INK)
        bb2 = d.textbbox((54, bb[3] + 30), "since 1517", font=F(COND, int(f.size * 0.92)))
        d.line((60, bb2[3] + 30, 60 + (W - 120) * a, bb2[3] + 30), fill=INK, width=4)
    v = on(t, 1)
    path = g_ware(); fr = ease((v - 0.1) / 3.4)
    pen(d, path, fr, 7)
    for txt, x, at in (("código", 200, 0.12), ("libros", 520, 0.45), ("cosas", 860, 0.8)):
        if fr > at: d.text((x, 1350), txt, font=F(MONO, 34), fill=BLUE, anchor="mm")
    if v > 1.7: label(d, W // 2, 1520, "OPEN SOURCE NO ES SOLO CÓDIGO", CREAM, 50)
    if v > 2.6: label(d, W // 2, 1640, "WARE = COSAS QUE CUALQUIERA PUEDE HACER", YEL, 46)
    return im

# ----- 1 · 1517: theses for debate; the door is tradition -----
def g_door(cx=540, top=720, w=360, h=760):
    x0, x1, yb = cx - w // 2, cx + w // 2, top + h
    p = [(90, yb), (x0, yb), (x0, top + w // 2)] + arc(cx, top + w // 2, w // 2, 180, 0, 50) + [(x1, yb), (x1 - 40, yb), (x1 - 40, top + w // 2 + 20)]
    p += arc(cx, top + w // 2 + 20, w // 2 - 40, 0, 180, 44) + [(x0 + 40, yb), (x1 + 20, yb), (W - 90, yb)]
    return resample(p, seed=42)
SRC1 = "fuente: Britannica, «Ninety-five Theses» (Wittenberg, 31 oct 1517) · clavarlas en la puerta: tradición"
def scene1(t):
    im, d = base(1, SRC1)
    header(d, "WITTENBERG · 31 OCT 1517", "1517", size=260)
    v2, v3 = on(t, 2), on(t, 3)
    pen(d, g_door(), ease((v2 + 0.2) / 2.4), 7)
    a = ease((v2 - 1.6) / 0.5)
    if a > 0:   # the sheet: 95 theses
        x, y, w, h = 440, 900, 200, 270
        y = int(y - 40 * (1 - a))
        d.rectangle((x, y, x + w, y + h), fill=(252, 249, 240), outline=INK, width=4)
        d.text((x + w // 2, y + 50), "95", font=F(COND, 76), fill=INK, anchor="mm")
        d.text((x + w // 2, y + 105), "TESIS", font=F(MONO, 26), fill=INK, anchor="mm")
        for i in range(6): d.line((x + 24, y + 140 + i * 19, x + w - 24 - (i % 3) * 22, y + 140 + i * 19), fill=GREY, width=2)
    if v2 > 3.2:
        label(d, W // 2, 1590, "PARA DEBATIR, EN PÚBLICO", CREAM, 50)
    if v3 > 0:
        label(d, W // 2, 660, "SEGÚN LA TRADICIÓN", YEL, 52)
        if v3 > 0.4:
            d.text((W // 2, 1690), "la puerta es tradición · las 95 tesis, un hecho", font=F(MONO, 30), fill=BLUE, anchor="mm")
    return im

# ----- 2 · the press copies; 1522 NT = a fork (metaphor) -----
def g_press(x=150, y=660):
    p = [(90, y + 470), (x, y + 470), (x, y), (x + 360, y), (x + 360, y + 470), (x + 300, y + 470), (x + 300, y + 60), (x + 60, y + 60), (x + 60, y + 470),
         (x + 60, y + 330), (x + 300, y + 330), (x + 180, y + 330), (x + 180, y + 60), (x + 180, y - 40), (x + 100, y - 40), (x + 260, y - 40), (x + 180, y - 40),
         (x + 180, y + 330), (x + 80, y + 330), (x + 80, y + 380), (x + 280, y + 380), (x + 280, y + 330), (x + 280, y + 470), (x + 440, y + 470)]
    return resample(p, seed=43)
def g_fork(y=1010):
    trunk = resample([(110, y + 450), (300, y + 450), (480, y + 450)], seed=44)
    up = resample([(480, y + 450), (560, y + 450)] + [(560 + k * 8, y + 450 - 180 * (1 - math.cos(k / 30 * math.pi)) / 2) for k in range(31)] + [(W - 140, y + 270)], seed=45)
    main = resample([(480, y + 450), (W - 140, y + 450)], seed=46)
    return trunk, up, main
SRC2 = "Septembertestament, Wittenberg, sept 1522, del griego de Erasmo (1519) · desde 1466 ya había 18 Biblias impresas en alemán · «fork» es metáfora"
def scene2(t):
    im, d = base(2, SRC2)
    v4, v5 = on(t, 4), on(t, 5)
    if v5 < 0:
        header(d, "LA IMPRENTA · 1517", "COPIAR", size=230)
        pen(d, g_press(), ease((v4 + 0.3) / 1.6), 7)
        n = 0 if v4 < 0.6 else min(16, 2 ** int((v4 - 0.6) / 0.35))
        for i in range(n):   # copies fan out to the right
            cx, cy = 720 + (i % 4) * 75, 760 + (i // 4) * 110
            d.rectangle((cx, cy, cx + 58, cy + 80), fill=(252, 249, 240), outline=INK, width=3)
            d.text((cx + 29, cy + 30), "95", font=F(COND, 30), fill=INK, anchor="mm")
        if v4 > 1.0: d.text((W // 2, 1260), "copias en pocas semanas", font=F(MONO, 34), fill=BLUE, anchor="mm")
    else:
        header(d, "SEPTIEMBRE DE 1522", "UN FORK", size=230)
        tr, up, mn = g_fork(820)
        pen(d, tr, ease((v5 + 0.3) / 0.6), 7, tip=False); pen(d, mn, ease((v5 - 0.1) / 1.0), 7, tip=False)
        pen(d, up, ease((v5 - 0.4) / 1.6), 7, color=BLUE)
        for (x, y, c, a0) in ((480, 1270, INK, -0.2), (W - 140, 1270, INK, 0.9), (W - 140, 1090, BLUE, 1.9)):
            if v5 > a0: d.ellipse((x - 16, y - 16, x + 16, y + 16), fill=YEL if c == BLUE else CREAM, outline=c, width=5)
        if v5 > 0.2:
            d.text((110, 1320), "Nuevo Testamento griego", font=F(MONO, 30), fill=INK)
            d.text((110, 1360), "Erasmo · 1519", font=F(MONO, 30), fill=GREY)
        if v5 > 1.6:
            d.text((W - 140, 1020), "en la lengua del pueblo", font=F(MONO, 30), fill=BLUE, anchor="rs")
            d.text((W - 140, 1060), "Lutero · alemán · 1522", font=F(MONO, 30), fill=INK, anchor="rs")
        if v5 > 3.3: label(d, W // 2, 1560, "UN FORK, ANTES DE LA PALABRA", YEL, 52)
        if v5 > 3.8: d.text((W // 2, 1660), "(metáfora: hubo Biblias en alemán antes)", font=F(MONO, 28), fill=GREY, anchor="mm")
    return im

# ----- 3 · 1998 the term; 2002 the word already in use -----
def g_frame(x0, y0, x1, y1, seed):
    return resample([(x0, y0 + 60), (x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0 + 60), (x1, y0 + 60)], seed=seed)
SRC3 = ("OSI, «History of the OSI»: 3 feb 1998 · C. Peterson, opensource.com 2018: 5 feb 1998 · "
        "web.archive.org: opensourceware.net capturada el 23 may 2002 · Yael no acuñó la palabra")
def scene3(t):
    im, d = base(3, SRC3)
    v6, v7 = on(t, 6), on(t, 7)
    header(d, "LA PALABRA", "1998 · 2002", size=230)
    pen(d, g_frame(110, 640, W - 110, 900, 51), ease((v6 + 0.3) / 0.9), 6)
    if v6 > 0.4:
        s = ">_ open source"; n = int(min(len(s), (v6 - 0.4) / 0.08))
        d.text((150, 790), s[:n] + ("▌" if (n < len(s) or int(v6 * 2) % 2) else ""), font=F(MONO, 72), fill=INK, anchor="lm")
        d.text((W - 140, 655), "1998", font=F(MONO, 30), fill=BLUE, anchor="ra")
    if v6 > 1.8:
        d.text((W // 2, 950), "3 feb (OSI) · 5 feb (Peterson): fuentes difieren", font=fit("3 feb (OSI) · 5 feb (Peterson): fuentes difieren", MONO, 30, W - 200), fill=GREY, anchor="mm")
    if v7 > -0.2:
        pen(d, g_frame(110, 1040, W - 110, 1450, 52), ease((v7 + 0.2) / 0.9), 6)
        if v7 > 0.5:
            for i, c in enumerate((YEL, BLUE, GRN)): d.ellipse((140 + i * 36, 1060, 164 + i * 36, 1084), outline=INK, width=3, fill=c)
            d.text((260, 1072), "opensourceware.net", font=F(MONO, 32), fill=INK, anchor="lm")
            d.text((W // 2, 1185), "opensourceware", font=fit("opensourceware", COND, 140, W - 280), fill=INK, anchor="mm")
        if v7 > 1.4:
            ov = Image.new("RGBA", (420, 120), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
            od.rectangle((4, 4, 416, 116), outline=BLUE + (255,), width=6)
            od.text((210, 42), "ARCHIVADA", font=F(COND, 50), fill=BLUE + (255,), anchor="mm")
            od.text((210, 90), "23 MAY 2002", font=F(MONO, 30), fill=BLUE + (255,), anchor="mm")
            ov = ov.rotate(8, expand=True, resample=Image.BICUBIC); im.alpha_composite(ov, (W - 590, 1262))
        if v7 > 2.5: label(d, W // 2, 1610, "YAEL NO LA INVENTÓ: LA VIVE", YEL, 52)
    return im

# ----- 4 · today: 1D line → 2D sketch → 3D solid (Agentic-CAD prototype footage) → printable -----
@functools.lru_cache(maxsize=8)
def cad(i):
    i = max(1, min(258, i)); return Image.open(f"/tmp/acad/{i:04d}.jpg").convert("RGBA")
def cad_src(t):
    s8, s9, s10 = STARTS[8], STARTS[9], STARTS[10]; v = t - s9
    if t < s9: return 1.8 * ease((t - SCENES[4][0]) / (s9 - SCENES[4][0]))
    if v < 1.7: return 1.8 + 0.15 * v / 1.7
    if v < 3.0: return 2.0 + 0.9 * (v - 1.7) / 1.3
    if v < 7.4: return 2.95 + 3.65 * (v - 3.0) / 4.4
    return 6.6
STAGES = ["1D LÍNEA", "2D BOCETO", "3D SÓLIDO", "IMPRIMIBLE"]
SRC4 = "prototipo Agentic-CAD (fork público de FreeCAD de Yael, LGPL-2.1+) · motor: FreeCAD 1.0 sin cabeza, en CPU · æ dude CC BY 4.0"
def scene4(t):
    s = cad_src(t); im = cad(int(round(s * FPS)) + 1).copy()
    pp = paper().convert("RGBA")
    im.alpha_composite(pp.crop((0, 0, W, 245)), (0, 0)); im.alpha_composite(pp.crop((0, 1790, W, H)), (0, 1790))
    d = ImageDraw.Draw(im); chrome(d, 4, SRC4)
    d.text((60, 120), "HOY · LA LÍNEA PICASSO SE VUELVE OBJETO", font=fit("HOY · LA LÍNEA PICASSO SE VUELVE OBJETO", MONO, 30, W - 120), fill=BLUE)
    st = 0 if s < 1.95 else 1 if s < 2.95 else 2
    if t >= STARTS[10]: st = 3
    x = 60; f = F(COND, 40)
    for i, nm_ in enumerate(STAGES):
        w = d.textlength(nm_, font=f) + 24
        if i == st: d.rectangle((x, 168, x + w, 222), fill=YEL, outline=INK, width=3)
        d.text((x + 12, 195), nm_, font=f, fill=INK if i <= st else GREY, anchor="lm")
        x += w + 8
        if i < 3: d.text((x + 2, 195), "→", font=F(SANSB, 30), fill=GREY, anchor="lm"); x += 38
    if t >= STARTS[10] - 0.1:
        a = ease((t - STARTS[10] + 0.1) / 0.4)
        label(d, W // 2, int(1700 + 30 * (1 - a)), "LISTO PARA IMPRIMIR · STL · 127 mm", YEL, 48)
    return im

# ----- 5 · Evidence ≠ Authority: the agent draws, the human decides and signs -----
@functools.lru_cache(None)
def sheet_img():
    return Image.open(ACAD / "ae-dude-drawing-sheet.png").convert("RGBA").resize((960, 679), Image.LANCZOS)
SRC5 = "Evidence ≠ Authority: principio de Yael Méndez · hoja TechDraw del prototipo (FreeCAD 1.0) · corte sin aprobar"
def scene5(t):
    im, d = base(5, SRC5)
    v11, v12 = on(t, 11), on(t, 12)
    header(d, "PRINCIPIO · EVIDENCE ≠ AUTHORITY", "EVIDENCIA ≠ AUTORIDAD", size=200)
    r = ease((v11 + 0.2) / 2.2)
    if r > 0:
        sh = sheet_img(); w = int(960 * r)
        if w > 2: im.alpha_composite(sh.crop((0, 0, w, 679)), (60, 560))
        d.rectangle((60, 560, 1020, 1239), outline=INK, width=3)
        if r < 1: d.line((60 + w, 560, 60 + w, 1239), fill=BLUE, width=4); d.ellipse((60 + w - 9, 890, 60 + w + 9, 908), outline=BLUE, width=3)
    if v12 > 0.2: label(d, 300, 530, "EL AGENTE DIBUJA", CREAM, 44)
    if v12 > 1.3:
        box = resample([(110, 1330), (W - 110, 1330), (W - 110, 1610), (110, 1610), (110, 1330)], seed=55)
        pen(d, box, ease((v12 - 1.3) / 0.9), 5)
        if v12 > 1.8:
            d.text((140, 1360), "FIRMA DEL PRINCIPAL", font=F(MONO, 30), fill=BLUE)
            d.line((140, 1500, W - 140, 1500), fill=INK, width=3)
            cur = "▌" if int(v12 * 2) % 2 else " "
            d.text((140, 1490), ">_" + cur, font=F(MONO, 48), fill=INK, anchor="ls")
            d.text((140, 1545), "pendiente · approved_by_principal: false", font=F(MONO, 28), fill=GREY)
        if v12 > 2.4: label(d, W - 330, 1310, "EL HUMANO DECIDE Y FIRMA", YEL, 44)
    return im

DRAW = [scene0, scene1, scene2, scene3, scene4, scene5]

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
    d.text((W // 2, 120), "#OPENSOURCEWARE", font=fit("#OPENSOURCEWARE", COND, 150, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "Opensourceware since 1517 · Yæl Méndez", font=fit("Opensourceware since 1517 · Yæl Méndez", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
    im.save(D / "card.png")

def finale():
    card_png()
    fc = (f"[0:v]setpts=PTS/{PIC_SPEED},fps={FPS},format=yuv420p[p];"
          f"[1:v]trim=0:{NEON_DUR},setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[n];"
          f"[2:v]format=rgba,fade=t=in:st=2.2:d=0.6:alpha=1[c];"
          f"[n][c]overlay=0:1505:enable='gte(t,2.0)'[nc];"
          f"[p][nc]xfade=transition=fade:duration={XF}:offset={PIC_DUR - XF:.3f}[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(AE / "picasso/ae-logo-picasso-draw.mp4"), "-i", str(AE / "neon/ae-logo-neon-live.mp4"),
                    "-loop", "1", "-t", str(NEON_DUR), "-i", str(D / "card.png"), "-filter_complex", fc, "-map", "[v]",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-r", str(FPS), "-pix_fmt", "yuv420p", str(D / f"seg{NSC}.mp4")], check=True)
    print("finale", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(D / f"seg{NSC}.mp4")], capture_output=True, text=True).stdout)

# ---------- audio ----------
SR = 48000
def score(dur):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    n = lambda m: 440 * 2 ** ((m - 69) / 12)
    # original procedural progression in E: E B C#m A E B A B, 74 bpm
    chords = [[40, 47, 52, 56], [47, 54, 59, 63], [37, 49, 52, 56], [45, 52, 57, 61], [40, 47, 52, 56], [47, 54, 59, 63], [45, 52, 57, 61], [47, 54, 59, 63]]
    seg = 60 / 74 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 74; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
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
    na, nsr = sf.read("/tmp/neon.wav", dtype="float32")
    if na.ndim > 1: na = na.mean(1)
    i = int((FIN0 + PIC_DUR - XF) * SR); na = na[:int(NEON_DUR * SR)]; vo[i:i + len(na)] += 0.5 * na[:max(0, min(len(na), N - i))]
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
