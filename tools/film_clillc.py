"""#CLI🍊LLC · clillc-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
# SPDX-License-Identifier: GPL-3.0-or-later
Derived from tools/film_1517.py. Usage: film_clillc.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/clillc-es")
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
    w = wave.open(str(next((D / "vo").glob(f"{n:02d}-*.wav")))); return w.getnframes() / w.getframerate()

# ---------- timeline ----------
SCENE_LINES = [[1, 2], [3], [4, 5], [6], [7], [8, 9], [10, 11]]
LAST = 12
LEAD, GAP, TAIL = 0.35, 0.30, 0.30
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 5.0; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (0.6 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + TAIL; scenes.append((round(s0, 3), round(t, 3)))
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
SRC_SITE = "fuente: cli.llc → myaelmendez.github.io (leído 30 nov 2026)"
def pnt(t, k): return t - SCENES[k][0]

def person_path(cx, cy, s=1.0):
    """one continuous line: ground → body → head loop → body → ground"""
    p = [(cx - 230 * s, cy + 260 * s), (cx - 90 * s, cy + 260 * s), (cx - 70 * s, cy + 90 * s), (cx - 40 * s, cy + 10 * s)]
    p += arc(cx, cy - 70 * s, 62 * s, 250, -110, 80)
    p += [(cx + 40 * s, cy + 10 * s), (cx + 70 * s, cy + 90 * s), (cx + 90 * s, cy + 260 * s), (cx + 230 * s, cy + 260 * s)]
    return resample(p, seed=11)
AG = [(170, 760), (910, 760), (120, 1060), (960, 1060), (190, 1330), (890, 1330), (540, 1460)]
def scene0(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 0, SRC_SITE)
    y = header(d, "CLI.LLC · >_æ://#OPENSOURCEWARE", "ONE PERSON COMPANY", size=150)
    u = pnt(t, 0)
    cx, cy = 540, 1000
    pen(d, person_path(cx, cy), ease((u - 0.1) / 1.6), 7)
    if u > 1.4: label(d, cx, cy + 330, "UN DUEÑO", YEL, 52)
    v = on(t, 2)
    for j, (x, yy) in enumerate(AG):
        a = v - 0.25 - 0.22 * j
        if a > 0:
            k = ease(a / 0.35)
            ex, ey = cx + (x - cx) * k, cy - 40 + (yy - cy + 40) * k
            d.line((cx, cy - 40, ex, ey), fill=BLUE, width=2)
            d.rectangle((ex - 34, ey - 34, ex + 34, ey + 34), fill=(250, 247, 238), outline=INK, width=4)
            d.text((ex, ey), ">_", font=F(MONO, 30), fill=INK, anchor="mm")
            if v > 1.9 + 0.12 * j:   # receipt tag on each agent
                d.rectangle((ex + 22, ey - 54, ex + 66, ey - 22), fill=GRN, outline=INK, width=2)
                d.text((ex + 44, ey - 38), "✓", font=F(SANSB, 24), fill=INK, anchor="mm")
    if v > 1.2: d.text((W // 2, 1620), "MUCHOS AGENTES", font=F(COND, 60), fill=INK, anchor="mm")
    if v > 2.2: label(d, W // 2, 1710, "CADA AFIRMACIÓN → RECIBO", GRN, 46)
    return im

DOMAINS = ["cli.llc", "llm.store", "privateclient.ai", "wætz.com", "æl.net", "zacapa.ai"]
def scene1(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 1, SRC_SITE + " · dominios: registro del portafolio de Yael")
    header(d, "LA PUERTA", "CLI.LLC://æ", size=210)
    u = pnt(t, 1)
    # door (arch) drawn as one line
    cx, top, gy, r = 540, 780, 1120, 170
    p = [(250, gy), (cx - r, gy), (cx - r, top)] + arc(cx, top, r, 180, 0, 70) + [(cx + r, gy), (W - 250, gy)]
    pen(d, resample(p, seed=3), ease((u - 0.05) / 1.3), 7)
    s = on(t, 3, 2.3)
    txt = ">_æ://"
    if s > 0:
        k = min(len(txt), int(s / 0.09) + 1)
        d.text((cx, 900), txt[:k] + ("_" if k < len(txt) else ""), font=F(MONO, 74), fill=INK, anchor="mm")
    else:
        d.text((cx, 900), "_" if int(u * 3) % 2 == 0 else " ", font=F(MONO, 74), fill=INK, anchor="mm")
    for j, dm in enumerate(DOMAINS):
        a = on(t, 3, 3.0 + 0.32 * j)
        if a > 0:
            k = ease(a / 0.3); col, row = j % 2, j // 2
            x = 300 + col * 480; y = 1290 + row * 125
            d.line((cx, gy, cx + (x - cx) * k, gy + (y - 30 - gy) * k), fill=BLUE, width=2)
            if k > 0.9: label(d, x, y, dm, (YEL, BLUE, GRN)[j % 3], 40, fg=(CREAM if j % 3 == 1 else INK), font=MONO)
    if on(t, 3, 4.6) > 0:
        tt = "RESUELVE TODOS NUESTROS DOMINIOS"
        d.text((W // 2, 1690), tt, font=fit(tt, COND, 58, W - 140), fill=INK, anchor="mm")
    return im

EST = json.load(open(D / "estate.json"))
def scene2(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 2, "fuente: estate.json · generado por agents/estate_index.py · " + EST["generated"][:20].strip())
    header(d, "LA REGLA", "ESTATE.JSON", size=210)
    u = pnt(t, 2)
    x0, y0, w, h = 120, 620, 840, 560
    d.rectangle((x0, y0, x0 + w, y0 + h), fill=(250, 247, 238), outline=INK, width=5)
    d.rectangle((x0, y0, x0 + w, y0 + 70), fill=INK)
    d.text((x0 + 30, y0 + 35), "estate.json · " + EST["schema"], font=F(MONO, 32), fill=LINE, anchor="lm")
    rows = [("surfaces", EST["counts"]["surfaces"]), ("atlas_count", EST["atlas_count"]), ("films", EST["counts"]["films"]), ("bytes", EST["counts"]["bytes"])]
    for j, (k_, val) in enumerate(rows):
        a = u - 0.4 - 0.35 * j
        if a > 0:
            yy = y0 + 120 + j * 105
            n = int(val * ease(a / 0.6))
            d.text((x0 + 40, yy), f'"{k_}":', font=F(MONO, 40), fill=BLUE)
            d.text((x0 + w - 40, yy), f"{n:,}".replace(",", " "), font=F(MONO, 46), fill=INK, anchor="ra")
    if u > 2.2: d.text((W // 2, y0 + h + 50), "← generado del repositorio", font=F(MONO, 32), fill=(95, 95, 110), anchor="mm")
    v = on(t, 5)
    if v > 0:
        # a hand-typed number, crossed out
        d.text((300, 1400), "123", font=F(COND, 150), fill=(150, 150, 150), anchor="mm")
        if v > 0.5: pen(d, resample([(200, 1460), (410, 1330)], seed=5), ease((v - 0.5) / 0.3), 9, color=(200, 40, 40), tip=False)
        d.text((680, 1370), "NADA SE ESCRIBE", font=F(COND, 64), fill=INK, anchor="mm")
        d.text((680, 1440), "A MANO", font=F(COND, 64), fill=INK, anchor="mm")
    if v > 1.6: label(d, W // 2, 1640, "NADA SE CONGELA", BLUE, 60, fg=CREAM)
    return im

def fork_path():
    p = [(540, 1520), (540, 1250)] + [(540 - 40 * k, 1250 - 50 * k) for k in range(1, 5)] + [(380, 1050)]
    return resample(p, seed=21)
def fork_path2():
    return resample([(540, 1250)] + [(540 + 40 * k, 1250 - 50 * k) for k in range(1, 5)] + [(700, 1050)], seed=22)
def scene3(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 3, SRC_SITE + " · panel «white-label»")
    header(d, "WHITE-LABEL · CLI.LLC", "PON TU MARCA", size=180)
    u = pnt(t, 3)
    # the glyph æ, then "tu glifo"
    x0, y0 = 120, 600
    d.rectangle((x0, y0, W - 120, y0 + 300), fill=(250, 247, 238), outline=INK, width=4)
    d.text((x0 + 150, y0 + 150), "æ", font=F(SANSB, 190), fill=INK, anchor="mm")
    d.text((x0 + 300, y0 + 95), "æ es de Yæl", font=F(COND, 62), fill=INK, anchor="lm")
    d.text((x0 + 300, y0 + 180), "nada lo toma por defecto", font=F(MONO, 34), fill=BLUE, anchor="lm")
    fields = ["tu glifo", "tu nombre", "tu acento"]
    for j, fl in enumerate(fields):
        if on(t, 6, 2.6 + 0.25 * j) > 0:
            x = 120 + j * 290
            d.rectangle((x, 950, x + 260, 1020), outline=INK, width=3, fill=(YEL, BLUE, GRN)[j])
            d.text((x + 130, 985), fl, font=F(MONO, 32), fill=CREAM if j == 1 else INK, anchor="mm")
    a = on(t, 6, 2.9)
    if a > 0:
        pen(d, fork_path(), ease(a / 0.9), 7)
        pen(d, fork_path2(), ease((a - 0.3) / 0.8), 7)
        for (x, y) in ((540, 1520), (380, 1050), (700, 1050)):
            if a > 0.9: d.ellipse((x - 18, y - 18, x + 18, y + 18), fill=CREAM, outline=INK, width=5)
        if a > 1.0:
            d.text((330, 1050), "æ", font=F(SANSB, 40), fill=INK, anchor="rm")
            d.text((740, 1050), "TU MARCA", font=F(COND, 44), fill=INK, anchor="lm")
            label(d, W // 2, 1640, "HAZ FORK", YEL, 64)
    return im

VOICES5 = [("nous girl", "F2 · ROOT VOICE", 2663), ("hermes-agent", "M2 · BUILD VOICE", 2906), ("wætz", "M2 +2.0 · TEST PILOT", 3491),
           ("menlo-research", "M2 −3.5 · UPSTREAM", 2363), ("asimov-agent", "F2 −1.5 · BODY", 1459)]
def scene4(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 4, "fuente: cli.llc · allí wætz = M2 y asimov-agent = F2; en esta sala wætz es F2 y Asimov M2 (pendiente de Yael)")
    header(d, "DOS HABLANTES ONNX LOCALES", "CINCO VOCES", size=200)
    u = pnt(t, 4)
    for j, (nm, code, hz) in enumerate(VOICES5):
        a = u - 0.2 - 0.32 * j
        if a <= 0: continue
        y = 620 + j * 200
        d.text((80, y), nm, font=F(COND, 64), fill=INK)
        d.text((80, y + 78), code, font=F(MONO, 28), fill=BLUE)
        # waveform line, wavelength from the measured centroid
        k = ease(a / 0.5); x1 = int(560 + 420 * k)
        pts = [(x, y + 60 + 34 * math.sin((x - 560) * hz / 22000.0) * math.sin((x - 560) / 420 * math.pi)) for x in range(560, x1, 3)]
        if len(pts) > 1: d.line(pts, fill=INK, width=4, joint="curve")
        if a > 0.5: d.text((980, y + 118), f"{hz} Hz", font=F(MONO, 26), fill=(95, 95, 110), anchor="ra")
        d.line((80, y + 150, W - 80, y + 150), fill=GRID, width=2)
    return im

CHAIN = ["intent", "spec", "board ★", "cast", "render", "supervision", "receipt", "factory", "publish", "adoption"]
CHAIN_ES = ["intención", "spec", "board", "cast", "render", "supervisión", "recibo", "fábrica", "publicar", "adopción"]
def scene5(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 5, SRC_SITE + " · «mp4:// — the media chain»")
    header(d, "DIEZ ESLABONES", "MP4://", size=210)
    u = pnt(t, 5)
    xL, y0, dy = 200, 590, 82
    p = resample([(xL, y0), (xL, y0 + dy * 9)], seed=9)
    pen(d, p, ease((u - 0.2) / 3.2), 6)
    for j, w in enumerate(CHAIN_ES):
        if u > 0.2 + 0.32 * j:
            y = y0 + dy * j; star = j == 2
            d.ellipse((xL - 20, y - 20, xL + 20, y + 20), fill=YEL if star else CREAM, outline=INK, width=4)
            d.text((xL - 50, y), f"{j + 1:02d}", font=F(MONO, 30), fill=BLUE, anchor="rm")
            d.text((xL + 50, y), w.upper() + (" ★" if star else ""), font=F(COND, 52), fill=INK, anchor="lm")
    v = on(t, 9, -0.1)
    if v > 0:
        k = ease(v / 0.35)
        for j, (a, b, c) in enumerate((("MÁQUINA", "mide píxeles", BLUE), ("HUMANO", "juzga lo correcto", YEL))):
            if v > 1.6 * j:
                x = 640; y = 830 + j * 330
                d.rectangle((x - 40, y, W - 80, y + 230), fill=(250, 247, 238), outline=INK, width=5)
                d.rectangle((x - 40, y, x - 14, y + 230), fill=c)
                d.text((x + 10, y + 60), a, font=F(COND, 64), fill=INK, anchor="lm")
                d.text((x + 10, y + 150), b, font=fit(b, MONO, 34, W - 80 - x - 30), fill=BLUE, anchor="lm")
        if v > 3.0:
            d.text((W // 2, 1650), "AMBAS COMPUERTAS SON NECESARIAS", font=fit("AMBAS COMPUERTAS SON NECESARIAS", COND, 50, W - 140), fill=INK, anchor="mm")
    return im

def mountains():
    p = [(80, 1000), (230, 860), (330, 930), (470, 760), (600, 900), (700, 830), (850, 960), (1000, 1000)]
    return resample(p, seed=8)
def scene6(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 6, "fuente: zacapa.ai (en vivo desde el 30 nov 2026) · repo LutheranInstitute/zacapa-ai")
    header(d, "NUEVO EN LA FINCA · EN VIVO DESDE HOY", "ZACAPA.AI", size=210)
    u = pnt(t, 6)
    pen(d, mountains(), ease((u - 0.1) / 1.4), 7)
    # map pin, one line
    if u > 1.0:
        pin = resample(arc(540, 760, 46, 200, -20, 50) + [(540, 860), (540 + 46 * math.cos(math.radians(200)), 760 - 46 * math.sin(math.radians(200)))], seed=4)
        pen(d, pin, ease((u - 1.0) / 0.5), 6, color=INK)
        if u > 1.5: d.ellipse((528, 748, 552, 772), fill=GRN)
    if on(t, 10, 2.3) > 0:
        tt = "NURTURING LITTLE LIVES A.C."
        d.text((W // 2, 1080), tt, font=fit(tt, COND, 84, W - 120), fill=INK, anchor="mm")
    if on(t, 10, 4.2) > 0:
        d.text((W // 2, 1160), "ZACAPA, GUATEMALA · ASOCIACIÓN CIVIL", font=fit("ZACAPA, GUATEMALA · ASOCIACIÓN CIVIL", MONO, 36, W - 140), fill=BLUE, anchor="mm")
    v = on(t, 11)
    if v > 0:
        label(d, W // 2, 1260, "EDUCACIÓN", GRN, 56)
        k = ease((v - 0.4) / 0.35)
        if k > 0:
            y = 1350 + int((1 - k) * 30)
            d.rectangle((100, y, W - 100, y + 300), fill=INK)
            d.text((W // 2, y + 70), "INSCRÍBETE AL DIPLOMADO", font=fit("INSCRÍBETE AL DIPLOMADO", COND, 66, W - 260), fill=LINE, anchor="mm")
            d.text((W // 2, y + 140), "código de la clase · Google Classroom", font=F(MONO, 28), fill=(200, 200, 200), anchor="mm")
            d.text((W // 2, y + 220), "fpbc3kw", font=F(MONO, 92), fill=YEL, anchor="mm")
    return im

DRAW = [scene0, scene1, scene2, scene3, scene4, scene5, scene6]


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
    tag(d, W // 2, 165, COND, 130, LINE + (255,), anchor="m")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "Yæl Méndez · #opensourceware", font=F(MONO, 30), fill=(120, 170, 255, 255), anchor="mm")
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
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-r", str(FPS), "-pix_fmt", "yuv420p", str(D / "seg7.mp4")], check=True)
    print("finale", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(D / "seg7.mp4")], capture_output=True, text=True).stdout)

# ---------- audio ----------
SR = 48000
def score(dur):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    n = lambda m: 440 * 2 ** ((m - 69) / 12)
    # original procedural progression in G: G D Em C G D C D, 80 bpm
    chords = [[43, 50, 55, 59], [50, 57, 62, 66], [40, 52, 55, 59], [48, 55, 60, 64], [43, 50, 55, 59], [50, 57, 62, 66], [48, 55, 60, 64], [50, 57, 62, 66]]
    seg = 60 / 80 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 80; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
            out[mm] += 0.05 * np.sin(2 * np.pi * n(ch[(j + 1) % 4] + 12) * u) * np.exp(-u * 3.5)
        st += seg; k += 1
    out *= np.clip((dur - t) / 2.0, 0, 1) * np.clip(t / 1.0, 0, 1)
    return out / np.max(np.abs(out)) * 0.5

def audio():
    import soundfile as sf, librosa
    N = int(TOTAL * SR) + SR; vo = np.zeros(N); act = np.zeros(N)
    for l in S:
        a, sr = sf.read(str(next((D / "vo").glob(f"{l['n']:02d}-*.wav"))), dtype="float32")
        if a.ndim > 1: a = a.mean(1)
        a = librosa.resample(a, orig_sr=sr, target_sr=SR); i = int(STARTS[l["n"]] * SR)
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
