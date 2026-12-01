"""No empieces de cero: tu propia sala · tu-sala-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
Tutorial sequel to «Ola abierta: emprende»: fork LutheranInstitute/molt-photos and make the sala your own. Steps verified against the repo (2026-12-01).
Derived from tools/film_ola.py. Usage: film_ola.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/tu-sala-es")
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
SCENE_LINES = [[1, 2], [3], [4, 5], [6], [7, 8], [9, 10], [11, 12]]
LAST = 13
LEAD, GAP, TAIL = 0.25, 0.28, 0.32
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 4.3; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (0.8 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + ({1: 0.8, 3: 0.7, 5: 0.5, 6: 0.7}.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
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


# ---------- No empieces de cero: tu propia sala · scenes ----------
OPEN_C, CLOSED_C = (214, 240, 220), (226, 224, 230)
def wave_line(x0, x1, y, amp=26, per=150, seed=3):
    return resample([(x, y - amp * math.sin((x - x0) / per * 2 * math.pi)) for x in range(int(x0), int(x1) + 1, 6)], step=3, seed=seed, wob=0.8)
def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)
def fadeimg(im, a, fn):
    if a <= 0: return
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); fn(ImageDraw.Draw(ov))
    ov.putalpha(ov.getchannel("A").point(lambda v: int(v * min(1, a)))); im.alpha_composite(ov)


# GitHub UI is DRAWN in line (not screenshots); labels are GitHub's own English UI words.
REPO_SRC = "Repo: github.com/LutheranInstitute/molt-photos (leído 2026-12-01) · código GPL-3.0-or-later"
def window(d, x0, y0, x1, y1, url, frac=1.0, seed=21):
    p = resample([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], step=3, seed=seed, wob=1.0)
    pen(d, p, frac, 5)
    if frac >= 1:
        d.line((x0, y0 + 64, x1, y0 + 64), fill=INK, width=3)
        for k, c in enumerate((RED, YEL, GREEN)): d.ellipse((x0 + 24 + 34 * k, y0 + 22, x0 + 44 + 34 * k, y0 + 42), outline=INK, width=2, fill=c)
        f = fit(url, MONO, 26, x1 - x0 - 170, 16)
        d.rounded_rectangle((x0 + 140, y0 + 14, x1 - 20, y0 + 50), 16, outline=INK, width=2, fill=PAPER2)
        d.text((x0 + 158, y0 + 32), url, font=f, fill=INK, anchor="lm")

def button(d, x, y, text, size=34, hot=False, w=None):
    f = F(MONO, size); tw = d.textlength(text, font=f); w = w or tw + 44
    d.rounded_rectangle((x, y, x + w, y + size + 30), 10, outline=INK, width=3, fill=YEL if hot else PAPER2)
    d.text((x + w / 2, y + (size + 30) / 2), text, font=f, fill=INK, anchor="mm")
    return (x, y, x + w, y + size + 30)

def ring(d, box, frac, pad=22, seed=5):
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    rx, ry = (box[2] - box[0]) / 2 + pad, (box[3] - box[1]) / 2 + pad
    pen(d, resample(arc(cx, cy, rx, 100, 470, 80, ry), step=3, seed=seed, wob=2.0), frac, 6, BLUE)

def step_tag(d, n, text):
    d.rectangle((60, 150, 200, 290), fill=YEL, outline=INK, width=4)
    d.text((130, 222), str(n), font=F(COND, 130), fill=INK, anchor="mm")
    f = fit(text, COND, 150, W - 300)
    d.text((236, 222), text, font=f, fill=INK, anchor="lm")
    d.line((60, 320, W - 60, 320), fill=INK, width=4)

# ----- 0 · hook: no empieces de cero -----
def scene0(t):
    im, d = base(0, "Sala: lutheraninstitute.github.io/molt-photos · " + REPO_SRC); v1, v2 = on(t, 1), on(t, 2)
    s = ">_ æ://motion_pictures/tu-sala-es"
    d.text((60, 150), s, font=fit(s, MONO, 30, W - 120), fill=BLUE)
    a = ease((pnt(t, 0)) / 0.6)
    if a > 0:
        y = 250
        for wd in ("NO EMPIECES", "DE CERO."):
            bb = big(d, 54, y, wd, 200); y = bb[3] + 18
        d.line((60, y + 10, 60 + (W - 120) * a, y + 10), fill=INK, width=4)
    cx, cy = 300, 1020
    if v1 > 0.2:
        pen(d, resample(arc(cx, cy, 110, 90, 450, 70, 160), step=3, seed=3, wob=1.5), ease((v1 - 0.2) / 0.7), 8)
        if v1 > 0.9: d.line((cx - 150, cy + 190, cx + 150, cy - 190), fill=RED, width=10)
    if v2 > 0:
        k = ease(v2 / 1.0)
        pen(d, wave_line(cx + 180, 640, cy, amp=18, per=120, seed=7), k, 6, BLUE, tip=False)
        if v2 > 0.7:
            x0, y0 = 660, 820
            d.rectangle((x0, y0, x0 + 340, y0 + 400), fill=PAPER2, outline=INK, width=5)
            aestack(d, x0 + 26, y0 + 26, 18)
            d.text((x0 + 170, y0 + 190), "LA SALA", font=F(COND, 82), fill=INK, anchor="mm")
            d.text((x0 + 170, y0 + 270), "molt-photos", font=F(MONO, 30), fill=BLUE, anchor="mm")
            d.text((x0 + 170, y0 + 330), "del Instituto", font=F(MONO, 26), fill=GREY, anchor="mm")
    if v2 > 1.6: label(d, W // 2, 1480, "EMPIEZA DESDE AQUÍ · HAZLA TUYA", YEL, 52)
    if v2 > 1.9: d.text((W // 2, 1600), "GitHub · gratis · solo herramientas libres", font=F(MONO, 30), fill=GREY, anchor="mm")
    return im

# ----- 1 · paso 1: Fork -----
def scene1(t):
    im, d = base(1, "LutheranInstitute/molt-photos: repositorio público, no es plantilla → se usa Fork · " + REPO_SRC); v = on(t, 3)
    step_tag(d, 1, "FORK")
    window(d, 60, 400, W - 60, 1000, "github.com/LutheranInstitute/molt-photos", ease((v + 0.3) / 0.8))
    if v > 0.5:
        d.text((100, 520), "LutheranInstitute / molt-photos", font=F(MONO, 34), fill=INK)
        d.rounded_rectangle((100, 580, 230, 620), 18, outline=GREY, width=2); d.text((165, 600), "Public", font=F(MONO, 22), fill=GREY, anchor="mm")
        button(d, 100, 680, "Watch"); fb = button(d, 330, 680, "Fork", hot=v > 1.6); button(d, 530, 680, "Star")
        d.text((100, 820), "index.html · films/ · tools/ · sw.js", font=F(MONO, 28), fill=GREY)
        d.text((100, 870), "LICENSE · LICENSE-FILMS.txt", font=F(MONO, 28), fill=GREY)
        if v > 1.0: ring(d, fb, ease((v - 1.0) / 0.7))
    if v > 2.0:
        k = ease((v - 2.0) / 1.2)
        trunk = resample([(160, 1120), (160, 1500)], step=3, seed=8, wob=1.0)
        pen(d, trunk, k, 7)
        br = resample([(160, 1200), (260, 1280), (420, 1300), (560, 1300)], step=3, seed=9, wob=1.2)
        pen(d, br, ease((v - 2.4) / 1.0), 7, GREEN)
        d.text((200, 1460), "LutheranInstitute/molt-photos", font=F(MONO, 28), fill=GREY, anchor="lm")
        if v > 3.0:
            d.text((590, 1300), "TU-USUARIO/", font=F(COND, 66), fill=GREEN, anchor="lm")
            d.text((590, 1365), "molt-photos", font=F(COND, 66), fill=GREEN, anchor="lm")
    if v > 3.3: button(d, 120, 1580, "Create fork", 36, hot=True)
    if v > 3.3: d.text((540, 1612), "→ tu copia", font=F(MONO, 34), fill=INK, anchor="lm")
    return im

# ----- 2 · paso 2: Settings → Pages -----
def scene2(t):
    im, d = base(2, "GitHub Pages en tu fork: actívalo en Settings → Pages (los forks no lo traen encendido) · " + REPO_SRC); v4, v5 = on(t, 4), on(t, 5)
    step_tag(d, 2, "PAGES")
    window(d, 60, 380, W - 60, 1130, "github.com/TU-USUARIO/molt-photos/settings/pages", ease((v4 + 0.3) / 0.8), seed=31)
    if v4 > 0.4:
        tabs = ("Code", "Issues", "Actions", "Settings")
        x = 100
        for i, tb in enumerate(tabs):
            f = F(MONO, 28); w_ = d.textlength(tb, font=f)
            d.text((x, 485), tb, font=f, fill=INK if tb == "Settings" else GREY)
            if tb == "Settings" and v4 > 0.6: d.line((x, 525, x + w_, 525), fill=YEL, width=6)
            x += w_ + 46
        d.line((100, 545, W - 100, 545), fill=GRID, width=2)
        d.line((330, 560, 330, 1100), fill=INK, width=2)
        for i, it in enumerate(("General", "Branches", "Pages", "Secrets")):
            y = 590 + 62 * i
            if it == "Pages" and v4 > 1.1: d.rectangle((92, y - 10, 318, y + 42), fill=YEL)
            d.text((106, y), it, font=F(MONO, 28), fill=INK if it == "Pages" else GREY)
    if v4 > 1.4:
        d.text((360, 590), "Build and deployment", font=fit("Build and deployment", MONO, 32, 640), fill=INK)
        d.text((360, 660), "Source", font=F(MONO, 26), fill=GREY)
        button(d, 360, 700, "Deploy from a branch ▾", 26, w=560)
        d.text((360, 790), "Branch", font=F(MONO, 26), fill=GREY)
    if v4 > 2.2:
        b1 = button(d, 360, 840, "main ▾", 28, hot=True); button(d, 540, 840, "/ (root) ▾", 28)
        sv = button(d, 780, 840, "Save", 28, hot=v4 > 3.2)
        if v4 > 2.6: ring(d, b1, ease((v4 - 2.6) / 0.6), pad=10, seed=12)
    if v5 > -0.2:
        k = ease((v5 + 0.2) / 0.8)
        d.text((60, 1210), "tu sala, en:", font=F(MONO, 32), fill=BLUE)
        u1, u2 = "TU-USUARIO.github.io", "/molt-photos/"
        f = fit(u1, COND, 120, W - 120)
        d.text((54, 1260), u1, font=f, fill=INK)
        if k > 0.5: d.text((54, 1400), u2, font=fit(u2, COND, 120, W - 120), fill=GREEN)
        pen(d, wave_line(60, W - 60, 1560, amp=14, per=160, seed=13), k, 5, BLUE, tip=False)
    if v5 > 1.6:
        d.text((60, 1610), "https · gratis en repos públicos · tarda unos minutos", font=fit("https · gratis en repos públicos · tarda unos minutos", MONO, 28, W - 120), fill=GREY)
        d.text((60, 1660), "si renombras el repo, cambia el final de la URL", font=F(MONO, 26), fill=GREY)
    return im

# ----- 3 · paso 3: tu marca (archivos reales) -----
def scene3(t):
    im, d = base(3, "La marca está repartida: index.html, assets/sala.css, assets/icon.svg, assets/*.webp, README.md, motion_pictures.json, cast/*.json · " + REPO_SRC); v = on(t, 6)
    step_tag(d, 3, "TU MARCA")
    rows = (("ícono", "assets/icon.svg", 0.4), ("colores", "assets/sala.css", 1.2), ("textos", "index.html", 2.0), ("anfitriones", "assets/waetz.webp · asimov.webp", 2.8))
    for i, (what, path, at) in enumerate(rows):
        y = 420 + 190 * i
        if v > at:
            a = ease((v - at) / 0.4)
            d.rectangle((60, y, 112, y + 52), outline=INK, width=4)
            if a >= 1: d.line([(70, y + 26), (84, y + 42), (106, y + 6)], fill=GREEN, width=7, joint="curve")
            d.text((150, y + 26), what.upper(), font=F(COND, 84), fill=INK, anchor="lm")
            d.text((150, y + 96), path, font=fit(path, MONO, 32, W - 220), fill=BLUE)
            if what == "colores" and a >= 1:
                for j, (nm_, c) in enumerate((("--paper", CREAM), ("--y", YEL), ("--b", BLUE), ("--g", GRN))):
                    x = 560 + 120 * j
                    d.rectangle((x, y - 6, x + 64, y + 58), fill=c, outline=INK, width=3)
                    d.text((x + 32, y + 72), nm_, font=F(MONO, 20), fill=GREY, anchor="ma")
            if what == "ícono" and a >= 1:
                aestack(d, 600, y - 4, 16); d.text((720, y + 26), "→  tu ícono", font=F(MONO, 32), fill=INK, anchor="lm")
    if v > 3.4:
        d.text((60, 1210), "también: README.md · motion_pictures.json · cast/", font=fit("también: README.md · motion_pictures.json · cast/", MONO, 30, W - 120), fill=GREY)
        d.text((60, 1260), "y el título «æ://motion_pictures · molt.photos»", font=fit("y el título «æ://motion_pictures · molt.photos»", MONO, 30, W - 120), fill=GREY)
    if v > 3.8:
        button(d, 60, 1350, "Edit this file", 32); d.text((400, 1382), "→", font=F(MONO, 40), fill=INK, anchor="lm"); button(d, 450, 1350, "Commit changes", 32, hot=True)
        label(d, W // 2, 1560, "WÆTZ Y ASIMOV SON DEL INSTITUTO: PON LOS TUYOS", CREAM, 40)
    return im

# ----- 4 · paso 4: tu película → carpeta + manifiesto; índice, cartelera, sw.js -----
def scene4(t):
    im, d = base(4, "Copia una carpeta de films/ como molde · manifest.json formato ae.motion_picture/0.1 · sw.js: const V = 'molt-…' · " + REPO_SRC); v7, v8 = on(t, 7), on(t, 8)
    step_tag(d, 4, "TU PELÍCULA")
    tree = ("films/", "  tu-pelicula-es/", "    video.mp4", "    poster.jpg", "    captions.es.vtt", "    captions.en.vtt", "    manifest.json", "    index.html")
    for i, ln in enumerate(tree):
        at = 0.2 + 0.32 * i
        if v7 > at:
            hot = ln.strip() == "manifest.json"
            d.text((80, 390 + 58 * i), ln, font=F(MONO, 38), fill=GREEN if i == 1 else (BLUE if hot else INK))
    if v7 > 2.6:
        d.text((620, 620), "copia la carpeta", font=F(MONO, 28), fill=GREY); d.text((620, 660), "de una película", font=F(MONO, 28), fill=GREY)
        d.text((620, 700), "y edítala", font=F(MONO, 28), fill=GREY)
        button(d, 620, 760, "Add file ▾", 28); button(d, 620, 850, "Upload files", 28, hot=True)
    if v8 > -0.1:
        y0 = 920
        items = (("motion_pictures.json", '"films": [ { "slug": "tu-pelicula-es", … } ]', 0.0),
                 ("index.html", "cartelera: una tarjeta más", 1.3),
                 ("sw.js", "const V = 'molt-…'  → cámbiala", 2.6))
        for i, (fn, snip, at) in enumerate(items):
            if v8 > at:
                y = y0 + 190 * i
                d.rectangle((60, y, W - 60, y + 160), fill=PAPER2, outline=INK, width=3)
                d.rectangle((60, y, 84, y + 160), fill=[YEL, BLUE, GREEN][i])
                d.text((110, y + 26), fn, font=F(COND, 64), fill=INK)
                d.text((110, y + 104), snip, font=fit(snip, MONO, 30, W - 200), fill=BLUE)
    if v8 > 3.4: d.text((60, 1520), "si borras películas, quítalas también de SHELL en sw.js", font=fit("si borras películas, quítalas también de SHELL en sw.js", MONO, 28, W - 120), fill=GREY)
    return im

# ----- 5 · honestidad: video fuera del repo; build.py no es portátil -----
def scene5(t):
    im, d = base(5, "tools/build.py y tools/film_*.py usan rutas /workspace/… del taller del Instituto: en un fork no corren tal cual · " + REPO_SRC); v9, v10 = on(t, 9), on(t, 10)
    header(d, "LO QUE HAY Y LO QUE NO", "LA VERDAD", size=220)
    if v9 > -0.1:
        k = ease((v9 + 0.1) / 0.6)
        d.rectangle((60, 560, 480, 820), outline=INK, width=5, fill=PAPER2)
        d.text((270, 640), "TUS", font=F(COND, 80), fill=INK, anchor="mm"); d.text((270, 720), "HERRAMIENTAS", font=F(COND, 60), fill=INK, anchor="mm")
        d.text((270, 790), "→ video.mp4", font=F(MONO, 28), fill=BLUE, anchor="mm")
        pen(d, resample([(490, 690), (590, 690)], step=3, seed=2, wob=0.5), k, 7, BLUE, tip=False)
        d.polygon([(600, 690), (575, 675), (575, 705)], fill=BLUE)
        if v9 > 1.6:
            d.rectangle((620, 560, W - 60, 820), outline=INK, width=5, fill=OPEN_C)
            d.text(((620 + W - 60) / 2, 650), "LA SALA", font=F(COND, 80), fill=INK, anchor="mm")
            d.text(((620 + W - 60) / 2, 740), "lo publica", font=F(MONO, 32), fill=GREEN, anchor="mm")
        if v9 > 2.4: d.text((60, 880), "el repo no renderiza videos: los publica", font=fit("el repo no renderiza videos: los publica", MONO, 30, W - 120), fill=GREY)
    if v10 > -0.1:
        y = 990
        d.rectangle((60, y, W - 60, y + 360), outline=INK, width=4, fill=PAPER2)
        d.text((100, y + 40), "$ python3 tools/build.py", font=F(MONO, 34), fill=INK)
        if v10 > 0.8:
            d.text((100, y + 110), "FileNotFoundError:", font=F(MONO, 32), fill=RED)
            d.text((100, y + 160), "/workspace/work/film/…", font=F(MONO, 32), fill=RED)
            d.text((100, y + 230), "rutas del taller del Instituto", font=F(MONO, 28), fill=GREY)
        if v10 > 0.9:
            ov = Image.new("RGBA", (220, 100), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
            od.rectangle((4, 4, 216, 96), outline=RED + (255,), width=6); od.text((110, 50), "OJO", font=F(COND, 64), fill=RED + (255,), anchor="mm")
            im.alpha_composite(ov.rotate(-8, expand=True, resample=Image.BICUBIC), (760, y - 70))
    if v10 > 3.0: label(d, W // 2, 1500, "POR AHORA: EDITA A MANO EN GITHUB", YEL, 54)
    return im

# ----- 6 · tu final, crédito, licencias → tu nombre -----
def scene6(t):
    im, d = base(6, "LICENSE (GPL-3.0) · LICENSE-FILMS.txt (CC BY-SA 4.0: las 3 primeras) · las 7 recientes CC BY 4.0, ver el manifest.json de cada una · æ dude CC BY 4.0, Lutheran Institute"); v11, v12 = on(t, 11), on(t, 12)
    header(d, "EL FINAL Y EL CRÉDITO", "TU FIRMA", size=220)
    if v11 > -0.1:
        d.text((250, 690), "æ", font=F(SANSB, 260), fill=INK, anchor="mm")
        d.text((250, 860), "æ dude = firma", font=F(MONO, 28), fill=GREY, anchor="mm"); d.text((250, 900), "del Instituto", font=F(MONO, 28), fill=GREY, anchor="mm")
        if v11 > 1.4:
            d.line((120, 560, 380, 820), fill=RED, width=8)
            pen(d, resample([(520, 700), (640, 700)], step=3, seed=4, wob=0.5), ease((v11 - 1.4) / 0.4), 6, BLUE, tip=False)
            for x in range(680, 990, 30): d.line((x, 560, x + 15, 560), fill=INK, width=4); d.line((x, 830, x + 15, 830), fill=INK, width=4)
            for y in range(560, 830, 30): d.line((680, y, 680, y + 15), fill=INK, width=4); d.line((990, y, 990, y + 15), fill=INK, width=4)
            d.text((835, 695), "TU FINAL", font=F(COND, 72), fill=GREEN, anchor="mm")
    if v11 > 3.3:
        rows = [("7 películas recientes", "CC BY 4.0", "crédito"), ("3 primeras", "CC BY-SA 4.0", "crédito + misma lic."), ("código", "GPL-3.0", "deja LICENSE")]
        n = int(min(3, (v11 - 3.3) / 0.5 + 1))
        table(d, 60, 970, ["si reutilizas", "licencia", "qué haces"], rows, [340, 290, 330], rh=70, n=n, size=28)
    if v12 > -0.1:
        y = 1300
        for i, w_ in enumerate(("TU NOMBRE.", "TU SALA.", "TUS PELÍCULAS.")):
            if v12 > 0.65 * i:
                big(d, 60, y + 120 * i, w_, 120, [INK, BLUE, GREEN][i])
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
    d.text((W // 2, 330), "No empieces de cero: tu propia sala · Yæl Méndez", font=fit("No empieces de cero: tu propia sala · Yæl Méndez", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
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
