"""#opensourcesince1517 (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
Usage: film_1517.py timeline | scene <i> | finale | audio | final
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/osw1517")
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
SCENE_LINES = [[1, 2, 3, 4], [5], [6, 7], [8, 9], [10, 11, 12]]
LEAD, GAP, TAIL = 0.40, 0.30, 0.30
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 5.0; XF = 0.35; L13_IN_NEON = 0.55
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (0.6 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + TAIL; scenes.append((round(s0, 3), round(t, 3)))
    fin0 = t; starts[13] = round(fin0 + PIC_DUR - XF + L13_IN_NEON, 3)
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

def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#opensourcesince1517", font=F(MONO, 26), fill=INK, anchor="ls")
    d.text((W - 60, H - 70), f"{k + 1:02d}/06", font=F(MONO, 26), fill=BLUE, anchor="rs")
    if source:
        f = fit(source, MONO, 22, W - 240, 14)
        d.text((100, H - 112), source, font=f, fill=(95, 95, 110), anchor="ls")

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
DOOR = None
def door_path():
    global DOOR
    if DOOR: return DOOR
    cx, top, gy, r = 540, 850, 1370, 220
    xl, xr = cx - r, cx + r
    p = [(110, gy), (xl, gy), (xl, top)] + arc(cx, top, r, 180, 0, 80) + [(xr, gy)]
    def archy(x): return top - math.sqrt(max(0, r * r - (x - cx) ** 2))
    xs = [cx + r - 70 * k for k in range(1, 7)]
    cur = xr; up = True
    for x in xs:
        p.append((x, gy)) if up else None
        if up: p += [(x, archy(x) + 8)]
        else: p += [(x, archy(x) + 8), (x, gy)]
        up = not up
    p += [(xl, gy), (W - 110, gy)]
    DOOR = resample(p, seed=1517); return DOOR

def sheet(im, x, y, w, h, a=1.0, big=True):
    ov = Image.new("RGBA", (w + 8, h + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rectangle((2, 2, w + 2, h + 2), fill=(250, 247, 238, 255), outline=INK + (255,), width=4 if big else 2)
    if big:
        d.text((w // 2 + 2, 84), "95", font=F(COND, 104), fill=INK + (255,), anchor="mm")
        d.text((w // 2 + 2, 150), "TESIS", font=F(COND, 40), fill=INK + (255,), anchor="mm")
        for k in range(7):
            yy = 192 + 20 * k; d.line((26, yy, w - 22 - (k * 37) % 60, yy), fill=(90, 90, 90, 255), width=3)
    else:
        d.text((w // 2 + 2, h // 2 - 6), "95", font=F(COND, int(h * 0.42)), fill=INK + (255,), anchor="mm")
        for k in range(2): d.line((7, h - 18 + 7 * k, w - 7, h - 18 + 7 * k), fill=(110, 110, 110, 255), width=2)
    if a < 1: ov.putalpha(ov.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(ov, (int(x), int(y)))

def scene0(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 0, "fuente: Britannica · Ninety-five Theses (31 oct 1517, Wittenberg; la clavada es tradición)")
    header(d, "WITTENBERG · 31 OCT 1517 · SEGÚN LA TRADICIÓN", "1517", size=300)
    pen(d, door_path(), ease((t - 0.5) / (STARTS[2] + 1.2 - 0.5)) if t < STARTS[2] + 1.2 else 1, 7)
    # the sheet is nailed during line 2
    u = on(t, 2, 1.6)
    if u > 0:
        k = ease(u / 0.35); sx, sy = 420, 905 - (1 - k) * 60
        shake = 4 * math.sin(u * 60) * math.exp(-u * 6) if u > 0.35 else 0
        sheet(im, sx + shake, sy, 240, 340, a=k)
        if u > 0.35:
            d.ellipse((533, sy + 8, 547, sy + 22), fill=INK)        # nail
    # leer · copiar · discutir
    u3 = on(t, 3)
    if u3 > 0:
        for j, (w, c, dt) in enumerate((("LEER", YEL, 1.5), ("COPIAR", BLUE, 2.4), ("DISCUTIR", GRN, 3.3))):
            if u3 > dt: label(d, 220 + 320 * j, 1445, w, c, 58, fg=(CREAM if c == BLUE else INK))
        if u3 > 0.4: d.text((W // 2, 1522), "EN PÚBLICO", font=F(COND, 44), fill=INK, anchor="mm")
    # printing press: copies double
    u4 = on(t, 4)
    if u4 > 0:
        n = min(32, 2 ** int(u4 / 0.42 + 1))
        for i in range(n):
            r, c = divmod(i, 16)
            sheet(im, 66 + c * 60, 1562 + r * 62, 46, 56, a=1.0, big=False)
        if u4 > 0.6:
            d.text((W // 2, 1735), "IMPRENTA → TODA ALEMANIA EN POCAS SEMANAS", font=fit("IMPRENTA → TODA ALEMANIA EN POCAS SEMANAS", COND, 46, W - 140), fill=INK, anchor="mm")
    return im

def braces():
    L = [(190, 820), (150, 840), (140, 900), (145, 980), (130, 1040), (80, 1060), (130, 1080), (145, 1140), (140, 1220), (150, 1280), (190, 1300)]
    R = [(W - x, y) for x, y in L]
    return resample(L + [(190, 1330), (W - 190, 1330)] + R[::-1], seed=1998)
def scene1(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 1, "fuente: opensource.org/history (sesión del 3 feb 1998) · C. Peterson, opensource.com (2018)")
    header(d, "3 FEB 1998 · PALO ALTO, CALIFORNIA", "1998", size=300)
    s0 = SCENES[1][0]
    pen(d, braces(), ease((t - s0 - 0.1) / 1.6), 7)
    txt = "open source"; u = on(t, 5, 3.1)
    if u > 0:
        k = min(len(txt), int(u / 0.07) + 1); shown = txt[:k]
        f = F(MONO, 96); d.text((W // 2, 1060), shown + ("_" if k < len(txt) or int(u * 3) % 2 == 0 else " "), font=f, fill=INK, anchor="mm")
    else:
        d.text((W // 2, 1060), "_", font=F(MONO, 96), fill=INK, anchor="mm")
    d.text((W // 2, 1440), "antes: «free software»", font=F(MONO, 34), fill=(95, 95, 110), anchor="mm")
    if on(t, 5, 1.6) > 0:
        tt = "CHRISTINE PETERSON PROPONE EL NOMBRE"
        d.text((W // 2, 1540), tt, font=fit(tt, COND, 64, W - 140), fill=INK, anchor="mm")
    if on(t, 5, 4.2) > 0:
        label(d, W // 2, 1660, "EL CÓDIGO ABIERTO RECIBE SU NOMBRE", YEL, 48)
    return im

GRIDC = None
def scene2(t):
    global GRIDC
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 2)
    header(d, "HOY · YÆL MÉNDEZ · #OSW", "TRABAJAR EN PÚBLICO", size=150)
    if GRIDC is None:
        rng = random.Random(42); GRIDC = [rng.choice([None, YEL, BLUE, GRN, INK, YEL, GRN]) for _ in range(7 * 20)]
    s0 = SCENES[2][0]; u = t - s0
    sz, g, x0, y0 = 38, 8, 80, 560
    for i in range(7 * 20):
        r, c = i % 7, i // 7
        x, y = x0 + c * (sz + g), y0 + r * (sz + g)
        if u > 0.05 * c:
            d.rectangle((x, y, x + sz, y + sz), outline=INK, width=2)
            if GRIDC[i] and u > 0.25 + 0.06 * c: d.rectangle((x + 4, y + 4, x + sz - 4, y + sz - 4), fill=GRIDC[i])
    d.text((80, y0 + 7 * (sz + g) + 30), ">_ git push · en público, a la vista de todos", font=F(MONO, 30), fill=INK)
    a = ease(on(t, 7, -0.25) / 0.3)
    quote_card(im, "«MI NATURALEZA ES #OPENSOURCEWARE»", "— Yael Méndez", a, y0=1050, size=104)
    return im

ICE = None
def ice_path():
    global ICE
    if ICE: return ICE
    wy = 940
    tip = [(400, wy), (450, 900), (500, 860), (540, 790), (585, 850), (640, 905), (690, wy)]
    under = [(760, wy + 35), (860, wy + 130), (930, wy + 280), (905, wy + 420), (840, wy + 530), (700, wy + 610),
             (540, wy + 640), (380, wy + 605), (240, wy + 525), (160, wy + 380), (170, wy + 230), (250, wy + 105), (330, wy + 35), (400, wy)]
    ICE = resample(tip + under, seed=17); return ICE
def scene3(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 3, "licencias libres reales (OSI y Creative Commons); la licencia OPENSOURCEWARE aún no existe: está en preparación")
    header(d, "LICENCIAS LIBRES", "LA PUNTA DEL ICEBERG", size=150)
    s0 = SCENES[3][0]; wy = 940
    ww = int((W - 120) * ease((t - s0) / 0.8))  # waterline
    if ww > 0:
        for x in range(60, 60 + ww, 4): d.line((x, wy + 3 * math.sin(x / 30 + t * 2), x + 4, wy + 3 * math.sin((x + 4) / 30 + t * 2)), fill=BLUE, width=4)
    pen(d, ice_path(), ease((t - s0 - 0.3) / 2.6), 7)
    if on(t, 8, 0.3) > 0: label(d, 545, 872, "MIT", YEL, 56)
    names = [("Apache-2.0", 400, 1062), ("GPL-3.0", 680, 1085), ("MPL-2.0", 300, 1180), ("CC BY 4.0", 610, 1195),
             ("CC BY-SA 4.0", 420, 1300), ("CERN-OHL-S", 700, 1310), ("BSD · ISC · …", 530, 1430)]
    for j, (nm, x, y) in enumerate(names):
        a = ease((on(t, 8, 1.0 + 0.25 * j)) / 0.4)
        if a > 0: d.text((x, y), nm, font=F(MONO, 36), fill=tuple(int(CREAM[i] + (INK[i] - CREAM[i]) * a) for i in range(3)), anchor="mm")
    u = on(t, 9, 0.2)
    if u > 0:
        k = ease(u / 0.4)
        label(d, W // 2, int(1650 + (1 - k) * 40), "LICENCIA OPENSOURCEWARE · EN CAMINO", YEL, 52)
    if on(t, 9, 2.6) > 0:
        d.text((W // 2, 1738), "+ SUMAR LIBERTADES · NUNCA QUITARLAS", font=fit("+ SUMAR LIBERTADES · NUNCA QUITARLAS", COND, 50, W - 140), fill=BLUE, anchor="mm")
    return im

TILES = [("A", "U+0041"), ("ñ", "U+00F1"), ("æ", "U+00E6"), ("Ω", "U+03A9")]
SRC4 = "Unicode asigna a cada carácter un número único y estable (unicode.org) · registro æ: propuesta"
def s4a(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im); chrome(d, 4, SRC4)
    header(d, "YÆL MÉNDEZ · LA META", "EL UNICODE DE #OSW", size=150)
    quote_card(im, "«QUIERO SER EL UNICODE DE #OPENSOURCEWARE»", "— Yael Méndez", ease((t - SCENES[4][0]) / 0.3), y0=700, size=104)
    return im
def s4b(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im); chrome(d, 4, SRC4)
    header(d, "UNICODE NO ES DUEÑO DE LAS LETRAS", "UN NÚMERO ESTABLE", size=150)
    u = on(t, 11)
    for j, (ch, cp) in enumerate(TILES):
        x = 80 + j * 235; y = 560
        if u > 0.3 + 0.45 * j:
            d.rectangle((x, y, x + 210, y + 250), outline=INK, width=4, fill=(250, 247, 238) if ch != "æ" else YEL)
            d.text((x + 105, y + 110), ch, font=F(SANSB, 120), fill=INK, anchor="mm")
            d.text((x + 105, y + 218), cp, font=F(MONO, 30), fill=BLUE, anchor="mm")
    if u > 2.6:
        d.text((W // 2, 880), "PARA TODOS · EN TODAS PARTES", font=F(COND, 56), fill=INK, anchor="mm")
    v = on(t, 12, -0.2)
    if v > 0:
        k = ease(v / 0.4); y0 = 980 + int((1 - k) * 30)
        d.rectangle((80, y0, W - 80, y0 + 640), fill=(250, 247, 238), outline=INK, width=5)
        d.rectangle((80, y0, W - 80, y0 + 78), fill=INK)
        d.text((110, y0 + 39), "REGISTRO æ · PROPUESTA", font=F(COND, 50), fill=LINE, anchor="lm")
        rows = [("código æ", "æ://motion_pictures/opensourcesince1517-es", 0.5),
                ("manifiesto", "manifest.json · ae.motion_picture/0.1", 1.6),
                ("licencia", "CC BY 4.0", 2.7)]
        for j, (kname, val, dt) in enumerate(rows):
            if v > dt:
                yy = y0 + 120 + j * 150
                d.text((120, yy), kname.upper(), font=F(COND, 56), fill=INK)
                d.text((120, yy + 70), val, font=fit(val, MONO, 32, W - 260), fill=BLUE)
                d.line((120, yy + 128, W - 120, yy + 128), fill=GRID, width=2)
        if v > 3.4:
            d.text((W // 2, y0 + 600), "ejemplo: esta película", font=F(MONO, 28), fill=(95, 95, 110), anchor="mm")
    return im
def scene4(t):
    x = on(t, 11, -0.35) / 0.3
    if x <= 0: return s4a(t)
    if x >= 1: return s4b(t)
    return Image.blend(s4a(t), s4b(t), ease(x))

DRAW = [scene0, scene1, scene2, scene3, scene4]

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
    t = "#OPENSOURCESINCE1517"
    d.text((W // 2, 120), t, font=fit(t, COND, 120, W - 120), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "Yæl Méndez · #OSW", font=F(MONO, 30), fill=(120, 170, 255, 255), anchor="mm")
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
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-r", str(FPS), "-pix_fmt", "yuv420p", str(D / "seg5.mp4")], check=True)
    print("finale", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(D / "seg5.mp4")], capture_output=True, text=True).stdout)

# ---------- audio ----------
SR = 48000
def score(dur):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    n = lambda m: 440 * 2 ** ((m - 69) / 12)
    # chorale-like progression in D: D G A D Bm G A D (original, procedural)
    chords = [[50, 57, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64], [50, 57, 62, 66], [47, 54, 59, 62], [43, 55, 59, 62], [45, 57, 61, 64], [50, 57, 62, 66]]
    seg = 60 / 72 * 4; st = 0.0; k = 0
    while st < dur:
        ch = chords[k % 8]; en = min(dur, st + seg)
        m = (t >= st) & (t < en + 0.8); tt = t[m] - st
        env = np.minimum(1, tt / 0.6) * np.clip((en + 0.8 - st - tt) / 0.9, 0, 1)
        sig = sum(np.sin(2 * np.pi * n(x) * tt) + 0.35 * np.sin(2 * np.pi * n(x) * 2 * tt) + 0.12 * np.sin(2 * np.pi * n(x) * 3.0 * tt) for x in ch) / 4
        out[m] += 0.22 * sig * env * (1 + 0.04 * np.sin(2 * np.pi * 5 * tt))
        # soft bell on each beat (top voice)
        for j in range(4):
            s0 = st + j * 60 / 72; mm = (t >= s0) & (t < s0 + 1.5); u = t[mm] - s0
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
