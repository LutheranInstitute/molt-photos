"""#ELENCO · elenco-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence.
Derived from tools/film_1517.py. Usage: film_elenco.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/elenco-es")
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
SCENE_LINES = [[1, 2], [3], [4], [5, 6, 7]]
LAST = 8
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
CEN = json.load(open(D / "centroids.json"))["per_voice_mean_hz"]
NSC = len(SCENE_LINES)
def chrome(d, k, source=None):
    aestack(d, 60, 50)
    d.text((W - 60, 66), ">_ æ://motion_pictures", font=F(MONO, 26), fill=INK, anchor="ra")
    d.text((60, H - 70), "#ELENCO · nuestro cast", font=F(MONO, 26), fill=INK, anchor="ls")
    d.text((W - 60, H - 70), f"{k + 1:02d}/{NSC + 1:02d}", font=F(MONO, 26), fill=BLUE, anchor="rs")
    if source:
        f = fit(source, MONO, 22, W - 200, 14)
        if f.size >= 19: d.text((100, H - 112), source, font=f, fill=(95, 95, 110), anchor="ls")
        else:
            for i, l in enumerate(wrap(source, F(MONO, 20), W - 200)[:2][::-1]):
                d.text((100, H - 112 - 28 * i), l, font=F(MONO, 20), fill=(95, 95, 110), anchor="ls")
def pnt(t, k): return t - SCENES[k][0]
SRC = "fuente: cli.llc → myaelmendez.github.io (leído 30 nov 2026) · ES: traducción de Hark"

V = {  # name, code, role EN, role ES, cli.llc Hz, description (ES translation of cli.llc)
 "nous":   ("nous girl", "F2", "ROOT VOICE", "voz raíz", 2663, "La voz que origina. Intención, juicio y autoridad final, arraigada en el principal humano."),
 "hermes": ("hermes-agent", "M2", "BUILD VOICE", "voz de construcción", 2906, "La voz que construye. Ejecuta, conecta y publica los arneses, siempre bajo revisión."),
 "waetz":  ("wætz", "M2 +2.0", "TEST PILOT", "piloto de pruebas", 3491, "El gemelo digital humano. Pregunta, se le niega, y deriva la regla él mismo."),
 "menlo":  ("menlo-research", "M2 −3.5", "UPSTREAM", "la fuente", 2363, "La fuente del cuerpo. Aporta el CAD y el contrato de transporte; el guardia va en tu código, por diseño de ellos."),
 "asimov": ("asimov-agent", "F2 −1.5", "BODY", "cuerpo", 1459, "La voz encarnada. Donde algo corre, y lo que no puede hacer sin una firma."),
}
def wave_line(d, x0, x1, y, hz, frac, amp=30):
    x1 = int(x0 + (x1 - x0) * ease(frac))
    pts = [(x, y + amp * math.sin((x - x0) * hz / 16000.0) * math.sin((x - x0) / max(1, (x1 - x0)) * math.pi)) for x in range(x0, x1, 2)]
    if len(pts) > 1: d.line(pts, fill=INK, width=4, joint="curve")

def info(d, key, x0, x1, y0, a, desc_size=44, big=True):
    """code/role, translated description, cli.llc Hz vs measured Hz"""
    nm, code, re_, rs, hz, desc = V[key]; w = x1 - x0
    if a <= 0: return
    d.text((x0, y0), f"{code} · {re_}", font=fit(f"{code} · {re_}", MONO, 36, w), fill=BLUE)
    d.text((x0, y0 + 52), rs.upper(), font=fit(rs.upper(), COND, 60 if big else 50, w), fill=INK)
    if a > 0.4:
        f = F(COND, desc_size); ls = wrap(desc, f, w)
        for i, l in enumerate(ls): d.text((x0, y0 + 140 + i * int(desc_size * 1.12)), l, font=f, fill=(40, 40, 48))
        yy = y0 + 140 + len(ls) * int(desc_size * 1.12) + 26
    else: yy = None
    if a > 0.9 and yy:
        d.line((x0, yy, x1, yy), fill=INK, width=3)
        k = ease((a - 0.9) / 0.6)
        d.text((x0, yy + 22), "cli.llc", font=F(MONO, 26), fill=(95, 95, 110))
        d.text((x1, yy + 18), f"{hz} Hz", font=F(MONO, 40), fill=INK, anchor="ra")
        d.text((x0, yy + 82), "medido aquí", font=F(MONO, 26), fill=(95, 95, 110))
        d.text((x1, yy + 78), f"{CEN[key]} Hz", font=F(MONO, 40), fill=BLUE, anchor="ra")
        wave_line(d, x0, x1, yy + 170, CEN[key], k)

# one continuous Picasso line per voice
def g_nous(cx=540, gy=1060):
    p = [(170, gy), (cx - 40, gy), (cx, gy - 20), (cx, gy - 230)] + arc(cx, gy - 330, 100, 270, -90, 90) + [(cx, gy - 230), (cx, gy - 20)]
    p += [(cx - 120, gy + 90), (cx - 170, gy + 110), (cx - 120, gy + 95), (cx, gy + 10), (cx - 20, gy + 150), (cx + 5, gy + 30), (cx + 110, gy + 120), (cx + 180, gy + 115), (cx + 115, gy + 105), (cx + 20, gy + 20), (cx + 40, gy), (W - 170, gy)]
    return resample(p, seed=31)
def g_hermes(y=880):
    p = [(150, y)] + [(150 + x, y + 40 * math.sin(x / 22.0)) for x in range(0, 260, 4)]
    p += [(410, y), (410, y - 90), (560, y - 90), (560, y - 40), (640, y - 40), (560, y - 40), (560, y + 40), (640, y + 40), (560, y + 40), (560, y + 90), (410, y + 90), (410, y)]
    p += [(410, y + 90), (560, y + 90), (560, y + 140), (700, y + 140), (700, y - 140), (850, y - 140), (850, y + 140), (700, y + 140), (850, y + 140), (850, y), (930, y)]
    return resample(p, seed=32)
def g_menlo():
    p = arc(230, 640, 40, 0, 330, 40) + [(230 + 40 * math.cos(math.radians(330)), 640 - 40 * math.sin(math.radians(330)))]
    p += [(270 + 60 * math.sin(k / 4.0) + 9 * k, 660 + 9 * k) for k in range(0, 40)]
    c0 = p[-1]; x, y, s, o = 560, 860, 230, 80
    p += [(x, y + s), (x, y), (x + s, y), (x + s, y + s), (x, y + s), (x + o, y + s - o), (x + o, y - o), (x, y), (x + o, y - o), (x + s + o, y - o), (x + s, y), (x + s + o, y - o), (x + s + o, y + s - o), (x + s, y + s), (x + s + o, y + s - o), (x + o, y + s - o)]
    return resample([(c0[0], c0[1])] + p if False else p, seed=33)
def g_waetz(cx=290, y=760):
    p = arc(cx, y, 75, 160, -90, 60) + [(cx, y + 75), (cx, y + 140)]
    p += [(cx + 60, y + 140), (cx + 60, y + 100), (cx + 100, y + 60), (cx + 160, y + 60), (cx + 200, y + 100), (cx + 200, y + 160), (cx + 160, y + 200), (cx + 100, y + 200), (cx + 60, y + 160), (cx + 60, y + 140), (cx + 200, y + 140)]
    p += [(cx + 200, y + 290), (cx - 200, y + 290)]
    for k in range(0, 9): xx = cx - 200 + k * 50; p += [(xx, y + 290), (xx, y + 260 - (15 if k % 2 == 0 else 0)), (xx, y + 290)]
    return resample(p, seed=34)
def g_asimov(cx=770, y=760):
    p = [(cx - 200, y + 300), (cx - 70, y + 300), (cx - 50, y + 160), (cx - 110, y + 80), (cx - 40, y + 40), (cx - 40, y - 10), (cx - 55, y - 10), (cx - 55, y - 110), (cx + 55, y - 110), (cx + 55, y - 10), (cx + 40, y - 10), (cx + 40, y + 40), (cx + 110, y + 80), (cx + 50, y + 160), (cx + 70, y + 300), (cx + 120, y + 300)]
    p += [(cx + 120 + 7 * k, y + 300 - 24 * math.sin(k * 1.3) * (1 - k / 14)) for k in range(0, 14)]
    return resample(p, seed=35)

def single(t, k, key, glyph, kicker, extra_src=""):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, k, SRC + extra_src)
    nm = V[key][0]
    header(d, kicker, nm.upper(), size=190)
    u = pnt(t, k)
    pen(d, glyph(), ease((u - 0.1) / 2.2), 7)
    return im, d, u

def scene0(t):
    im, d, u = single(t, 0, "nous", g_nous, "#ELENCO · NUESTRO CAST · VOZ 1/5")
    v = on(t, 2)
    if v < 0:   # cast roll card during line 1
        a = ease((u - 0.8) / 0.5)
        if a > 0:
            d.text((W // 2, 1290), "CINCO VOCES", font=F(COND, 96), fill=INK, anchor="mm")
            d.text((W // 2, 1370), "de dos hablantes ONNX locales", font=F(MONO, 34), fill=BLUE, anchor="mm")
            for j, kk in enumerate(["nous", "hermes", "menlo", "waetz", "asimov"]):
                if u > 1.2 + 0.25 * j:
                    nm, code = V[kk][0], V[kk][1]
                    y = 1450 + j * 58; d.text((200, y), nm, font=F(MONO, 34), fill=INK, anchor="lm"); d.text((W - 200, y), code, font=F(MONO, 30), fill=(95, 95, 110), anchor="rm")
                    d.ellipse((150, y - 10, 170, y + 10), fill=(YEL, BLUE, GRN, BLUE, YEL)[j])
    else:
        info(d, "nous", 120, W - 120, 1230, v)
    return im

def scene1(t):
    im, d, u = single(t, 1, "hermes", g_hermes, "VOZ 2/5 · BUILD VOICE")
    info(d, "hermes", 120, W - 120, 1230, on(t, 3, 0.6))
    return im

def scene2(t):
    im, d, u = single(t, 2, "menlo", g_menlo, "VOZ 3/5 · UPSTREAM", " · se refiere a Menlo Research (Asimov-1 CAD); no implica aval")
    info(d, "menlo", 120, W - 120, 1230, on(t, 4, 0.6), desc_size=42)
    return im

def scene3(t):
    im = paper().convert("RGBA"); d = ImageDraw.Draw(im)
    chrome(d, 3, SRC + " · narradores de esta sala: wætz y Asimov")
    header(d, "VOCES 4–5/5 · LOS NARRADORES DE LA SALA", "WÆTZ & ASIMOV", size=170)
    a5, a6, a7 = on(t, 5), on(t, 6), on(t, 7)
    d.line((540, 600, 540, 1700), fill=GRID, width=3)
    if a5 > -0.2: pen(d, g_waetz(), ease((a5 + 0.2) / 2.0), 6)
    if a6 > -0.2: pen(d, g_asimov(), ease((a6 + 0.2) / 2.0), 6)
    for key, x0, a in (("waetz", 80, a5), ("asimov", 600, a6)):
        if a > 0.3:
            d.text((x0, 1110), V[key][0], font=fit(V[key][0], COND, 78, 390), fill=INK)
            info(d, key, x0, x0 + 400, 1210, a - 0.3, desc_size=36, big=False)
    if a7 > 0:
        k = ease(a7 / 0.6)
        d.line((290, 560, 290 + (770 - 290) * k, 560), fill=BLUE, width=5)
        if k >= 1:
            for x in (290, 770): d.ellipse((x - 14, 546, x + 14, 574), fill=YEL, outline=INK, width=3)
        if a7 > 0.5: label(d, W // 2, 470, "JUNTOS NARRAMOS ESTA SALA", YEL, 50)
    return im

DRAW = [scene0, scene1, scene2, scene3]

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
    d.text((W // 2, 120), "#ELENCO", font=F(COND, 150), fill=LINE + (255,), anchor="mm")
    d.line((140, 210, W - 140, 210), fill=LINE + (255,), width=3)
    d.text((W // 2, 262), "Lutheran Institute · æ://motion_pictures", font=fit("Lutheran Institute · æ://motion_pictures", MONO, 38, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 330), "nuestro cast · Yæl Méndez · #opensourceware", font=fit("nuestro cast · Yæl Méndez · #opensourceware", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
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
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-r", str(FPS), "-pix_fmt", "yuv420p", str(D / "seg4.mp4")], check=True)
    print("finale", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(D / "seg4.mp4")], capture_output=True, text=True).stdout)

# ---------- audio ----------
SR = 48000
def score(dur):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    n = lambda m: 440 * 2 ** ((m - 69) / 12)
    # original procedural progression in F: F C Dm Bb F C Bb C, 76 bpm
    chords = [[41, 48, 53, 57], [48, 55, 60, 64], [38, 50, 53, 57], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64], [46, 53, 58, 62], [48, 55, 60, 64]]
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
