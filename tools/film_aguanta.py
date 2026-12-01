"""¿Aguanta æ dude? · aguanta-ae-dude-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
Sequel to Opensourceware since 1517; derived from tools/film_oswware.py. Usage: film_aguanta.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/aguanta-ae-dude-es")
PIPE = pathlib.Path("/workspace/work/osw-pipeline")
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
SCENE_LINES = [[1, 2], [3], [4, 5], [6, 7, 8], [9, 10], [11, 12]]
LAST = 13
LEAD, GAP, TAIL = 0.35, 0.30, 0.35
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 5.0; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (1.1 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + ({0: 0.4, 1: 0.7, 2: 0.6}.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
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
RED = (196, 52, 40)
GREEN = (36, 140, 70)
PAPER2 = (252, 249, 240)
def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#AGUANTA", font=F(MONO, 26), fill=INK, anchor="ls")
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

# ----- 0 · title + requirements born in Excel and XML -----
REQ_ROWS = [("R-GEO-01", "OverallH", "127", "mm"), ("R-GEO-02", "Thickness", "4.0", "mm"), ("R-MAT-01", "Material", "PLA", "-"),
            ("R-LOAD-02", "PushForce", "2", "N"), ("R-ACC-02", "MaxDisplacement", "1", "mm")]
XML = ['<requirement id="R-LOAD-02"', '   alias="PushForce" unit="N">', '  <value>2.0</value>', '</requirement>']
SRC0 = "requirements.xlsx + requirements.xml (rev A) · PLA: Ultimaker PLA TDS v5.00 · E 3250 MPa, ρ 1240 kg/m³ · idea: Yael Méndez"
def scene0(t):
    im, d = base(0, SRC0); u = pnt(t, 0)
    s = ">_ æ://motion_pictures/aguanta-ae-dude-es"
    d.text((60, 150), s, font=fit(s, MONO, 30, W - 120), fill=BLUE)
    a = ease(u / 0.6)
    if a > 0:
        f = F(COND, 210)
        d.text((54, 210), "¿AGUANTA", font=f, fill=INK)
        bb = d.textbbox((54, 210), "¿AGUANTA", font=f)
        d.text((54, bb[3] + 20), "æ DUDE?", font=f, fill=INK)
        bb2 = d.textbbox((54, bb[3] + 20), "æ DUDE?", font=f)
        d.line((60, bb2[3] + 26, 60 + (W - 120) * a, bb2[3] + 26), fill=INK, width=4)
    v1, v2 = on(t, 1), on(t, 2)
    if v1 > 1.4 and v2 < 0:
        d.text((W // 2, 760), "antes de imprimir: números", font=F(MONO, 36), fill=BLUE, anchor="mm")
    if v2 > -0.2:
        d.text((60, 735), "requirements.xlsx · hoja «Requirements»", font=F(MONO, 28), fill=BLUE)
        n = max(0, min(5, int((v2 - 0.0) / 0.55) + 1)) if v2 > 0 else 0
        hl = {}
        # highlight the row being spoken (127 → PLA → 2 N → 1 mm)
        for i, at in ((0, 2.3), (2, 3.6), (3, 4.4), (4, 5.4)):
            if v2 > at: hl = {i: YEL}
        table(d, 60, 785, ("id", "alias", "valor", "u."), REQ_ROWS, (230, 360, 200, 170), rh=64, n=n, hl=hl, size=30)
    if v2 > 1.0:
        ax = ease((v2 - 1.0) / 0.4)
        y0 = 1210 + int(20 * (1 - ax))
        d.text((60, y0), "requirements.xml", font=F(MONO, 28), fill=BLUE)
        d.rectangle((60, y0 + 44, W - 60, y0 + 44 + 52 * len(XML) + 30), fill=(30, 30, 34), outline=INK, width=3)
        for i, l in enumerate(XML):
            d.text((90, y0 + 64 + 52 * i), l, font=F(MONO, 34), fill=(235, 230, 215) if i != 2 else YEL)
    if v2 > 4.6: label(d, W // 2, 1690, "EMPUJE 2 N · LÍMITE 1 mm", YEL, 50)
    return im

# ----- 1 · FreeCAD models from those numbers -----
@functools.lru_cache(None)
def model_img():
    m = Image.open(D / "model_front.png").convert("RGBA")
    bb = m.getbbox(); m = m.crop(bb)
    s = 980 / m.height; return m.resize((int(m.width * s), 980), Image.LANCZOS)
SRC1 = "FreeCAD 1.0 (LGPL-2.1+) sin cabeza · Spreadsheet → PartDesign · out/ae-dude-osw.FCStd · imagen: render del STL exportado"
def scene1(t):
    im, d = base(1, SRC1); v = on(t, 3)
    header(d, "FREECAD 1.0 · MODELO PARAMÉTRICO", "NÚMEROS → SÓLIDO", size=170)
    m = model_img(); mx, my = 320, 560
    r = ease((v + 0.3) / 2.2)
    if r > 0:
        h = int(m.height * r)
        if h > 2: im.alpha_composite(m.crop((0, m.height - h, m.width, m.height)), (mx, my + m.height - h))
        if r < 1:
            yy = my + m.height - h; d.line((mx - 20, yy, mx + m.width + 20, yy), fill=BLUE, width=4)
    # parameter card (spreadsheet aliases) on the left
    a = fade_in(v + 0.4)
    if a > 0:
        d.rectangle((40, 560, 262, 940), fill=PAPER2, outline=INK, width=3)
        d.rectangle((40, 560, 262, 612), fill=YEL, outline=INK, width=3)
        d.text((151, 586), "Params", font=F(MONO, 30), fill=INK, anchor="mm")
        for i, (k, val) in enumerate((("OverallH", "127"), ("Thickness", "4.0"), ("Relief", "1.5"), ("StandH", "4.0"))):
            d.text((56, 640 + 74 * i), k, font=F(MONO, 24), fill=GREY)
            d.text((56, 668 + 74 * i), val + " mm", font=F(MONO, 30), fill=INK)
    # 127 mm dimension on the right
    if v > 1.2:
        x = mx - 26; y0, y1 = my, my + m.height
        d.line((x, y0, x, y1), fill=BLUE, width=3)
        for y in (y0, y1): d.line((x - 16, y, x + 16, y), fill=BLUE, width=3)
        d.rectangle((x - 40, (y0 + y1) // 2 - 34, x + 40, (y0 + y1) // 2 + 34), fill=CREAM)
        d.text((x, (y0 + y1) // 2), "127", font=F(COND, 56), fill=BLUE, anchor="mm")
        d.text((x, (y0 + y1) // 2 + 50), "mm", font=F(MONO, 24), fill=BLUE, anchor="mm")
    if v > 1.6: label(d, W // 2, 1690, "MISMOS NÚMEROS · CERO REDIBUJO", CREAM, 46)
    return im

# ----- 2 · CalculiX: 2 N out of plane at the top of the æ → 1.24 mm FAIL -----
@functools.lru_cache(maxsize=80)
def femf(i):
    return Image.open(f"/tmp/femclip/{i:03d}.png").convert("RGBA").crop((60, 330, 1020, 1800)).resize((672, 1029), Image.LANCZOS)
def g_side(x, y):
    """side view: stand + plate standing up (one line); arrow at the top pushing out of plane"""
    return resample([(x - 90, y), (x - 60, y), (x - 60, y - 22), (x + 60, y - 22), (x + 60, y), (x + 90, y), (x - 6, y),
                     (x - 6, y - 22), (x - 6, y - 330), (x + 6, y - 330), (x + 6, y - 22)], step=3, seed=61, wob=0.8)
SRC2 = "CalculiX ccx 2.23 (GPL) + Gmsh (GPL) vía FreeCAD FEM · Tet10, 176 354 nodos · base fija, gravedad + 2 N (−Y) en la franja superior (2 mm) de la æ · fem/result_relief.json"
def scene2(t):
    im, d = base(2, SRC2); v4, v5 = on(t, 4), on(t, 5)
    header(d, "CALCULIX · REV A · ESPESOR 4 mm", "SIMULACIÓN", size=170)
    # FEM clip (deformed shape, exaggerated), ping-pong slow
    k = int(max(0, t - SCENES[2][0]) * 24 * 0.55) % 142; k = k if k < 72 else 141 - k
    a = fade_in(v4 - 0.6, 0.5)
    if a > 0:
        fr = femf(k + 1).copy(); fr.putalpha(fr.getchannel("A").point(lambda p: int(p * a)))
        im.alpha_composite(fr, (40, 500)); d.rectangle((40, 500, 712, 1529), outline=INK, width=3)
        d.text((376, 530), "deformada, exagerada · animación", font=F(MONO, 24), fill=GREY, anchor="mm")
    # side-view schematic on the right
    sx, sy = 880, 1000
    pen(d, g_side(sx, sy), ease((v4 + 0.2) / 1.2), 6)
    if v4 > 1.0:
        aa = ease((v4 - 1.0) / 0.5); x1 = sx - 14 - int(110 * aa)
        d.line((sx - 140, sy - 322, x1 + 110 - 14 if aa < 1 else sx - 18, sy - 322), fill=BLUE, width=6)
        d.polygon([(sx - 12, sy - 322), (sx - 38, sy - 338), (sx - 38, sy - 306)], fill=BLUE)
        d.text((sx - 80, sy - 372), "2 N", font=F(COND, 54), fill=BLUE, anchor="mm")
    if v4 > 1.6:
        for i, l in enumerate(("lo más alto", "de la æ", "fuera del plano")):
            d.text((sx, sy + 50 + 40 * i), l, font=F(MONO, 28), fill=INK, anchor="mm")
        d.text((sx, sy + 190), "vista lateral", font=F(MONO, 24), fill=GREY, anchor="mm")
    if v5 > 0.3:
        d.text((60, 1580), "desplazamiento máx.", font=F(MONO, 30), fill=GREY)
        d.text((60, 1618), "1.243 mm", font=F(COND, 96), fill=RED)
        d.text((470, 1690), "> 1 mm", font=F(MONO, 40), fill=INK, anchor="ls")
    if v5 > 2.6: verdict(d, 860, 1660, False, 72)
    return im

# ----- 3 · change one number: 4.5 mm → 0.899 mm PASS, +4.6 g -----
@functools.lru_cache(None)
def fem45():
    m = Image.open(PIPE / "out/ae-dude-fem-relief-4p5.png").convert("RGBA").crop((740, 100, 1240, 840))
    return m.resize((int(500 * 0.92), int(740 * 0.92)), Image.LANCZOS)
def gauge(d, x0, y, w, val, lim, vmax, name, txt, ok, a=1.0):
    d.text((x0, y - 44), name, font=F(MONO, 28), fill=GREY)
    d.rectangle((x0, y, x0 + w, y + 46), fill=PAPER2, outline=INK, width=3)
    fw = int(w * min(1, val / vmax) * a)
    if fw > 3: d.rectangle((x0 + 3, y + 3, x0 + fw, y + 43), fill=(214, 240, 220) if ok else (250, 214, 208))
    xl = x0 + int(w * lim / vmax); d.line((xl, y - 12, xl, y + 58), fill=INK, width=4)
    d.text((xl, y + 66), f"límite {lim:g}", font=F(MONO, 22), fill=INK, anchor="ma")
    if a >= 1: d.text((x0 + w - 10, y + 23), txt, font=F(MONO, 30), fill=GREEN if ok else RED, anchor="rm")
SRC3 = "rev B: R-GEO-02 = 4.5 mm (set_thickness.py, xlsx + xml) · CalculiX: 185 449 nodos · fem/result_relief-4p5.json · masa PLA 56.11 → 60.70 g"
def scene3(t):
    im, d = base(3, SRC3); v6, v7, v8 = on(t, 6), on(t, 7), on(t, 8)
    header(d, "REV B · CAMBIAMOS UN NÚMERO", "4.0 → 4.5 mm", size=190)
    # the edited cell
    if v6 > 0.3:
        d.text((60, 560), "R-GEO-02 · Thickness", font=F(MONO, 30), fill=BLUE)
        d.rectangle((60, 606, 420, 690), fill=PAPER2, outline=INK, width=3)
        d.text((90, 648), "4.0", font=F(MONO, 52), fill=GREY, anchor="lm")
        if v6 > 1.2:
            d.line((84, 650, 190, 646), fill=RED, width=5)
            d.rectangle((210, 614, 412, 682), fill=YEL)
            d.text((230, 648), "4.5", font=F(MONO, 52), fill=INK, anchor="lm")
    a = fade_in(v6 - 1.6, 0.5)
    if a > 0:
        m = fem45().copy(); m.putalpha(m.getchannel("A").point(lambda p: int(p * a)))
        im.alpha_composite(m, (560, 520)); d.text((790, 1218), "deformada ×11 · von Mises", font=F(MONO, 22), fill=GREY, anchor="mm")
    if v7 > -0.2:
        g1 = ease((v7 + 0.2) / 0.8)
        d.text((60, 760), "desplazamiento máx. (mm)", font=F(MONO, 28), fill=INK)
        gauge(d, 60, 860, 440, 1.243, 1.0, 1.5, "rev A · 4.0", "1.243", False, 1)
        gauge(d, 60, 1030, 440, 0.899, 1.0, 1.5, "rev B · 4.5", "0.899", True, g1)
    if v7 > 1.0:
        d.text((60, 1180), "von Mises 3.87 MPa", font=F(MONO, 30), fill=INK)
        d.text((60, 1220), "límite 26.25 MPa", font=F(MONO, 26), fill=GREY)
    if v7 > 1.6:
        verdict(d, 280, 1340, True, 72)
        d.text((280, 1420), "margen ≈ 10 %", font=F(MONO, 32), fill=GREEN, anchor="mm")
    if v8 > 0.1:
        ax = ease(v8 / 0.4)
        y = 1560 + int(20 * (1 - ax))
        d.text((60, y), "PLA", font=F(COND, 60), fill=INK)
        d.text((200, y + 8), "56.11 g → 60.70 g", font=F(MONO, 40), fill=INK)
        label(d, 870, y + 40, "+4.6 g", YEL, 60)
    return im

# ----- 4 · results back to the same Excel; open alternatives, $0, CPU -----
RES_ROWS = [("A", "4.0", "1.243", "4.66", "56.11", "FAIL"), ("B", "4.5", "0.899", "3.87", "60.70", "PASS")]
SRC4 = "write_results.py → hoja «Results» de requirements.xlsx + results.xml · FreeCAD LGPL-2.1+ · CalculiX GPL · Gmsh GPL · 2 núcleos, sin GPU"
def scene4(t):
    im, d = base(4, SRC4); v9, v10 = on(t, 9), on(t, 10)
    header(d, "DE VUELTA AL EXCEL", "RESULTS", size=230)
    if v9 > -0.1:
        d.text((60, 580), "requirements.xlsx · hoja «Results»", font=F(MONO, 28), fill=BLUE)
        n = 0 if v9 < 1.6 else 1 if v9 < 2.6 else 2
        table(d, 60, 630, ("rev", "t mm", "desp. mm", "MPa", "g PLA", "veredicto"), RES_ROWS, (100, 150, 190, 140, 160, 220), rh=70, n=n,
              hl={1: (226, 244, 230)} if n == 2 else None, size=30)
    if v10 > -0.1:
        y0 = 950
        d.text((60, y0), "alternativas abiertas", font=F(MONO, 30), fill=BLUE)
        rows = (("Rhino", "FreeCAD", "LGPL-2.1+", 0.0), ("SAP2000", "CalculiX + Gmsh", "GPL", 0.8))
        for i, (a_, b_, lic, at) in enumerate(rows):
            if v10 > at:
                y = y0 + 60 + 130 * i; k = ease((v10 - at) / 0.5)
                d.text((60, y + 40), a_, font=F(COND, 64), fill=GREY, anchor="lm")
                d.text((360, y + 40), "→", font=F(SANSB, 50), fill=INK, anchor="lm")
                if k > 0.5:
                    d.text((440, y + 40), b_, font=fit(b_, COND, 64, 400), fill=INK, anchor="lm")
                    d.text((W - 60, y + 40), lic, font=F(MONO, 26), fill=BLUE, anchor="rm")
        if v10 > 2.3:
            label(d, 280, 1420, "$0", YEL, 110)
            label(d, 720, 1420, "CPU", CREAM, 110)
        if v10 > 3.0:
            d.text((W // 2, 1560), "Rhino y SAP2000: herramientas comerciales", font=F(MONO, 28), fill=GREY, anchor="mm")
            d.text((W // 2, 1600), "aquí probamos las abiertas", font=F(MONO, 28), fill=GREY, anchor="mm")
    return im

# ----- 5 · Evidence ≠ Authority: the simulation informs, the human signs -----
SRC5 = "Evidence ≠ Authority: principio de Yael Méndez · results.xml overall=\"PASS\" (simulación) · approved_by_principal: false"
def scene5(t):
    im, d = base(5, SRC5); v11, v12 = on(t, 11), on(t, 12)
    header(d, "PRINCIPIO · EVIDENCE ≠ AUTHORITY", "EVIDENCIA ≠ AUTORIDAD", size=200)
    if v11 > -0.1:
        d.text((60, 545), "results.xml · resultado de la simulación", font=F(MONO, 28), fill=BLUE)
        d.rectangle((60, 590, W - 60, 760), fill=(30, 30, 34), outline=INK, width=3)
        for i, l in enumerate(('<results latest_revision="rev B · t=4.5 mm"', '   overall="PASS">')):
            d.text((90, 625 + 60 * i), l, font=fit(l, MONO, 34, W - 180), fill=(235, 230, 215) if i == 0 else YEL)
    if v11 > 0.9:
        for i, (txt, at) in enumerate((("SIMULACIÓN", 0.9), ("NO IMPRESA", 1.6), ("NO PROBADA", 2.3))):
            if v11 > at:
                ov = Image.new("RGBA", (300, 96), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
                od.rectangle((4, 4, 296, 92), outline=RED + (255,), width=5)
                od.text((150, 48), txt, font=F(COND, 46), fill=RED + (255,), anchor="mm")
                ov = ov.rotate(-6 + 6 * i, expand=True, resample=Image.BICUBIC); im.alpha_composite(ov, (60 + 330 * i, 800))
    if v12 > 0.0: label(d, 330, 1010, "LA SIMULACIÓN INFORMA", CREAM, 46)
    if v12 > 0.9:
        box = resample([(110, 1120), (W - 110, 1120), (W - 110, 1420), (110, 1420), (110, 1120)], seed=55)
        pen(d, box, ease((v12 - 0.9) / 0.8), 5)
        if v12 > 1.3:
            d.text((140, 1150), "FIRMA DEL PRINCIPAL", font=F(MONO, 30), fill=BLUE)
            d.line((140, 1300, W - 140, 1300), fill=INK, width=3)
            cur = "▌" if int(v12 * 2) % 2 else " "
            d.text((140, 1290), ">_" + cur, font=F(MONO, 48), fill=INK, anchor="ls")
            d.text((140, 1345), "pendiente · approved_by_principal: false", font=F(MONO, 28), fill=GREY)
    if v12 > 1.8: label(d, W - 300, 1510, "EL HUMANO FIRMA", YEL, 50)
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
    d.text((W // 2, 120), "#AGUANTA", font=fit("#AGUANTA", COND, 150, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "¿Aguanta æ dude? · Yæl Méndez", font=fit("¿Aguanta æ dude? · Yæl Méndez", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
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
    # original procedural progression in A: A E F#m D A E D E, 78 bpm
    chords = [[45, 52, 57, 61], [40, 47, 52, 56], [42, 54, 57, 61], [38, 50, 54, 57], [45, 52, 57, 61], [40, 47, 52, 56], [38, 50, 54, 57], [40, 47, 52, 56]]
    seg = 60 / 78 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 78; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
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
