"""¿Cómo aprender computación en 2027? · aprender-computacion-2027-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence on cream.
Yael's pedagogy (2026-12-28): one difficult passage = one difficult operation (inspect a .æ, fix one invalid manifest, rerun the test,
teach someone else), rest, next passage. Terminal output is real: osw_pkg.py inspect on pasaje.æ (LutheranInstitute/osw-package rev 5270b6b).
Derived from tools/film_iaamano.py (itself from film_luxar.py). Words: Yael Méndez, 2026-12-28 (voseo kept). Usage: film_iaamano.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/aprender-computacion-2027-es")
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
LEAD, GAP, TAIL = 0.1, 0.2, 0.15
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 3.7; XF = 0.35; L13_IN_NEON = 0.55; OSO_XF = 0.6; OSO_HOLD = 2.6
SCENE_TAIL = {1: 0.25, 5: 0.3, 7: 0.4, 8: 0.3, 12: 0.6}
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
    d.text((60, H - 70), "#opensourceware", font=F(MONO, 26), fill=INK, anchor="ls")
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


# ---------- ¿Cómo aprender computación en 2027? · scenes ----------
P = D / "pasaje"
BAD = json.load(open(P / "bad.json")); OK = json.load(open(P / "ok.json"))
assert BAD["valid"] is False and OK["valid"] is True and OK["executed"] is False
assert BAD["errors"][0] == "files[].bytes must be a non-negative integer: policy/publication.md"
OSW = "github.com/LutheranInstitute/osw-package · osw_pkg.py rev 5270b6b · salida real 2026-12-28"
YAEL = "palabras de Yael Méndez · 2026-12-28"
SPACE = "taller æ.store · huggingface.co/spaces/CommandPrompt/ae-package · captura 2026-12-28"
SAGE = (214, 240, 220); ROSE = (250, 214, 208); DARK = (22, 22, 24)
SERIF_R = "/workspace/work/oso/fonts/f2.ttf"; SERIF_B = "/workspace/work/oso/fonts/f3.ttf"; SERIF_I = "/workspace/work/oso/fonts/f1.ttf"
GBG = (14, 14, 12); GOLD = (232, 181, 58); GCREAM = (236, 226, 204)

def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)

def term(d, y0, rows, reveal, x0=60, x1=W - 60, size=30, lh=50, title="terminal"):
    h = 70 + lh * len(rows) + 30
    d.rectangle((x0, y0, x1, y0 + h), fill=DARK, outline=INK, width=4)
    for k, c in enumerate((RED, YEL, GRN)): d.ellipse((x0 + 22 + 30 * k, y0 + 20, x0 + 40 + 30 * k, y0 + 38), fill=c)
    d.text((x1 - 22, y0 + 29), title, font=F(MONO, 22), fill=(150, 150, 150), anchor="rm")
    left = reveal
    for i, (txt, col) in enumerate(rows):
        if left <= 0: break
        s = txt[:int(left)]; left -= max(1, len(txt))
        d.text((x0 + 26, y0 + 72 + lh * i), s, font=fit(txt, MONO, size, x1 - x0 - 50, 16), fill=col)
    return y0 + h
TC = LINE; TG = (90, 230, 140); TR = (255, 120, 100); TD = (150, 150, 150)

def face(cx, cy, s, flip, seed):
    pts = [(0, -1.2), (0.55, -1.15), (0.85, -0.7), (0.9, -0.2), (1.15, 0.05), (0.9, 0.2), (0.92, 0.45), (0.8, 0.6), (0.85, 0.75),
           (0.55, 1.0), (0.2, 1.05), (0.2, 1.5), (-0.6, 1.5), (-0.7, 0.6), (-0.9, 0.0), (-0.7, -0.9), (0, -1.2)]
    f = -1 if flip else 1
    return resample([(cx + f * x * s, cy + y * s) for x, y in pts], step=3, seed=seed, wob=2.0)

def step_head(d, n, verb, rest, color):
    """big step number + voseo verb, condensed uppercase"""
    d.rectangle((60, 170, 84, 400), fill=color)
    d.text((110, 160), str(n), font=F(COND, 250), fill=INK)
    big(d, 260, 175, verb, 150, maxw=W - 320)
    big(d, 262, 330, rest, 66, BLUE, maxw=W - 322)
    d.line((60, 430, W - 60, 430), fill=INK, width=4)

# ---- the real Space capture (Playwright, 390 px @2x, Español) ----
@functools.lru_cache(None)
def space_img(w):
    im = Image.open(D / "cap/es_sample_full.png").convert("RGB")
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def phone(im, ysrc, x, y, w, h):
    """paste a window of the capture (ysrc in capture px, 780-wide) into a line-drawn phone; returns scale"""
    s = w / 780; src = space_img(w); y0 = int(ysrc * s)
    win = src.crop((0, y0, w, y0 + h))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), 34, fill=255)
    im.paste(win, (x, y), m)
    d = ImageDraw.Draw(im); d.rounded_rectangle((x - 16, y - 16, x + w + 16, y + h + 16), 48, outline=INK, width=6)
    return s
def ring(d, cx, cy, rx, ry, frac, seed, color=YEL, width=7):
    pen(d, resample(arc(cx, cy, rx, 200, 200 - 350, 90, ry), step=3, seed=seed, wob=2.0), frac, width, color)

# 0 · title
def scene0(t):
    im, d = base(0, YAEL); p = pnt(t, 0)
    d.text((60, 150), ">_ æ://motion_pictures/aprender-computacion-2027-es", font=fit(">_ æ://motion_pictures/aprender-computacion-2027-es", MONO, 30, W - 120), fill=BLUE)
    a = ease(p / 0.4)
    if a > 0:
        big(d, 54, 260, "¿CÓMO APRENDER", 200)
        big(d, 54, 480, "COMPUTACIÓN", 200)
        big(d, 54, 700, "EN 2027?", 260, BLUE)
        d.line((60, 1000, 60 + (W - 120) * a, 1000), fill=INK, width=4)
    # one continuous line: a prompt that turns into a speech bubble
    bub = [(140, 1500), (140, 1240), (940, 1240), (940, 1500), (420, 1500), (300, 1620), (320, 1500), (140, 1500)]
    pen(d, resample(bub, step=3, seed=11, wob=2.2), ease((p - 0.5) / 1.6), 6)
    if p > 1.9: d.text((190, 1370), ">_ quiero…", font=F(MONO, 76), fill=INK, anchor="lm")
    if p > 2.3 and int(p * 2) % 2 == 0: d.rectangle((640, 1335, 676, 1405), fill=BLUE)
    return im

# 1 · not memorizing commands: an intention in your own language
CMDS = ["chmod 755 deploy.sh", "grep -rn TODO .", "git rebase -i HEAD~3", "tar -xzvf pkg.tgz"]
def scene1(t):
    im, d = base(1, YAEL); v = on(t, 2)
    header(d, "NO EMPEZAMOS", "MEMORIZANDO COMANDOS", size=150)
    for j, c in enumerate(CMDS):
        if v > 0.15 * j:
            y = 520 + 92 * j
            d.text((80, y), "$ " + c, font=F(MONO, 50), fill=GREY)
            pen(d, resample([(70, y + 32), (80 + d.textlength("$ " + c, font=F(MONO, 50)) + 10, y + 26)], step=3, seed=20 + j, wob=1.2),
                ease((v - 0.9 - 0.12 * j) / 0.3), 7, RED, tip=False)
    if v > 2.5:
        k = ease((v - 2.5) / 0.4)
        d.text((60, 960), "EMPEZAMOS CON", font=F(MONO, 38), fill=BLUE)
        big(d, 54, 1010, "UNA INTENCIÓN", 170)
        bub = [(80, 1260), (80, 1440), (300, 1440), (250, 1530), (400, 1440), (1000, 1440), (1000, 1260), (80, 1260)]
        pen(d, resample(bub, step=3, seed=27, wob=1.8), k, 5)
        if v > 2.9: d.text((120, 1350), "«quiero cambiar una cosa pequeña»", font=fit("«quiero cambiar una cosa pequeña»", COND, 70, 840), fill=INK, anchor="lm")
    if v > 3.9:
        for j, (lab, c) in enumerate((("ESPAÑOL", YEL), ("ENGLISH", SAGE), ("PORTUGUÊS", (200, 220, 250)))):
            if v > 3.9 + 0.2 * j: label(d, 230 + 310 * j, 1640, lab, c, 46)
    return im

# 2 · 1. duplicate a Space (real capture of the taller)
def scene2(t):
    im, d = base(2, SPACE); v = on(t, 3)
    step_head(d, 1, "DUPLICÁ", "UN SPACE EN HUGGING FACE", YEL)
    pw, ph = 720, 1000; x, y = (W - pw) // 2, 520
    ys = 0 + (3420 - 0) * ease((v - 0.5) / 1.3)          # pan: top of the Space → «Haz tu propia copia»
    s = phone(im, ys, x, y, pw, ph); d = ImageDraw.Draw(im)
    if v > 1.9:
        cy = y + (3927 - ys) * s; ring(d, x + 320 * s, cy, 330 * s, 34, ease((v - 1.9) / 0.6), 33)
    label(d, 540, 1600, "TALLER · æ.store", YEL, 50)
    d.text((540, 1680), "huggingface.co/spaces/CommandPrompt/ae-package", font=fit("huggingface.co/spaces/CommandPrompt/ae-package", MONO, 30, W - 140), fill=INK, anchor="mm")
    return im

# 3 · 2. fork its code
def scene3(t):
    im, d = base(3, "enlace «Hacer fork en GitHub» del taller → github.com/LutheranInstitute/osw-package/fork"); v = on(t, 4)
    step_head(d, 2, "FORKEÁ", "SU CÓDIGO EN GITHUB", BLUE)
    pw, ph = 720, 330; x, y = (W - pw) // 2, 500
    s = phone(im, 3870, x, y, pw, ph); d = ImageDraw.Draw(im)
    ring(d, x + 209 * s, y + (4065 - 3870) * s, 215 * s, 36, ease((v - 0.2) / 0.5), 34)
    # fork diagram in one line
    ox, oy = 540, 1000
    if v > 0.6:
        label(d, ox, oy, "LutheranInstitute/osw-package", PAPER2, 40, font=MONO)
        pen(d, resample([(ox, oy + 50), (ox, oy + 140), (300, oy + 260), (300, oy + 330)], step=3, seed=35, wob=1.5), ease((v - 0.9) / 0.6), 6, INK)
        pen(d, resample([(ox, oy + 140), (780, oy + 260), (780, oy + 330)], step=3, seed=36, wob=1.5), ease((v - 0.9) / 0.6), 6, BLUE)
    if v > 1.5:
        label(d, 300, oy + 390, "original intacto", PAPER2, 42)
        label(d, 780, oy + 390, "tu copia", YEL, 52)
    if v > 2.0: d.text((540, 1560), "el original queda intacto", font=F(MONO, 36), fill=GREY, anchor="mm")
    return im

# 4 · 3. talk with a language model about one small change (illustrative)
def scene4(t):
    im, d = base(4, YAEL + " · diálogo ilustrativo"); v = on(t, 5)
    step_head(d, 3, "CONVERSÁ", "CON UN MODELO DE LENGUAJE", GRN)
    if v > 0.3:
        d.rounded_rectangle((200, 520, W - 60, 760), 34, fill=(255, 241, 196), outline=INK, width=4)
        d.text((240, 560), "vos", font=F(MONO, 28), fill=BLUE)
        d.text((240, 640), "«bytes» tiene que ser", font=F(COND, 70), fill=INK, anchor="lm")
        d.text((240, 714), "un número, no un texto.", font=F(COND, 70), fill=INK, anchor="lm")
    if v > 1.5:
        d.rounded_rectangle((60, 820, W - 200, 1120), 34, fill=PAPER2, outline=INK, width=4)
        d.text((100, 860), "modelo · propone", font=F(MONO, 28), fill=BLUE)
        d.text((100, 940), "Cambio pequeño: una línea.", font=F(COND, 70), fill=INK, anchor="lm")
        d.text((100, 1050), '"bytes": "30"  →  30', font=F(MONO, 58), fill=INK, anchor="lm")
    if v > 2.6:
        big(d, 540, 1330, "UN CAMBIO PEQUEÑO", 120, anchor="mm")
        pen(d, resample([(170, 1410), (W - 170, 1410)], step=3, seed=44, wob=1.2), ease((v - 2.6) / 0.5), 6, YEL, tip=False)
    return im

# 5 · 4. inspect what it proposes before running it (real pasaje from iaamano-es)
def scene5(t):
    im, d = base(5, OSW); v = on(t, 6)
    step_head(d, 4, "INSPECCIONÁ", "ANTES DE EJECUTAR", RED)
    e0 = BAD["errors"][0].split(": ")[0]
    rows = [("$ python3 osw_pkg.py inspect pasaje.æ", TC), ('"valid": false,', TR), ('  "' + e0 + '"', TR), ('"executed": false', TD)]
    term(d, 490, rows, (v + 0.2) * 85, size=32, lh=58, title="antes")
    if v > 1.4:
        d.rectangle((60, 930, W - 60, 1030), fill=ROSE, outline=INK, width=3)
        d.text((90, 980), '-   "bytes": "30",', font=F(MONO, 46), fill=RED, anchor="lm")
        d.rectangle((60, 1040, W - 60, 1140), fill=SAGE, outline=INK, width=3)
        d.text((90, 1090), '+   "bytes": 30,', font=F(MONO, 46), fill=GREEN, anchor="lm")
    if v > 2.2:
        rows2 = [("$ python3 osw_pkg.py inspect pasaje.æ", TC), ('"valid": true,', TG), ('"executed": false', TD)]
        term(d, 1180, rows2, (v - 2.2) * 120, size=32, lh=58, title="después")
    if v > 3.0: label(d, 540, 1640, "INSPECCIONAR ≠ EJECUTAR", YEL, 54)
    return im

# 6 · 5. teach someone else
def scene6(t):
    im, d = base(6, YAEL); v = on(t, 7); p = pnt(t, 6)
    step_head(d, 5, "ENSEÑÁ", "A OTRA PERSONA", INK)
    pen(d, face(280, 1260, 170, False, 51), ease(p / 0.7), 6)
    pen(d, face(800, 1260, 170, True, 52), ease((p - 0.2) / 0.7), 6)
    for (x, y) in ((360, 1180), (720, 1180)):
        if p > 0.7: d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=INK)
    if v > 0.4:
        d.rounded_rectangle((70, 520, W - 70, 840), 30, fill=CREAM, outline=INK, width=4)
        d.polygon([(330, 838), (420, 838), (360, 950)], fill=INK)
        d.text((110, 610), "lo que ya podés", font=F(COND, 92), fill=INK, anchor="lm")
        d.text((110, 735), "hacer por tu cuenta", font=F(COND, 92), fill=BLUE, anchor="lm")
    if v > 2.4:
        pen(d, resample([(880, 990), (920, 1040), (1010, 930)], step=3, seed=53, wob=1.0), ease((v - 2.4) / 0.4), 8, GREEN, tip=False)
    return im

# ---- OSW gold: Yael's poster as a still, Spanish headline on top ----
@functools.lru_cache(None)
def poster_gold():
    im = Image.open("/workspace/brand/osw-gold/teach-them-early.png").convert("RGB")
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    c = Image.new("RGB", (W, H), GBG); c.paste(im, (0, (H - im.height) // 2))
    d = ImageDraw.Draw(c)
    d.rectangle((90, 14, W - 90, 186), fill=GBG)          # cover the English headline only (corner crosshairs stay)
    d.text((540, 70), "Enseñar temprano", font=F(SERIF_B, 84), fill=GCREAM, anchor="mm")
    d.text((540, 152), "lo que aprendimos tarde.", font=F(SERIF_B, 84), fill=GCREAM, anchor="mm")
    return c
def gold_chrome(d, k, src):
    d.text((60, H - 40), "#opensourceware", font=F(MONO, 24), fill=GCREAM, anchor="ls")
    d.text((W - 60, H - 40), f"{k + 1:02d}/{NSC + 1:02d}", font=F(MONO, 24), fill=GOLD, anchor="rs")
def scene7(t):
    p = pnt(t, 7); dur = SCENES[7][1] - SCENES[7][0]
    z = 1.0 + 0.04 * p / dur
    im = poster_gold(); im = im.resize((round(W * z), round(H * z)), Image.LANCZOS)
    ox = (im.width - W) // 2; oy = int((im.height - H) * 0.5)
    im = im.crop((ox, oy, ox + W, oy + H)).convert("RGBA")
    return im

# 8 · gold line: legado → copia → prueba → enseñanza · not from zero, a head start
def gold_paper():
    im = Image.new("RGB", (W, H), GBG); d = ImageDraw.Draw(im)
    d.rectangle((24, 24, W - 24, H - 24), outline=(70, 66, 56), width=1)
    for (x, y) in ((44, 44), (W - 44, 44), (44, H - 44), (W - 44, H - 44)):
        d.ellipse((x - 10, y - 10, x + 10, y + 10), outline=(120, 112, 92), width=1); d.line((x - 16, y, x + 16, y), fill=(120, 112, 92)); d.line((x, y - 16, x, y + 16), fill=(120, 112, 92))
    d.ellipse((90, 300, W - 90, 1200), outline=(48, 46, 40), width=1)
    d.line((540, 240, 540, 1260), fill=(40, 38, 34)); d.line((60, 750, W - 60, 750), fill=(40, 38, 34))
    return im.convert("RGBA")
STAIR = [(90, 1180), (220, 1180), (220, 1060), (360, 1060), (360, 940), (500, 940), (500, 820), (640, 820), (640, 700), (780, 700), (780, 580), (960, 580)]
def scene8(t):
    im = gold_paper(); d = ImageDraw.Draw(im); v = on(t, 9); p = pnt(t, 8)
    d.text((540, 150), "No para que los principiantes", font=F(SERIF_R, 62), fill=GCREAM, anchor="mm")
    d.text((540, 230), "empiecen de cero,", font=F(SERIF_R, 62), fill=GCREAM, anchor="mm")
    # one gold line climbs: shoulders of giants, ending at a key
    pen(d, resample(STAIR, step=3, seed=81, wob=2.0), ease(p / 1.6), 6, GOLD, tip=False)
    for j, (x, y) in enumerate(STAIR[1:-1:2]):
        if p > 0.25 + 0.22 * j:
            r = 18 + 3 * (5 - j)
            pen(d, resample(arc(x + 60, y - r - 6, r, 270, -90, 40), step=3, seed=90 + j, wob=1.0), ease((p - 0.25 - 0.22 * j) / 0.3), 4, GOLD, tip=False)
    if p > 1.7:   # key on the top step
        kx, ky = 990, 520
        d.ellipse((kx - 22, ky - 22, kx + 22, ky + 22), outline=GOLD, width=5); d.line((kx, ky + 22, kx, ky + 80), fill=GOLD, width=5)
        d.line((kx, ky + 60, kx + 18, ky + 60), fill=GOLD, width=5); d.line((kx, ky + 76, kx + 14, ky + 76), fill=GOLD, width=5)
    # pipe timeline
    y0 = 1380; xs = [175, 410, 650, 890]; labs = ["legado", "copia", "prueba", "enseñanza"]
    pipe = resample([(90, y0 - 50), (W - 90, y0 - 50)] + arc(W - 90, y0, 50, 90, -90, 30) + [(90, y0 + 50)] + arc(90, y0, 50, 270, 90, 30), step=3, seed=84, wob=1.2)
    pen(d, pipe, ease((p - 0.4) / 1.4), 4, GOLD, tip=False)
    for j, (x, lab) in enumerate(zip(xs, labs)):
        if p > 1.0 + 0.3 * j:
            d.ellipse((x - 12, y0 - 62, x + 12, y0 - 38), outline=GOLD, width=4, fill=GOLD if p > 2.4 else GBG)
            fl = F(SERIF_I, 44); d.text((x, y0 + 8), lab, font=fl, fill=GCREAM, anchor="mm")
            if j < 3:
                r = x + d.textlength(lab, font=fl) / 2; l = xs[j + 1] - d.textlength(labs[j + 1], font=fl) / 2
                d.text(((r + l) / 2, y0 + 8), "→", font=F(SANSB, 28), fill=GCREAM, anchor="mm")
    if v > 2.0:
        a = ease((v - 2.0) / 0.5)
        col = tuple(int(GBG[i] + (GOLD[i] - GBG[i]) * a) for i in range(3))
        d.text((540, 1640), "sino para darles ventaja.", font=F(SERIF_B, 80), fill=col, anchor="mm")
    d.text((540, 1760), "Human://sourceware · æ:///", font=F(SERIF_R, 36), fill=(170, 160, 140), anchor="mm")
    gold_chrome(d, 8, None)
    return im

# 9 · 15 minutes, one difficulty at a time
def scene9(t):
    im, d = base(9, YAEL); v = on(t, 10)
    header(d, "CADA PRÁCTICA DURA", "15 MINUTOS", size=250)
    cx, cy, r = 540, 1080, 300
    pen(d, resample(arc(cx, cy, r, 90, 90 - 360, 120), step=3, seed=91, wob=1.6), ease(v / 0.8), 6)
    if v > 0.6:
        k = ease((v - 0.6) / 1.0)
        d.pieslice((cx - r + 14, cy - r + 14, cx + r - 14, cy + r - 14), -90, -90 + 90 * k, fill=YEL)
        for m in range(12):
            a = math.radians(90 - 30 * m); d.line((cx + (r - 30) * math.cos(a), cy - (r - 30) * math.sin(a), cx + (r - 8) * math.cos(a), cy - (r - 8) * math.sin(a)), fill=INK, width=4)
        d.line((cx, cy, cx + (r - 70) * math.cos(math.radians(90 - 90 * k)), cy - (r - 70) * math.sin(math.radians(90 - 90 * k))), fill=INK, width=7)
    if v > 1.8: big(d, 540, 1520, "UNA DIFICULTAD A LA VEZ", 110, BLUE, anchor="mm")
    return im

# 10 · from 3 to 103 years, ES · EN · PT (the taller's own language selector)
def scene10(t):
    im, d = base(10, YAEL + " · selector EN / ES / PT del taller"); v = on(t, 11); p = pnt(t, 10)
    d.text((60, 160), "DE", font=F(MONO, 40), fill=BLUE)
    if p > 0.0: big(d, 54, 210, "3 A 103", 330)
    if p > 0.4: big(d, 60, 560, "AÑOS", 150, BLUE)
    # three one-line profiles, small to tall
    for j, (x, s) in enumerate(((210, 70), (520, 105), (850, 140))):
        pen(d, face(x, 1000 - s * 0.3, s, False, 100 + j), ease((p - 0.3 - 0.25 * j) / 0.7), 5)
    for j, (lab, c) in enumerate((("ESPAÑOL", YEL), ("INGLÉS", SAGE), ("PORTUGUÊS", (200, 220, 250)))):
        if v > 1.6 + 0.35 * j: label(d, 540, 1300 + 120 * j, lab, c, 70)
    return im

# 11 · Vos · Tus archivos · Tus asistentes → check, keep, teach
def scene11(t):
    im, d = base(11, YAEL); v = on(t, 12)
    d.text((60, 160), ">_ HUMAN://ROOT", font=F(MONO, 30), fill=BLUE)
    for j, (w, c) in enumerate((("VOS", INK), ("TUS ARCHIVOS", BLUE), ("TUS ASISTENTES", BLUE))):
        if v > -0.1 + 0.2 * j: big(d, 54, 220 + 150 * j, w, 140, c)
    d.line((60, 700, W - 60, 700), fill=INK, width=4)
    if v > 0.4:
        label(d, 230, 820, "INTENCIÓN", YEL, 60)
        pen(d, resample([(390, 820), (560, 820)], step=3, seed=111, wob=1.0), ease((v - 0.6) / 0.5), 6, INK, tip=False)
        if v > 1.1: d.polygon([(560, 800), (600, 820), (560, 840)], fill=INK)
        if v > 1.2: label(d, 820, 820, "ALGO REAL", PAPER2, 60)
    for j, w in enumerate(("COMPROBAR", "CONSERVAR", "ENSEÑAR")):
        if v > 2.4 + 0.55 * j:
            y = 1010 + 170 * j
            d.rectangle((90, y, 170, y + 80), outline=INK, width=5)
            pen(d, resample([(105, y + 40), (128, y + 66), (160, y + 12)], step=2, seed=120 + j, wob=0.8), ease((v - 2.4 - 0.55 * j) / 0.3), 8, GREEN, tip=False)
            big(d, 210, y + 40, w, 110, anchor="lm")
    return im

# 12 · close: shared intelligence, human authority + credits
def scene12(t):
    im, d = base(12, "Película CC BY 4.0 · código GPL-3.0-or-later · approved_by_principal: false"); v = on(t, 13)
    if v > -0.1: big(d, 54, 200, "INTELIGENCIA", 190)
    if v > 0.2: big(d, 54, 400, "COMPARTIDA.", 190, BLUE)
    if v > 1.0: big(d, 54, 640, "AUTORIDAD", 190)
    if v > 1.2: big(d, 54, 840, "HUMANA.", 190, BLUE)
    if v > 1.4: pen(d, resample([(60, 1080), (W - 60, 1080)], step=3, seed=131, wob=1.0), ease((v - 1.4) / 0.6), 5, INK, tip=False)
    cr = [("palabras", "Yael Méndez · 2026-12-28"), ("taller", "æ.store · CommandPrompt/ae-package"), ("pasaje", "osw-package · osw_pkg.py"),
          ("voces", "wætz M2 +2.0 · Asimov F2 −1.5"), ("póster", "«Teach them early» · Yael Méndez"), ("película", "Yæl Méndez · CC BY 4.0")]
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
    d.text((W // 2, 110), "¿CÓMO APRENDER COMPUTACIÓN EN 2027?", font=fit("¿CÓMO APRENDER COMPUTACIÓN EN 2027?", COND, 140, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 200, W - 140, 200), fill=LINE + (255,), width=3)
    d.text((W // 2, 252), "Inteligencia compartida. Autoridad humana.", font=fit("Inteligencia compartida. Autoridad humana.", MONO, 36, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 318), "palabras de Yæl Méndez · #opensourceware", font=fit("palabras de Yæl Méndez · #opensourceware", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
    im.save(D / "card.png")

def finale():
    """æ dude Picasso draw → fade → neon (with hum) → crossfade → Biblia del Oso final card (L://, #opensourceware)."""
    card_png()
    subprocess.run(["python3", str(D / "oso_card.py"), "#opensourceware", str(D / "card_oso.png")], check=True)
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
