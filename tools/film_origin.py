"""ORIGIN · æ://🛩️ · origin-flight-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence + real footage of the live page.
Derived from tools/film_aguanta.py. Usage: film_origin.py timeline | scene <i> [frames] | finale | audio
Footage: tools/capture_origin.py (headless Chromium, 540x960 @2x, virtual clock 30 fps, scripted pointer aimed at the next gate).
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/origin-flight-es")
CAP = D / "cap2"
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
    f = next((D / "vo").glob(f"{n:02d}-[!r]*.wav")); w = wave.open(str(f)); return w.getnframes() / w.getframerate()

# ---------- timeline ----------
SCENE_LINES = [[1, 2], [3], [4, 5, 6], [7, 8], [9, 10], [11, 12]]
LAST = 13
LEAD, GAP, TAIL = 0.30, 0.25, 0.30
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 5.0; XF = 0.35; L13_IN_NEON = 0.6
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (0.9 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + ({0: 0.4, 3: 0.5, 5: 0.6}.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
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
PAPER2 = (252, 249, 240)
NODE_C = {"x0:y0:z0:æ0": (243, 238, 223), "æææ.com": (76, 155, 232), "PrivateClient.ai": (0, 200, 215), "æl.net": (242, 209, 107),
          "L:// Institute": (61, 220, 132), "cli.llc": (255, 176, 32), "Teología LATAM": (185, 140, 255), "#OSW": (255, 107, 90)}
NODES = list(NODE_C)       # same order as NODES in origin/flight/index.html
EMOJI = "/home/sandbox/.fonts/NotoColorEmoji.ttf"

def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#ORIGIN", font=F(MONO, 26), fill=INK, anchor="ls")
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

@functools.lru_cache(None)
def emoji(ch, size):
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0)); ImageDraw.Draw(im).text((10, 10), ch, font=F(EMOJI, 109), embedded_color=True)
    im = im.crop(im.getbbox()); s = size / im.height
    return im.resize((max(1, int(im.width * s)), size), Image.LANCZOS)

def axes(d, x, y, s=60, frac=1.0, color=INK, w=5):
    """origin glyph x0:y0:z0 as one line: x → back → y ↑ → back → z ↙"""
    p = resample([(x + s, y), (x, y), (x, y - s), (x, y), (x - s * 0.62, y + s * 0.5)], step=3, seed=int(x + y), wob=0.6)
    pen(d, p, frac, w, color, tip=False)
    if frac >= 1: d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=YEL, outline=INK, width=3)

def jet(d, x, y, s, ang, color=INK, w=5):
    """top-view light jet, one closed ink line, nose toward ang (degrees, 0 = up)"""
    P = [(0, -1.0), (0.09, -0.75), (0.1, -0.2), (0.85, 0.12), (0.85, 0.24), (0.1, 0.08), (0.08, 0.62), (0.34, 0.8), (0.34, 0.9),
         (0, 0.84), (-0.34, 0.9), (-0.34, 0.8), (-0.08, 0.62), (-0.1, 0.08), (-0.85, 0.24), (-0.85, 0.12), (-0.1, -0.2), (-0.09, -0.75), (0, -1.0)]
    a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
    pts = [(x + s * (px * ca - py * sa), y + s * (px * sa + py * ca)) for px, py in P]
    d.polygon(pts, fill=CREAM); d.line(pts, fill=color, width=w, joint="curve")
    d.line((x - s * 0.05 * ca, y - 0.05 * s * sa, x + s * 0.0, y + 0.0), fill=color, width=1)

def label(d, x, y, text, bg, size=56, fg=INK, anchor="mm", font=COND, pad=18):
    f = F(font, size); bb = d.textbbox((x, y), text, font=f, anchor=anchor)
    d.rectangle((bb[0] - pad, bb[1] - pad * 0.7, bb[2] + pad, bb[3] + pad * 0.7), fill=bg, outline=INK, width=3)
    d.text((x, y), text, font=f, fill=fg, anchor=anchor)

# ----- footage (real capture of the live page) -----
FX, FY, FW, FH = 108, 196, 864, 1536
@functools.lru_cache(maxsize=48)
def capf(i): return Image.open(CAP / f"{i:05d}.jpg").convert("RGBA").resize((FW, FH), Image.LANCZOS)
def footage(im, d, u, c0, c1, kicker):
    i = min(c1, c0 + int(u * FPS))
    im.alpha_composite(capf(i), (FX, FY))
    d.rectangle((FX - 6, FY - 6, FX + FW + 6, FY + FH + 6), outline=INK, width=6)
    d.text((FX, 150), kicker, font=fit(kicker, MONO, 28, W - 2 * FX - 230), fill=BLUE)
    # REC tag
    d.ellipse((W - FX - 214, 150, W - FX - 190, 174), fill=RED)
    d.text((W - FX, 162), "CAPTURA REAL", font=F(MONO, 24), fill=INK, anchor="rm")
    return i
def fx(x): return FX + x * FW / 1080       # capture px (1080 wide) → film px
def fy(y): return FY + y * FH / 1920
SRCF = "captura real · myaelmendez.github.io/origin/flight · Chromium sin cabeza 540×960 @2x · reloj virtual 30 fps · piloto con script"

# ----- 0 · every fork claims its own origin; ORIGIN takes off from yours -----
SRC0 = "x0:y0:z0:æ0 = el origen de cada fork (modelo fork de æ) · ORIGIN, juego en el navegador de Yæl Méndez (myaelmendez.github.io/origin/flight)"
ORG = [(330, 860), (330, 1140), (330, 1420)]
def scene0(t):
    im, d = base(0, SRC0); u = pnt(t, 0); v1, v2 = on(t, 1), on(t, 2)
    s = ">_ æ://motion_pictures/origin-flight-es"
    d.text((60, 150), s, font=fit(s, MONO, 30, W - 120), fill=BLUE)
    a = ease(u / 0.6)
    if a > 0:
        f = F(COND, 300); d.text((50, 212), "ORIGIN", font=f, fill=INK)
        bb = d.textbbox((50, 212), "ORIGIN", font=f)
        sub = "æ://"; fs = F(MONO, 44); y = bb[3] + 40
        d.text((60, y), sub, font=fs, fill=INK, anchor="lm"); x = 60 + d.textlength(sub, font=fs) + 6
        e = emoji("🛩️", 46); im.alpha_composite(e, (int(x), int(y - 24))); x += e.width + 16
        d.text((x, y), "PRIVATE CLIENT · x0:y0:z0:æ0", font=fit("PRIVATE CLIENT · x0:y0:z0:æ0", MONO, 44, W - 60 - x), fill=INK, anchor="lm")
        d.line((60, y + 46, 60 + (W - 120) * a, y + 46), fill=INK, width=4)
    # repo trunk + three forks, each ending in its own origin (line 1)
    if v1 > -0.3:
        trunk = resample([(150, 700), (150, 1560)], step=3, seed=3, wob=0.8)
        pen(d, trunk, ease((v1 + 0.3) / 0.8), 6)
        d.text((150, 668), "repo", font=F(MONO, 26), fill=GREY, anchor="ms")
        for i, (ox, oy) in enumerate(ORG):
            at = 0.5 + 0.7 * i; fr = ease((v1 - at) / 0.6)
            if fr <= 0: continue
            br = resample([(150, oy - 120), (200, oy - 40), (ox - 70, oy)], step=3, seed=11 + i, wob=0.8)
            pen(d, br, fr, 5)
            d.text((172, oy - 118), f"fork {i + 1}", font=F(MONO, 22), fill=GREY, anchor="ls")
            if fr >= 1:
                fa = ease((v1 - at - 0.6) / 0.5); axes(d, ox, oy, 62, fa)
                if fa >= 1: d.text((ox + 90, oy + 4), "x0:y0:z0:æ0", font=F(MONO, 34), fill=INK, anchor="lm")
    if v1 > 3.0 and v2 < 0.2: label(d, 640, 1650, "CADA FORK, SU PROPIO ORIGEN", CREAM, 46)
    # line 2: yours is highlighted; a flight path rises from it
    if v2 > 0.1:
        ox, oy = ORG[2]
        d.rectangle((ox + 78, oy - 30, ox + 330, oy + 34), outline=BLUE, width=4)
        d.text((ox + 204, oy - 62), "TU ORIGEN", font=F(COND, 44), fill=BLUE, anchor="mm")
        path = []
        for k in range(61):
            q = k / 60; p0, p1, p2 = (ox + 340, oy), (985, oy), (950, 700)
            path.append(((1 - q) ** 2 * p0[0] + 2 * (1 - q) * q * p1[0] + q * q * p2[0], (1 - q) ** 2 * p0[1] + 2 * (1 - q) * q * p1[1] + q * q * p2[1]))
        path = resample(path, step=3, seed=91, wob=1.0)
        fr = ease((v2 - 0.3) / 2.6); pen(d, path, fr, 5, BLUE, tip=False)
        n = int(len(path) * fr)
        for q, name in ((0.3, "æææ.com"), (0.5, "PrivateClient.ai"), (0.68, "æl.net"), (0.84, "cli.llc")):
            if fr > q:
                px, py = path[int(len(path) * q)]
                d.ellipse((px - 16, py - 16, px + 16, py + 16), fill=NODE_C[name], outline=INK, width=3)
        if fr > 0.9: d.text((900, 640), "nodos de la red æ", font=F(MONO, 26), fill=GREY, anchor="rm")
        if n > 2:
            x0, y0 = path[max(0, n - 6)]; x1, y1 = path[n - 1]
            jet(d, x1, y1, 46, math.degrees(math.atan2(x1 - x0, -(y1 - y0))))
    if v2 > 2.4: label(d, 370, 1650, "UN JUEGO EN EL NAVEGADOR", YEL, 46)
    return im

# ----- 1 · footage: title screen → Despegar → takeoff -----
def scene1(t):
    im, d = base(1, SRCF); u = pnt(t, 1); v = on(t, 3)
    i = footage(im, d, u, 30, 400, "TÍTULO → «DESPEGAR» → DESPEGUE")
    if 66 <= i <= 78:                       # the tap on #bPlay (clicked at capture frame 75)
        k = (i - 66) / 12; r = 30 + 40 * k; cx, cy = fx(540), fy(1088)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=YEL, width=6)
    if i >= 75 and v > 1.2: label(d, W // 2, 1640, "x0:y0:z0:æ0 → EL PRIMER PORTAL", CREAM, 44)
    return im

# ----- 2 · footage: gates light nodes, streak climbs -----
def scene2(t):
    im, d = base(2, SRCF); u = pnt(t, 2); v4, v5, v6 = on(t, 4), on(t, 5), on(t, 6)
    footage(im, d, u, 170, 700, "CADA PORTAL ENCIENDE UN NODO")
    if v4 > 0.4 and v6 < 0:
        label(d, 300, 360, "↑ NODOS ENCENDIDOS", CREAM, 40)
    if v5 > 0.3 and v6 < 0:
        label(d, W // 2, 1640, "8 NODOS · LA RED æ", YEL, 44)
    if v6 > 0.2:
        label(d, 780, 360, "RACHA ↑", YEL, 44)
    if v6 > 1.0:
        label(d, W // 2, 1640, "AL CENTRO: «PERFECTO»", CREAM, 44)
    return im

# ----- 3 · our reading: the human flies, agents are the nodes (interpretation) -----
SRC3 = "Interpretación de Hark, no una función del juego · «Many agents. One principal.»: invariante de æ de Yael Méndez · nodos: lista NODES de la página"
def scene3(t):
    im, d = base(3, SRC3); v7, v8 = on(t, 7), on(t, 8)
    header(d, "UNA LECTURA · INTERPRETACIÓN", "EL HUMANO VUELA", size=190)
    cx, cy, R = 540, 1060, 330
    pts = [(cx + R * math.cos(-math.pi / 2 + i * 2 * math.pi / 8), cy + R * math.sin(-math.pi / 2 + i * 2 * math.pi / 8)) for i in range(8)]
    for i, name in enumerate(NODES):
        at = 0.3 + 0.32 * i; fr = ease((v7 - at) / 0.5)
        if fr <= 0: continue
        sp = resample([(cx, cy), pts[i]], step=3, seed=200 + i, wob=0.8); pen(d, sp, fr, 4, INK, tip=False)
        if fr >= 1:
            x, y = pts[i]
            d.ellipse((x - 24, y - 24, x + 24, y + 24), fill=NODE_C[name], outline=INK, width=4)
            d.text((x, y + (52 if y >= cy - 5 else -50)), name, font=F(MONO, 26), fill=INK, anchor="mm")
    if v7 > -0.1:
        d.ellipse((cx - 96, cy - 96, cx + 96, cy + 96), fill=PAPER2, outline=INK, width=5)
        jet(d, cx, cy - 22, 44, 0)
        d.text((cx, cy + 50), "HUMANO", font=F(COND, 40), fill=INK, anchor="mm")
    if v7 > 2.0: d.text((cx, 1490), "agentes = nodos (lectura nuestra)", font=F(MONO, 28), fill=GREY, anchor="mm")
    if v8 > -0.05:
        label(d, W // 2, 1620, "MANY AGENTS. ONE PRINCIPAL.", YEL, 66)
    return im

# ----- 4 · footage: light runs down → CAE LA NOCHE, your network lit -----
def scene4(t):
    im, d = base(4, SRCF); u = pnt(t, 4); v9, v10 = on(t, 9), on(t, 10)
    i = footage(im, d, u, 728, 979, "LA LUZ SE GASTA → CAE LA NOCHE")
    if v9 > 0.3 and i < 858:
        label(d, W // 2, 1590, "LUZ ↓", CREAM, 44)
    if i >= 862 and v10 > 0.6:
        label(d, W // 2, 1290, "PANTALLA FINAL: TU RED", YEL, 40)
    return im

# ----- 5 · credit (LOWLIGHT, MIT) + call to action -----
SRC5 = "LOWLIGHT © 2026 Kevin Ngo, MIT · github.com/kevintngo/lowlight · ORIGIN: «a fresh, readable rewrite (canvas 2D, no WebGL needed), released under MIT as well» (comentario del código fuente)"
def scene5(t):
    im, d = base(5, SRC5); v11, v12 = on(t, 11), on(t, 12)
    d.text((60, 150), "CRÉDITO · LICENCIA", font=F(MONO, 30), fill=BLUE)
    a = fade_in(v11 + 0.2, 0.4)
    if a > 0:
        d.rectangle((60, 210, W - 60, 640), fill=PAPER2, outline=INK, width=5)
        d.text((100, 250), "INSPIRADO EN", font=F(MONO, 32), fill=GREY)
        d.text((92, 290), "LOWLIGHT", font=F(COND, 170), fill=INK)
        d.text((100, 500), "Kevin Ngo · licencia MIT", font=F(MONO, 38), fill=INK)
        d.text((100, 560), "github.com/kevintngo/lowlight", font=F(MONO, 32), fill=BLUE)
    if v11 > 2.6:
        d.rectangle((60, 680, W - 60, 900), fill=PAPER2, outline=INK, width=5)
        d.text((100, 712), "ORIGIN · æ://", font=F(COND, 80), fill=INK)
        e = emoji("🛩️", 64); x = 100 + d.textlength("ORIGIN · æ://", font=F(COND, 80)) + 8; im.alpha_composite(e, (int(x), 722))
        d.text((100, 830), "reescritura nueva · canvas 2D · MIT · Yæl Méndez", font=fit("reescritura nueva · canvas 2D · MIT · Yæl Méndez", MONO, 32, W - 200), fill=INK)
    if v12 > -0.05:
        s = "#opensourceware → #startabusiness"
        d.text((W // 2, 990), s, font=fit(s, MONO, 44, W - 120), fill=INK, anchor="mm")
    if v12 > 1.4:
        k = ease((v12 - 1.4) / 0.4); y0 = 1080 + int(30 * (1 - k))
        d.rectangle((60, y0, W - 60, y0 + 520), fill=YEL, outline=INK, width=6)
        d.text((W // 2, y0 + 150), "VUELA TÚ", font=F(COND, 220), fill=INK, anchor="mm")
        url = "myaelmendez.github.io/origin/flight"
        d.text((W // 2, y0 + 330), url, font=fit(url, MONO, 52, W - 180), fill=INK, anchor="mm")
        d.text((W // 2, y0 + 420), "gratis · en tu navegador · ES / EN", font=F(MONO, 32), fill=INK, anchor="mm")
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
    d.text((W // 2, 120), "#ORIGIN", font=fit("#ORIGIN", COND, 150, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "ORIGIN · Yæl Méndez · myaelmendez.github.io/origin/flight", font=fit("ORIGIN · Yæl Méndez · myaelmendez.github.io/origin/flight", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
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
    # original procedural progression in D: D A Bm G D A G A, 84 bpm
    chords = [[38, 50, 54, 57], [45, 52, 57, 61], [47, 50, 54, 59], [43, 50, 55, 59], [38, 50, 54, 57], [45, 52, 57, 61], [43, 50, 55, 59], [45, 52, 57, 61]]
    seg = 60 / 84 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 84; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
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
    na, nsr = sf.read(str(D / "neon.wav"), dtype="float32")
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
