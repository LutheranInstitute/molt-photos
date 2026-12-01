"""Ola abierta: emprende · ola-abierta-emprende-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
#opensourceware → #startabusiness, en español #elearnlatam → #emprendelatam. Facts: Hugging Face, State of Open Source, Fall 2026.
Derived from tools/film_aguanta.py. Usage: film_ola.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/ola-abierta-emprende-es")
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
SCENE_LINES = [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11], [12]]
LAST = 13
LEAD, GAP, TAIL = 0.25, 0.28, 0.32
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 4.3; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (1.0 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + ({5: 0.6, 6: 0.5}.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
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
NSC = len(SCENE_LINES)
GREY = (95, 95, 110)
RED = (196, 52, 40)
GREEN = (36, 140, 70)
PAPER2 = (252, 249, 240)
def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#ELEARNLATAM", font=F(MONO, 26), fill=INK, anchor="ls")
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


# ---------- Ola abierta · scenes ----------
FUENTE = "Fuente: Hugging Face, State of Open Source, otoño 2026"
OPEN_C, CLOSED_C = (214, 240, 220), (226, 224, 230)
def wave_line(x0, x1, y, amp=26, per=150, seed=3):
    return resample([(x, y - amp * math.sin((x - x0) / per * 2 * math.pi)) for x in range(int(x0), int(x1) + 1, 6)], step=3, seed=seed, wob=0.8)
def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)
def fadeimg(im, a, fn):
    if a <= 0: return
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); fn(ImageDraw.Draw(ov))
    ov.putalpha(ov.getchannel("A").point(lambda v: int(v * min(1, a)))); im.alpha_composite(ov)

# ----- 0 · hook: ¿cuánto cuesta empezar? -----
SRC0 = FUENTE + " (Reynolds, Ghosh, Tousignant, Yakefu, Solaiman · 30 nov 2026)"
def tag_path(cx, cy, w=420, h=230):
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
    return resample([(x0 + 70, y0), (x1, y0), (x1, y1), (x0 + 70, y1), (x0, cy), (x0 + 70, y0)], step=3, seed=11, wob=1.2)
def scene0(t):
    im, d = base(0, SRC0); u = pnt(t, 0); v1, v2 = on(t, 1), on(t, 2)
    s = ">_ æ://motion_pictures/ola-abierta-emprende-es"
    d.text((60, 150), s, font=fit(s, MONO, 30, W - 120), fill=BLUE)
    a = ease(u / 0.6)
    if a > 0:
        y = 250
        for wd in ("¿CUÁNTO", "CUESTA", "EMPEZAR?"):
            bb = big(d, 54, y, wd, 205); y = bb[3] + 18
        d.line((60, y + 10, 60 + (W - 120) * a, y + 10), fill=INK, width=4)
    cx, cy = W // 2, 1180
    pen(d, tag_path(cx, cy), ease((v1 + 0.2) / 1.6), 7)
    if v1 > 1.2:
        d.ellipse((cx - 160 - 14, cy - 14, cx - 160 + 14, cy + 14), outline=INK, width=5)
        q = "$ ?" if v2 < 0.3 else "$ ↓"
        d.text((cx + 40, cy), q, font=F(COND, 150), fill=INK if v2 < 0.3 else GREEN, anchor="mm")
    if v1 > 0.3 and v2 < 0:
        d.text((W // 2, 1400), "con inteligencia artificial", font=F(MONO, 36), fill=BLUE, anchor="mm")
    if v2 > 0:
        pen(d, wave_line(60, W - 60, 1440), ease(v2 / 1.2), 6, BLUE)
        d.text((W // 2, 1530), "según Hugging Face", font=F(MONO, 34), fill=GREY, anchor="mm")
    if v2 > 0.9: label(d, W // 2, 1650, "CADA VEZ MENOS", YEL, 64)
    return im

# ----- 1 · 2–5 meses detrás, ≈ 1/10 del costo -----
SRC1 = FUENTE + " · brecha: AI World Composite Leaderboard, según el benchmark · costo: precios por token"
def scene1(t):
    im, d = base(1, SRC1); v3, v4 = on(t, 3), on(t, 4)
    header(d, "MODELOS ABIERTOS VS. CERRADOS", "2–5 MESES", size=230)
    x0, x1 = 120, 960
    if v3 > -0.1:
        d.text((60, 560), "puntajes comparables · línea de tiempo", font=F(MONO, 28), fill=BLUE)
        k = ease((v3 + 0.1) / 1.2)
        # closed track
        d.text((x0, 650), "cerrados", font=F(MONO, 32), fill=GREY)
        d.line((x0, 720, x0 + (x1 - x0) * k, 720), fill=GREY, width=8)
        # open track trails behind
        xo = x0 + (x1 - 230 - x0) * k
        d.text((x0, 780), "abiertos", font=F(MONO, 32), fill=GREEN)
        pen(d, wave_line(x0, xo, 850, amp=10, per=90, seed=5), 1, 8, GREEN, tip=False)
        d.ellipse((xo - 14, 836, xo + 14, 864), fill=GREEN)
        if v3 > 1.3:
            d.line((x1 - 230, 880, x1 - 230, 905), fill=INK, width=3); d.line((x1, 735, x1, 905), fill=INK, width=3)
            d.line((x1 - 230, 905, x1, 905), fill=INK, width=3)
            d.text((x1 - 115, 940), "2 a 5 meses", font=F(COND, 54), fill=INK, anchor="ma")
    if v4 > -0.1:
        y0 = 1110
        d.text((60, y0), "costo", font=F(MONO, 30), fill=BLUE)
        k = ease((v4 + 0.1) / 0.9)
        d.text((60, y0 + 70), "cerrado", font=F(MONO, 30), fill=GREY)
        d.rectangle((260, y0 + 60, 260 + int(720 * k), y0 + 120), fill=CLOSED_C, outline=INK, width=3)
        d.text((60, y0 + 170), "abierto", font=F(MONO, 30), fill=GREEN)
        d.rectangle((260, y0 + 160, 260 + max(6, int(72 * k)), y0 + 220), fill=OPEN_C, outline=INK, width=3)
        if v4 > 0.9: d.text((360, y0 + 190), "≈ 1/10", font=F(COND, 72), fill=GREEN, anchor="lm")
    if v4 > 1.6: label(d, W // 2, 1560, "UNA DÉCIMA PARTE DEL COSTO", YEL, 54)
    return im

# ----- 2 · DeepSWE: $3.99 vs $13.41 por tarea -----
SRC2 = FUENTE + " · DeepSWE (sept. 2026, mismo arnés mini-swe-agent): GLM-5.3 69 % vs 70 % de tareas resueltas"
def scene2(t):
    im, d = base(2, SRC2); v5, v6 = on(t, 5), on(t, 6)
    header(d, "DEEPSWE · COSTO PROMEDIO POR TAREA", "POR TAREA", size=230)
    base_y, scale = 1400, 760 / 13.41
    bars = (("GLM-5.3", "modelo abierto", 3.99, OPEN_C, GREEN, 230, 0.2), ("modelo cerrado", "líder", 13.41, CLOSED_C, INK, 640, 2.6))
    d.line((100, base_y, W - 100, base_y), fill=INK, width=4)
    for name, sub, val, fillc, col, x, at in bars:
        if v5 > at:
            k = ease((v5 - at) / 1.0); h = int(val * scale * k); w = 260
            pth = resample([(x, base_y), (x, base_y - h), (x + w, base_y - h), (x + w, base_y)], step=3, seed=int(x), wob=0.8)
            if h > 4: d.rectangle((x, base_y - h, x + w, base_y), fill=fillc)
            d.line(pth, fill=INK, width=5, joint="curve")
            if k >= 1: d.text((x + w / 2, base_y - h - 20), f"${val:.2f}", font=F(COND, 88), fill=col, anchor="ms")
            d.text((x + w / 2, base_y + 50), name, font=fit(name, COND, 54, 340), fill=INK, anchor="mm")
            d.text((x + w / 2, base_y + 100), sub, font=F(MONO, 28), fill=GREY, anchor="mm")
    if v6 > 0.0:
        label(d, 360, 760, "≈ −70 %", YEL, 96)
    if v6 > 1.4:
        d.text((W // 2, 1590), "tareas resueltas: 69 % vs 70 %", font=F(MONO, 34), fill=INK, anchor="mm")
        d.text((W // 2, 1640), "un punto menos", font=F(MONO, 30), fill=GREY, anchor="mm")
    return im

# ----- 3 · el Hub: +3 M modelos; 81 % de datasets de personas -----
SRC3 = FUENTE + " · Hub: más de 3 M de modelos públicos, 1 M de datasets, 1.5 M de Spaces · datasets: 81 % usuarios individuales, 19 % organizaciones"
def scene3(t):
    im, d = base(3, SRC3); v7, v8 = on(t, 7), on(t, 8)
    header(d, "EL HUB DE HUGGING FACE", "+3 MILLONES", size=230)
    rows = (("modelos públicos", 3.0, "3 M+"), ("datasets", 1.0, "1 M"), ("Spaces", 1.5, "1.5 M"))
    for i, (nm_, val, txt) in enumerate(rows):
        at = 0.0 + 0.5 * i
        if v7 > at:
            k = ease((v7 - at) / 0.8); y = 590 + 120 * i
            d.text((60, y), nm_, font=F(MONO, 30), fill=INK if i == 0 else GREY)
            d.rectangle((60, y + 44, 60 + int(560 * val / 3 * k), y + 84), fill=YEL if i == 0 else PAPER2, outline=INK, width=3)
            if k >= 1: d.text((60 + int(560 * val / 3) + 20, y + 64), txt, font=F(COND, 58), fill=INK, anchor="lm")
    if v8 > -0.1:
        d.text((60, 990), "de cada 100 datasets, ¿quién los sube?", font=F(MONO, 30), fill=BLUE)
        n = int(min(100, max(0, (v8 + 0.1) / 1.6 * 100)))
        for i in range(n):
            r_, c_ = divmod(i, 10); x = 120 + c_ * 64; y = 1060 + r_ * 50
            if i < 81: d.ellipse((x, y, x + 34, y + 34), fill=BLUE)
            else: d.ellipse((x, y, x + 34, y + 34), outline=INK, width=3)
        if v8 > 1.6:
            d.text((800, 1180), "81", font=F(COND, 180), fill=BLUE, anchor="la")
            d.text((800, 1385), "personas", font=F(MONO, 32), fill=BLUE)
            d.text((800, 1430), "19 organizaciones", font=F(MONO, 24), fill=GREY)
    if v8 > 2.2: label(d, W // 2, 1640, "LA OLA LA HACE GENTE COMO TÚ", YEL, 50)
    return im

# ----- 4 · agentes + MCP 3 % → 20 %; 44 % con modelos < 1B -----
SRC4 = FUENTE + " · Spaces nuevos clasificables, ene–sep 2026 vs 2024 · 44 % de los Spaces muestran modelos de menos de 1B parámetros"
def chip(d, cx, cy, s, frac):
    p = resample([(cx - s, cy - s), (cx + s, cy - s), (cx + s, cy + s), (cx - s, cy + s), (cx - s, cy - s)], step=3, seed=44, wob=1.0)
    pen(d, p, frac, 6)
    if frac >= 1:
        for k in range(4):
            o = -s + (k + 0.5) * (2 * s / 4)
            for (a, b, c_, e) in ((cx + o, cy - s, cx + o, cy - s - 30), (cx + o, cy + s, cx + o, cy + s + 30), (cx - s, cy + o, cx - s - 30, cy + o), (cx + s, cy + o, cx + s + 30, cy + o)):
                d.line((a, b, c_, e), fill=INK, width=5)
        d.text((cx, cy), "< 1B", font=F(COND, 74), fill=INK, anchor="mm")
def scene4(t):
    im, d = base(4, SRC4); v9, v10 = on(t, 9), on(t, 10)
    header(d, "QUÉ SE CONSTRUYE EN LOS SPACES", "AGENTES + MCP", size=210)
    if v9 > -0.1:
        d.text((60, 560), "agentes, herramientas y MCP · % de Spaces nuevos", font=fit("agentes, herramientas y MCP · % de Spaces nuevos", MONO, 28, W - 120), fill=BLUE)
        for i, (yr, val, at) in enumerate((("2024", 3, 3.4), ("2026", 20, 0.3))):
            if v9 > at:
                k = ease((v9 - at) / 0.8); y = 640 + 120 * (0 if yr == "2024" else 1)
                d.text((60, y + 30), yr, font=F(COND, 64), fill=INK if yr == "2026" else GREY, anchor="lm")
                d.rectangle((220, y, 220 + int(28 * val * k), y + 60), fill=YEL if yr == "2026" else PAPER2, outline=INK, width=3)
                if k >= 1: d.text((220 + 28 * val + 24, y + 30), f"{val} %", font=F(COND, 64), fill=INK, anchor="lm")
        if v9 > 1.2: d.text((220, 860), "ene–sep 2026: uno de cada cinco", font=F(MONO, 28), fill=GREY)
    if v10 > -0.1:
        chip(d, 300, 1210, 130, ease((v10 + 0.1) / 1.0))
        if v10 > 0.6:
            d.text((560, 1080), "44 %", font=F(COND, 190), fill=GREEN, anchor="la")
            for i, l in enumerate(("de los Spaces muestra", "modelos de menos de", "mil millones de parámetros")):
                d.text((560, 1300 + 40 * i), l, font=F(MONO, 28), fill=INK)
    if v10 > 2.2: label(d, W // 2, 1600, "LO PEQUEÑO TAMBIÉN TRABAJA", YEL, 54)
    return im

# ----- 5 · nuestro laboratorio: Hermes + Asimov + (en camino) Inkling -----
SRC5 = "Fork LutheranInstitute/hermes-agent · asimov-walker (Asimov 1 © Menlo Research) · Inkling-2-Mini local: propuesta, no integrado · HF: Hermes, de los arneses abiertos con más estrellas"
def scene5(t):
    im, d = base(5, SRC5); v = on(t, 11)
    header(d, "UN SOLO LABORATORIO · INSTITUTO LUTERANO", "NUESTRO AGENTE", size=200)
    nodes = ((W // 2, 700, "HERMES", "bucle · fork del Instituto", False), (W // 2, 1000, "ASIMOV", "cuerpo · asimov-walker", False), (W // 2, 1300, "INKLING", "cerebro local · en camino", True))
    path = []
    for (x, y, *_r) in nodes: path += arc(x - 250, y, 70, 90, 450, 48)
    p = resample(path, step=3, seed=77, wob=1.1)
    pen(d, p, ease((v + 0.3) / 3.0), 6)
    for i, (x, y, name, sub, plan) in enumerate(nodes):
        at = [0.5, 1.3, 2.4][i]
        if v > at:
            a = fade_in(v - at, 0.3)
            d.text((x - 140, y - 30), name, font=F(COND, 96), fill=INK if not plan else GREY, anchor="lm")
            d.text((x - 140, y + 42), sub, font=F(MONO, 28), fill=BLUE, anchor="lm")
            if plan and v > at + 0.5:
                ov = Image.new("RGBA", (240, 90), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
                od.rectangle((4, 4, 236, 86), outline=RED + (255,), width=5)
                od.text((120, 45), "EN CAMINO", font=F(COND, 46), fill=RED + (255,), anchor="mm")
                ov = ov.rotate(-7, expand=True, resample=Image.BICUBIC); im.alpha_composite(ov, (720, y - 140))
    if v > 3.2: label(d, W // 2, 1560, "MANY AGENTS. ONE PRINCIPAL.", CREAM, 50)
    return im

# ----- 6 · llamado: aprende abierto, emprende abierto -----
SRC6 = "Esta película: hecha en CPU, sin GPU ni servicios pagos · CC BY 4.0 · " + FUENTE
def scene6(t):
    im, d = base(6, SRC6); v = on(t, 12)
    s = ">_ una persona puede"
    d.text((60, 160), s, font=F(MONO, 34), fill=BLUE)
    if v > 0.0:
        a = ease(v / 0.5)
        d.text((W // 2, 360), "UNA PERSONA", font=fit("UNA PERSONA", COND, 140, W - 120), fill=INK, anchor="mm")
        d.text((W // 2, 490), "PUEDE.", font=F(COND, 140), fill=INK, anchor="mm")
        d.line((W // 2 - 380 * a, 590, W // 2 + 380 * a, 590), fill=INK, width=4)
    y = 680
    for i, (w1, at) in enumerate((("APRENDE", 1.1), ("EMPRENDE", 2.2))):
        if v > at:
            bb = big(d, W // 2, y + 330 * i, w1, 200, INK, "ma")
            big(d, W // 2, bb[3] + 10, "ABIERTO.", 200, GREEN if i else BLUE, "ma")
    if v > 1.1: pen(d, wave_line(80, W - 80, 1360, amp=20, per=170, seed=9), ease((v - 1.1) / 2.0), 6, BLUE)
    if v > 2.6:
        d.text((W // 2, 1470), "#elearnlatam", font=F(MONO, 46), fill=BLUE, anchor="mm")
        d.text((W // 2, 1540), "#emprendelatam", font=F(MONO, 46), fill=GREEN, anchor="mm")
        d.text((W // 2, 1610), "#opensourceware → #startabusiness", font=F(MONO, 28), fill=GREY, anchor="mm")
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
    d.text((W // 2, 120), "#ELEARNLATAM · #EMPRENDELATAM", font=fit("#ELEARNLATAM · #EMPRENDELATAM", COND, 150, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "Ola abierta: emprende · Yæl Méndez", font=fit("Ola abierta: emprende · Yæl Méndez", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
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
    # original procedural progression in G: G D Em C G D C D, 80 bpm
    chords = [[43, 50, 55, 59], [38, 50, 54, 57], [40, 52, 55, 59], [36, 48, 52, 55], [43, 50, 55, 59], [38, 50, 54, 57], [36, 48, 52, 55], [38, 50, 54, 57]]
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
