"""Conectados · Instituto Luterano · conectados-instituto-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence on cream + one OSW gold beat.
Purpose (Yael, 2026-12-28): Institute students linked to ALL the Institute's profiles and servers, up to date. A film can't hold links, so it points
to ONE address: lutheraninstitute.github.io/conectados (QR on screen). Channels from channels.py (verified 2026-12-28). Voseo as in Yael's posts.
Derived from tools/film_aprender.py. Usage: film_conectados.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/conectados-instituto-es")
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
SCENE_LINES = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12]]
LEAD, GAP, TAIL = 0.15, 0.2, 0.25
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 3.7; XF = 0.35; L13_IN_NEON = 0.55; OSO_XF = 0.6; OSO_HOLD = 2.6
SCENE_TAIL = {0: 0.3, 1: 0.4, 2: 0.35, 4: 0.6, 5: 0.4, 6: 0.9, 9: 0.6, 10: 1.6, 11: 0.6}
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
    d.text((60, H - 70), "#InstitutoLuterano", font=F(MONO, 26), fill=INK, anchor="ls")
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



# ---------- Conectados · scenes ----------
import qrcode
sys.path.insert(0, str(D)); from channels_conectados import URL as LURL, SHORT as LSHORT
SRC = "canales verificados 2026-12-28 · " + LSHORT
SAGE = (214, 240, 220); ROSE = (250, 214, 208); DARK = (22, 22, 24); SKY = (200, 220, 250)
SERIF_R = "/workspace/work/oso/fonts/f2.ttf"; SERIF_B = "/workspace/work/oso/fonts/f3.ttf"; SERIF_I = "/workspace/work/oso/fonts/f1.ttf"
GBG = (14, 14, 12); GOLD = (232, 181, 58); GCREAM = (236, 226, 204)

def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)

@functools.lru_cache(None)
def qr_img(px):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=1, border=2); q.add_data(LURL); q.make(fit=True)
    m = q.get_matrix(); n = len(m); s = px // n
    im = Image.new("RGB", (n * s, n * s), (255, 255, 255)); d = ImageDraw.Draw(im)
    for y, row in enumerate(m):
        for x, v in enumerate(row):
            if v: d.rectangle((x * s, y * s, x * s + s - 1, y * s + s - 1), fill=INK)
    return im

def card(d, x, y, w, h, title, sub, bg, a=1.0, tsize=66, ssize=30, dashed=False):
    if a <= 0: return
    dy = int(30 * (1 - ease(a)))
    if dashed:
        for xx in range(x, x + w, 28): d.line((xx, y + dy, min(xx + 16, x + w), y + dy), fill=GREY, width=3); d.line((xx, y + h + dy, min(xx + 16, x + w), y + h + dy), fill=GREY, width=3)
        for yy in range(y, y + h, 28): d.line((x, yy + dy, x, min(yy + 16, y + h) + dy), fill=GREY, width=3); d.line((x + w, yy + dy, x + w, min(yy + 16, y + h) + dy), fill=GREY, width=3)
    else:
        d.rectangle((x + 8, y + 8 + dy, x + w + 8, y + h + 8 + dy), fill=INK)
        d.rectangle((x, y + dy, x + w, y + h + dy), fill=bg, outline=INK, width=4)
    d.text((x + 30, y + 22 + dy), title, font=fit(title, COND, tsize, w - 60), fill=GREY if dashed else INK)
    if sub: d.text((x + 32, y + h - 22 + dy), sub, font=fit(sub, MONO, ssize, w - 60, 16), fill=GREY if dashed else BLUE, anchor="ls")

def connect(d, pts, frac, seed, color=INK, width=5):
    pen(d, resample(pts, step=3, seed=seed, wob=1.6), frac, width, color, tip=False)

# 0 · title: CONECTADOS, one line linking dots
DOTS = [(120, 1250), (300, 1150), (470, 1330), (640, 1180), (800, 1360), (960, 1220)]
def scene0(t):
    im, d = base(0, SRC); p = pnt(t, 0); v = on(t, 1)
    d.text((60, 150), ">_ æ://motion_pictures/conectados-instituto-es", font=fit(">_ æ://motion_pictures/conectados-instituto-es", MONO, 30, W - 120), fill=BLUE)
    a = ease(p / 0.4)
    if a > 0:
        big(d, 54, 250, "CONEC", 330)
        big(d, 54, 560, "TADOS", 330, BLUE)
        d.line((60, 900, 60 + (W - 120) * a, 900), fill=INK, width=4)
    if v > 1.2: big(d, 60, 940, "SEGUÍ AL INSTITUTO", 92)
    if v > 2.0: d.text((62, 1050), "y no te pierdas nada", font=F(MONO, 44), fill=BLUE)
    path = []
    for (x0, y0), (x1, y1) in zip(DOTS, DOTS[1:]):
        path += [(x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12 - 60 * math.sin(math.pi * k / 12)) for k in range(12)]
    path.append(DOTS[-1])
    pen(d, resample(path, step=3, seed=5, wob=2.0), ease((p - 0.3) / 2.2), 6)
    cols = (YEL, BLUE, GRN, YEL, BLUE, GRN)
    for j, (x, y) in enumerate(DOTS):
        if p > 0.3 + 0.36 * j: d.ellipse((x - 22, y - 22, x + 22, y + 22), fill=cols[j], outline=INK, width=4)
    return im

# 1 · where are we: sede · Classroom · WhatsApp INSTITUTO
def scene1(t):
    im, d = base(1, SRC); v = on(t, 2)
    header(d, "NO TE PIERDAS NADA", "¿DÓNDE ESTAMOS?", size=200)
    items = [(1.1, "SEDE", "lutheraninstitute.github.io", YEL), (1.9, "CLASSROOM · DIPLOMADO", "Google Classroom · código fpbc3kw", SAGE), (2.8, "WHATSAPP · INSTITUTO", "canal de avisos del Instituto", SKY)]
    for j, (t0, a, b, c) in enumerate(items):
        card(d, 80 + 40 * j, 560 + 330 * j, 860, 230, a, b, c, ease((v - t0) / 0.35), 84, 32)
    return im

# 2 · code on GitHub, workshops on Hugging Face
def scene2(t):
    im, d = base(2, SRC); v = on(t, 3)
    header(d, "CÓDIGO Y", "TALLERES", size=230)
    card(d, 80, 560, 900, 250, "GITHUB", "github.com/LutheranInstitute", PAPER2, ease((v - 0.4) / 0.35), 110, 34)
    card(d, 80, 900, 900, 250, "HUGGING FACE", "huggingface.co/CommandPrompt · /Lutheran", YEL, ease((v - 1.9) / 0.35), 110, 30)
    card(d, 160, 1240, 820, 200, "TALLER æ.store", "probá un ejemplo · hacé tu copia", SAGE, ease((v - 2.6) / 0.35), 80, 30)
    return im

# 3 · the films, in our screening room
def scene3(t):
    im, d = base(3, SRC); v = on(t, 4); p = pnt(t, 3)
    header(d, "PELÍCULAS", "EN LA SALA", size=230)
    # one-line 9:16 screen with play triangle
    x0, y0, w, h = 330, 560, 420, 746
    scr = [(x0, y0), (x0 + w, y0), (x0 + w, y0 + h), (x0, y0 + h), (x0, y0)]
    pen(d, resample(scr, step=3, seed=31, wob=2.0), ease(p / 0.9), 6)
    for k in range(9):
        if p > 0.5: d.rectangle((x0 - 60, y0 + 20 + 82 * k, x0 - 24, y0 + 60 + 82 * k), outline=INK, width=3); d.rectangle((x0 + w + 24, y0 + 20 + 82 * k, x0 + w + 60, y0 + 60 + 82 * k), outline=INK, width=3)
    if p > 0.9:
        cx, cy = x0 + w // 2, y0 + h // 2; d.polygon([(cx - 60, cy - 80), (cx - 60, cy + 80), (cx + 80, cy)], fill=BLUE)
    if p > 1.2:
        label(d, 540, 1440, "æ://motion_pictures", YEL, 58, font=MONO)
        d.text((540, 1550), "lutheraninstitute.github.io/molt-photos", font=fit("lutheraninstitute.github.io/molt-photos", MONO, 34, W - 140), fill=INK, anchor="mm")
    return im

# 4 · and also: Discord, LinkedIn, YouTube, Tumblr, Substack (+ Discord servers coming)
CHIPS = [(0.0, "DISCORD · æ.store", SKY), (0.85, "LINKEDIN", PAPER2), (1.45, "YOUTUBE ×3", ROSE), (2.15, "TUMBLR ×2", SAGE), (2.85, "SUBSTACK", YEL)]
def scene4(t):
    im, d = base(4, SRC + " · Discord «pronto» = sin invitación todavía"); v = on(t, 5)
    header(d, "Y TAMBIÉN EN", "REDES Y DISCORD", size=170)
    for j, (t0, lab, c) in enumerate(CHIPS):
        card(d, 80 + (j % 2) * 40, 520 + 175 * j, 880, 140, lab, None, c, ease((v - t0) / 0.3), 84)
    if v > 3.4:
        d.text((80, 1420), "DISCORD · PRONTO", font=F(MONO, 34), fill=GREY)
        labs = ["LUTERANA", "TEOLOGIA·ai", "FAMILIAS CRISTIANAS"]
        for j, lab in enumerate(labs):
            if v > 3.5 + 0.2 * j:
                f = F(COND, 52); w = int(d.textlength(lab, font=f)) + 64
                x, y = (80, 1470) if j == 0 else ((80 + int(d.textlength(labs[0], font=f)) + 64 + 24, 1470) if j == 1 else (80, 1590))
                card(d, x, y, w, 100, lab, None, CREAM, 1, 52, dashed=True)
    return im

# 5 · every class ends: your own copy, a test, something to teach
def scene5(t):
    im, d = base(5, "así termina cada clase del Instituto"); v = on(t, 6)
    header(d, "CADA CLASE", "TERMINA IGUAL", size=200)
    for j, (t0, w) in enumerate(((1.9, "TU COPIA PROPIA"), (3.0, "UNA PRUEBA"), (3.8, "ALGO QUE ENSEÑAR"))):
        if v > t0 - 0.2:
            y = 640 + 280 * j
            d.rectangle((90, y, 210, y + 120), outline=INK, width=6)
            pen(d, resample([(112, y + 62), (142, y + 98), (190, y + 22)], step=2, seed=60 + j, wob=0.8), ease((v - t0) / 0.3), 10, GREEN, tip=False)
            big(d, 250, y + 60, w, 120, anchor="lm", maxw=W - 300)
    return im

# 6 · OSW gold: a gold network of nodes connecting the channels; legado → copia → prueba → enseñanza (opcional)
def gold_paper():
    im = Image.new("RGB", (W, H), GBG); d = ImageDraw.Draw(im)
    d.rectangle((24, 24, W - 24, H - 24), outline=(70, 66, 56), width=1)
    for (x, y) in ((44, 44), (W - 44, 44), (44, H - 44), (W - 44, H - 44)):
        d.ellipse((x - 10, y - 10, x + 10, y + 10), outline=(120, 112, 92), width=1); d.line((x - 16, y, x + 16, y), fill=(120, 112, 92)); d.line((x, y - 16, x, y + 16), fill=(120, 112, 92))
    d.ellipse((140, 330, W - 140, 1130), outline=(48, 46, 40), width=1)
    d.line((540, 280, 540, 1180), fill=(40, 38, 34)); d.line((80, 730, W - 80, 730), fill=(40, 38, 34))
    return im.convert("RGBA")
GNODES = ["sede", "Classroom", "WhatsApp", "GitHub", "Hugging Face", "sala", "Discord", "LinkedIn", "YouTube"]
def gold_chrome(d, k):
    d.text((60, H - 40), "#InstitutoLuterano", font=F(MONO, 24), fill=GCREAM, anchor="ls")
    d.text((W - 60, H - 40), f"{k + 1:02d}/{NSC + 1:02d}", font=F(MONO, 24), fill=GOLD, anchor="rs")
def scene6(t):
    im = gold_paper(); d = ImageDraw.Draw(im); p = pnt(t, 6); v = on(t, 7)
    d.text((540, 150), "Conectados", font=F(SERIF_B, 96), fill=GCREAM, anchor="mm")
    d.text((540, 240), "una red, muchos canales", font=F(SERIF_I, 48), fill=(190, 180, 156), anchor="mm")
    cx, cy, R = 540, 730, 300
    pos = [(cx + R * math.cos(math.radians(90 + 40 * j)), cy - R * 0.98 * math.sin(math.radians(90 + 40 * j))) for j in range(len(GNODES))]
    for j, (x, y) in enumerate(pos):
        fr = ease((p - 0.1 * j) / 0.5)
        if fr > 0:
            connect(d, [(cx, cy), (x, y)], fr, 600 + j, GOLD, 3)
            nx, ny = pos[(j + 1) % len(pos)]
            connect(d, [(x, y), (nx, ny)], ease((p - 0.6 - 0.1 * j) / 0.5), 640 + j, (150, 118, 40), 2)
        if fr >= 1:
            d.ellipse((x - 14, y - 14, x + 14, y + 14), outline=GOLD, width=4, fill=GBG)
            ox = 1 if x >= cx + 5 else (-1 if x <= cx - 5 else 0)
            ax = "lm" if ox > 0 else ("rm" if ox < 0 else "mm")
            d.text((x + 30 * ox, y + (0 if ox else (-44 if y < cy else 44))), GNODES[j], font=F(SERIF_I, 38), fill=GCREAM, anchor=ax)
    d.ellipse((cx - 30, cy - 30, cx + 30, cy + 30), fill=GOLD)
    d.text((cx, cy), "L://", font=F(SERIF_B, 30), fill=GBG, anchor="mm")
    # pipe timeline
    y0 = 1400; xs = [175, 405, 640, 885]; labs = ["legado", "copia", "prueba", "enseñanza"]
    pipe = resample([(90, y0 - 50), (W - 90, y0 - 50)] + arc(W - 90, y0, 50, 90, -90, 30) + [(90, y0 + 50)] + arc(90, y0, 50, 270, 90, 30), step=3, seed=84, wob=1.2)
    pen(d, pipe, ease((v + 0.3) / 1.2), 4, GOLD, tip=False)
    tk = [0.1, 0.75, 1.4, 2.3]
    for j, (x, lab) in enumerate(zip(xs, labs)):
        if v > tk[j]:
            opt = j == 3
            d.ellipse((x - 12, y0 - 62, x + 12, y0 - 38), outline=GOLD, width=4, fill=GBG if opt else GOLD)
            fl = F(SERIF_I, 44); d.text((x, y0 + 8), lab, font=fl, fill=GCREAM, anchor="mm")
            if opt: d.text((x, y0 + 82), "(si querés)", font=F(SERIF_I, 32), fill=(170, 160, 140), anchor="mm")
            if j < 3:
                r = x + d.textlength(lab, font=fl) / 2; l = xs[j + 1] - d.textlength(labs[j + 1], font=fl) / 2
                d.text(((r + l) / 2, y0 + 8), "→", font=F(SANSB, 28), fill=GCREAM, anchor="mm")
    d.text((540, 1700), "Human://sourceware · æ:///", font=F(SERIF_R, 36), fill=(170, 160, 140), anchor="mm")
    d.line((300, 1650, W - 300, 1650), fill=(90, 84, 70), width=1)
    gold_chrome(d, 6)
    return im

# 7 · no need to save twenty links
def scene7(t):
    im, d = base(7, SRC); v = on(t, 8)
    header(d, "NO HACE FALTA GUARDAR", "20 ENLACES", size=250)
    rng = random.Random(7)
    labs = ["sede", "classroom", "whatsapp", "github", "hf", "taller", "sala", "discord", "linkedin", "youtube", "youtube", "youtube", "tumblr", "tumblr", "substack", "teología", "biblioteca", "I+D", "sínodo", "misión"]
    for j, lab in enumerate(labs):
        if v > 0.04 * j:
            x = 80 + (j % 4) * 235 + rng.randint(-10, 10); y = 620 + (j // 4) * 170 + rng.randint(-12, 12)
            d.rectangle((x, y, x + 210, y + 110), fill=PAPER2, outline=INK, width=3)
            d.text((x + 105, y + 40), lab, font=fit(lab, MONO, 30, 190), fill=INK, anchor="mm")
            d.line((x + 20, y + 80, x + 190, y + 80), fill=GRID, width=6)
    if v > 1.0:
        connect(d, [(70, 1500), (1010, 590)], ease((v - 1.0) / 0.4), 71, RED, 10)
    return im

# 8 · everything at one address
def scene8(t):
    im, d = base(8, SRC); v = on(t, 9); p = pnt(t, 8)
    header(d, "TODO EN", "UNA SOLA DIRECCIÓN", size=200)
    k = ease(p / 1.4)
    tx, ty = 540, 1150
    rng = random.Random(8)
    for j in range(20):
        sx = 80 + (j % 4) * 235 + 105; sy = 620 + (j // 4) * 170 + 55
        x = sx + (tx - sx) * k; y = sy + (ty - sy) * k; s = 1 - 0.8 * k
        d.rectangle((x - 105 * s, y - 55 * s, x + 105 * s, y + 55 * s), fill=PAPER2, outline=INK, width=3)
    if k > 0.85:
        a = ease((p - 1.2) / 0.3)
        d.rectangle((150, 1000, 930, 1300), fill=YEL, outline=INK, width=6)
        d.text((540, 1150), "1", font=F(COND, 240), fill=INK, anchor="mm")
    return im

# 9 · the URL, spelled out, + QR
def scene9(t):
    im, d = base(9, SRC); v = on(t, 10)
    d.text((60, 160), ">_ entrá a", font=F(MONO, 40), fill=BLUE)
    parts = [(0.0, "LUTHERANINSTITUTE", INK), (1.6, ".GITHUB.IO", INK), (2.9, "/CONECTADOS", BLUE)]
    for j, (t0, w, c) in enumerate(parts):
        if v > t0: big(d, 54, 230 + 170 * j, w, 170, c)
    d.line((60, 760, W - 60, 760), fill=INK, width=4)
    if v > 0.6:
        q = qr_img(600); x0 = (W - q.width) // 2; y0 = 830
        d.rectangle((x0 - 26, y0 - 26, x0 + q.width + 26, y0 + q.height + 26), fill=(255, 255, 255), outline=INK, width=6)
        im.paste(q, (x0, y0))
    if v > 3.3: d.text((540, 1560), LSHORT, font=fit(LSHORT, MONO, 40, W - 140), fill=INK, anchor="mm")
    return im

# 10 · scan, open, save, join — QR big, held for scanning
def scene10(t):
    im, d = base(10, SRC); v = on(t, 11)
    q = qr_img(760); x0 = (W - q.width) // 2; y0 = 300
    d.rounded_rectangle((x0 - 70, y0 - 110, x0 + q.width + 70, y0 + q.height + 210), 60, outline=INK, width=6, fill=PAPER2)
    d.rounded_rectangle((W // 2 - 70, y0 - 74, W // 2 + 70, y0 - 58), 8, fill=INK)
    d.rectangle((x0 - 14, y0 - 14, x0 + q.width + 14, y0 + q.height + 14), fill=(255, 255, 255))
    im.paste(q, (x0, y0)); d = ImageDraw.Draw(im)
    d.text((540, y0 + q.height + 100), LSHORT, font=fit(LSHORT, MONO, 40, q.width + 80), fill=BLUE, anchor="mm")
    for j, (t0, w, c) in enumerate(((0.0, "ESCANEÁ", YEL), (0.95, "ENTRÁ", SAGE), (1.5, "GUARDALA", SKY), (2.2, "SUMATE", ROSE))):
        if v > t0: label(d, 290 + 500 * (j % 2), 1400 + 150 * (j // 2), w, c, 84, pad=18)
    return im

# 11 · close
def scene11(t):
    im, d = base(11, "Película CC BY 4.0 · código GPL-3.0-or-later · approved_by_principal: false"); v = on(t, 12)
    if v > -0.1: big(d, 54, 200, "INTELIGENCIA", 190)
    if v > 0.2: big(d, 54, 400, "COMPARTIDA.", 190, BLUE)
    if v > 1.0: big(d, 54, 640, "AUTORIDAD", 190)
    if v > 1.2: big(d, 54, 840, "HUMANA.", 190, BLUE)
    if v > 1.4: pen(d, resample([(60, 1080), (W - 60, 1080)], step=3, seed=131, wob=1.0), ease((v - 1.4) / 0.6), 5, INK, tip=False)
    cr = [("enlaces", LSHORT), ("verificados", "2026-12-28 · links.json"), ("voces", "wætz M2 +2.0 · Asimov F2 −1.5"), ("propósito", "Yael Méndez · 2026-12-28"), ("película", "Yæl Méndez · CC BY 4.0")]
    for j, (a, b) in enumerate(cr):
        if v > 1.5 + 0.1 * j:
            y = 1140 + 70 * j
            d.text((60, y), a, font=F(MONO, 30), fill=GREY); d.text((300, y), b, font=fit(b, MONO, 32, W - 360), fill=INK)
    q = qr_img(220)
    if v > 1.6: im.paste(q, (W - 60 - q.width, 1500))
    return im

DRAW = [scene0, scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10, scene11]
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
    d.text((W // 2, 110), "CONECTADOS · INSTITUTO LUTERANO", font=fit("CONECTADOS · INSTITUTO LUTERANO", COND, 140, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 200, W - 140, 200), fill=LINE + (255,), width=3)
    d.text((W // 2, 252), "Inteligencia compartida. Autoridad humana.", font=fit("Inteligencia compartida. Autoridad humana.", MONO, 36, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 318), "lutheraninstitute.github.io/conectados", font=fit("lutheraninstitute.github.io/conectados", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
    im.save(D / "card.png")

def finale():
    """æ dude Picasso draw → fade → neon (with hum) → crossfade → Biblia del Oso final card (L://, #InstitutoLuterano)."""
    card_png()
    subprocess.run(["python3", str(D / "oso_card.py"), "#InstitutoLuterano", str(D / "card_oso.png")], check=True)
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
