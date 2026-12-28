"""IA a Mano · un pasaje a la vez · iaamano-es (es-419) · 1080x1920 · 30 fps · Picasso line intelligence on cream.
Yael's pedagogy (2026-12-28): one difficult passage = one difficult operation (inspect a .æ, fix one invalid manifest, rerun the test,
teach someone else), rest, next passage. Terminal output is real: osw_pkg.py inspect on pasaje.æ (LutheranInstitute/osw-package rev 5270b6b).
Derived from tools/film_luxar.py. Usage: film_iaamano.py timeline | scene <i> [frames] | finale | audio
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, json, math, subprocess, functools, wave, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = pathlib.Path("/workspace/work/film/iaamano-es")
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
LAST = 13
LEAD, GAP, TAIL = 0.25, 0.28, 0.32
PIC_SPEED = 1.8; PIC_DUR = 6.5 / PIC_SPEED; NEON_DUR = 4.3; XF = 0.35; L13_IN_NEON = 0.55; OSO_XF = 0.6; OSO_HOLD = 3.1
def timeline():
    t = 0.0; scenes = []; starts = {}
    for k, ls in enumerate(SCENE_LINES):
        s0 = t; c = t + (1.0 if k == 0 else LEAD)
        for j, n in enumerate(ls):
            starts[n] = round(c, 3); c += vodur(n) + (GAP if j < len(ls) - 1 else 0)
        t = c + ({0: 0.5, 2: 0.45, 4: 0.5, 5: 0.45, 6: 0.45, 7: 0.4, 8: 0.35, 9: 2.1, 10: 0.4, 11: 0.8}.get(k, TAIL)); scenes.append((round(s0, 3), round(t, 3)))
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
    d.text((60, H - 70), "#IAAMANO", font=F(MONO, 26), fill=INK, anchor="ls")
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


# ---------- IA a Mano · scenes ----------
P = D / "pasaje"
BAD = json.load(open(P / "bad.json")); OK = json.load(open(P / "ok.json"))
TESTS = open(P / "tests.txt").read()
assert BAD["valid"] is False and OK["valid"] is True and OK["executed"] is False and BAD["signature"] == "absent"
assert BAD["errors"][0] == "files[].bytes must be a non-negative integer: policy/publication.md"
assert "Ran 26 tests" in TESTS and TESTS.strip().endswith("OK")
RAN = [l for l in TESTS.splitlines() if l.startswith("Ran ")][0]
OSW = "github.com/LutheranInstitute/osw-package · osw_pkg.py rev 5270b6b · salida real 2026-12-28"
PED = "pedagogía de IA a Mano · Yael Méndez, 2026-12-28"
SAGE = (214, 240, 220); ROSE = (250, 214, 208); DARK = (22, 22, 24)

def big(d, x, y, text, size, color=INK, anchor="la", font=COND, maxw=W - 120):
    f = fit(text, font, size, maxw); d.text((x, y), text, font=f, fill=color, anchor=anchor); return d.textbbox((x, y), text, font=f, anchor=anchor)

def staff(d, x0, x1, y0, frac, gap=26, seed=20, color=INK):
    for i in range(5):
        pen(d, resample([(x0, y0 + i * gap), (x1, y0 + i * gap)], step=4, seed=seed + i, wob=1.2), ease(frac * 1.3 - i * 0.06), 3, color, tip=False)
NOTES = [3, 5, 4, 6, 7, 5, 8, 6, 2, 4, 3, 5, 6, 4, 7, 8]          # staff steps (0 = bottom line, 2 = next line)
def notes(d, x0, x1, y0, n, gap=26, hi=None, color=INK):
    bw = (x1 - x0) / 4
    for b in range(1, 4):
        x = x0 + bw * b; d.line((x, y0, x, y0 + 4 * gap), fill=INK, width=3)
    for i in range(min(n, 16)):
        b, j = divmod(i, 4); x = x0 + bw * b + bw * (j + 0.6) / 4.4; y = y0 + 4 * gap - NOTES[i] * gap / 2
        c = BLUE if (hi is not None and b == hi) else color
        d.ellipse((x - 13, y - 10, x + 13, y + 10), fill=c); d.line((x + 12, y, x + 12, y - 3.2 * gap), fill=c, width=3)

def term(d, y0, rows, reveal, x0=60, x1=W - 60, size=30, lh=50, title="terminal"):
    """dark terminal box; rows = [(text, color)]; reveal = characters typed so far (all rows in order)"""
    h = 70 + lh * len(rows) + 30
    d.rectangle((x0, y0, x1, y0 + h), fill=DARK, outline=INK, width=4)
    for k, c in enumerate((RED, YEL, GRN)): d.ellipse((x0 + 22 + 30 * k, y0 + 20, x0 + 40 + 30 * k, y0 + 38), fill=c)
    d.text((x1 - 22, y0 + 29), title, font=F(MONO, 22), fill=(150, 150, 150), anchor="rm")
    left = reveal
    for i, (txt, col) in enumerate(rows):
        if left <= 0: break
        s = txt[:int(left)]; left -= len(txt)
        f = fit(txt, MONO, size, x1 - x0 - 50, 16)
        d.text((x0 + 26, y0 + 72 + lh * i), s, font=f, fill=col)
    return y0 + h
TC = LINE; TG = (90, 230, 140); TR = (255, 120, 100); TD = (150, 150, 150)

# 0 · title
def scene0(t):
    im, d = base(0, PED); p = pnt(t, 0)
    d.text((60, 150), ">_ æ://motion_pictures/iaamano-es", font=F(MONO, 30), fill=BLUE)
    a = ease(p / 0.5)
    if a > 0:
        big(d, 54, 240, "IA A MANO", 250)
        big(d, 54, 520, "UN PASAJE", 170, BLUE); big(d, 54, 700, "A LA VEZ", 170, BLUE)
        d.line((60, 900, 60 + (W - 120) * a, 900), fill=INK, width=4)
    staff(d, 80, W - 80, 1180, ease(p / 1.4)); notes(d, 80, W - 80, 1180, int(16 * ease((p - 0.8) / 1.6)))
    if p > 2.0:
        k = ease((p - 2.0) / 0.6); x0 = 80 + (W - 160) / 4 * 2
        d.rectangle((x0 + 4, 1140, x0 + (W - 160) / 4 - 4, 1330), outline=YEL, width=int(2 + 6 * k))
    return im

# 1 · music rehearsal: one difficult passage, worked with attention
def scene1(t):
    im, d = base(1, PED + " · ensayo concentrado / práctica deliberada"); v = on(t, 2); p = pnt(t, 1)
    header(d, "COMO EN UN ENSAYO DE MÚSICA", "UN PASAJE", size=250)
    y0 = 900
    staff(d, 80, W - 80, y0, 1.0); notes(d, 80, W - 80, y0, 16, hi=2 if v > 1.6 else None)
    bw = (W - 160) / 4; x0 = 80 + bw * 2
    if v > 1.6:
        k = ease((v - 1.6) / 0.5)
        d.rectangle((x0 + 2, y0 - 70, x0 + bw - 2, y0 + 170), outline=INK, width=4)
        label(d, x0 + bw / 2, y0 - 120, "DIFÍCIL", YEL, 44)
        for side in (80, W - 80):          # the rest of the piece fades back
            pass
    if v > 2.6:                              # a loop drawn around the passage: attention, not repetition count
        k = ease((v - 2.6) / 1.2)
        loop = resample(arc(x0 + bw / 2, y0 + 50, bw * 0.95, 200, 200 - 340, 90, 230), step=3, seed=31, wob=2.0)
        pen(d, loop, k, 5, BLUE)
    if v > 3.4: d.text((540, 1520), "con atención", font=F(COND, 96), fill=INK, anchor="mm")
    return im

# 2 · one difficult passage = one difficult operation (Yael's sequence)
STEPS = [("1", "INSPECCIONA UN .Æ", YEL), ("2", "CORRIGE UN MANIFIESTO INVÁLIDO", BLUE), ("3", "VUELVE A CORRER LA PRUEBA", GRN), ("4", "ENSÉÑALO A ALGUIEN MÁS", INK)]
def scene2(t):
    im, d = base(2, PED); v = on(t, 3)
    header(d, "AQUÍ", "1 PASAJE = 1 OPERACIÓN", size=200)
    for j, (n, txt, c) in enumerate(STEPS):
        if v > 0.3 + 0.45 * j:
            y = 620 + 190 * j
            d.rectangle((60, y, 84, y + 140), fill=c)
            d.text((120, y + 70), n, font=F(COND, 130), fill=INK, anchor="lm")
            big(d, 210, y + 70, txt, 76, anchor="lm", maxw=W - 270)
    if v > 2.4: d.text((540, 1460), "· descansa · siguiente pasaje ·", font=F(MONO, 38), fill=GREY, anchor="mm")
    return im

# 3 · inspect a .æ: its root is root.json
ROOTLINES = ['{ "schema": "osw.ae/0.2",', '  "id": "ae://iaamano/pasaje-1",', '  "files": [ {', '    "path": "policy/publication.md",', '    "bytes": "30",', '    "sha256": "741d56c2…" } ],', '  "grants_authority": false }']
def scene3(t):
    im, d = base(3, "SPEC.md: .æ → root.json · osw.ae/0.2 · " + OSW); v = on(t, 4)
    header(d, "PASAJE 1 · INSPECCIONA", "PASAJE.Æ", size=230)
    tree = [("pasaje.æ", INK, 0), ("root.json", BLUE, 1), ("policy/publication.md", GREY, 1)]
    for j, (s, c, ind) in enumerate(tree):
        if v > 0.2 + 0.35 * j:
            y = 560 + 70 * j; x = 80 + 60 * ind
            if ind: d.line((x - 40, y - 34, x - 40, y + 2), fill=INK, width=3); d.line((x - 40, y + 2, x - 10, y + 2), fill=INK, width=3)
            d.text((x, y + 2), s, font=F(MONO, 44 if j < 2 else 36), fill=c, anchor="lm")
    if v > 1.6:
        y0 = 820; lh = 66
        d.rectangle((60, y0, W - 60, y0 + 50 + lh * len(ROOTLINES)), fill=PAPER2, outline=INK, width=4)
        d.text((W - 80, y0 - 14), "root.json", font=F(MONO, 26), fill=BLUE, anchor="rs")
        for i, l in enumerate(ROOTLINES[:int(1 + (v - 1.6) / 0.18)]):
            y = y0 + 30 + lh * i
            if i == 4 and v > 2.9: d.rectangle((70, y - 6, W - 70, y + lh - 14), fill=YEL)
            d.text((90, y), l, font=fit(l, MONO, 38, W - 200), fill=INK)
    return im

# 4 · the validator says: invalid (real output)
def scene4(t):
    im, d = base(4, OSW); v = on(t, 5)
    hy = header(d, "PASAJE 1 · EL VALIDADOR", "INVÁLIDO", size=250)
    d.text((60, hy + 24), "estructura: inválida · exit 1", font=F(MONO, 34), fill=RED)
    e0 = BAD["errors"][0].split(": ")[0]
    rows = [("$ python3 osw_pkg.py inspect pasaje.æ", TC), ('"valid": false,', TR), ('"signature": "absent",', TC),
            ('"errors": [', TC), ('  "' + e0 + '",', TR), ('  "byte length mismatch" ],', TR), ('"executed": false', TD)]
    term(d, 580, rows, (v + 0.3) * 70, size=32, lh=62)
    if v > 2.4:
        label(d, 540, 1360, "«bytes» = TEXTO, NO NÚMERO", ROSE, 56, fg=RED)
    return im

# 5 · fix one line
def scene5(t):
    im, d = base(5, OSW); v = on(t, 6)
    header(d, "PASAJE 1 · UNA LÍNEA", '"30" → 30', size=250)
    y0 = 640
    d.rectangle((60, y0, W - 60, y0 + 120), fill=ROSE, outline=INK, width=3)
    d.text((90, y0 + 60), '-   "bytes": "30",', font=F(MONO, 50), fill=RED, anchor="lm")
    if v > 1.3:
        # pen circles the quotes
        f = F(MONO, 50); x30 = 90 + d.textlength('-   "bytes": ', font=f); w30 = d.textlength('"30"', font=f)
        k = ease((v - 1.3) / 0.9)
        pen(d, resample(arc(x30 + w30 / 2, y0 + 60, w30 / 2 + 30, 160, 160 - 350, 80, 52), step=3, seed=41, wob=1.5), k, 5, BLUE)
    if v > 2.4:
        y1 = y0 + 170
        d.rectangle((60, y1, W - 60, y1 + 120), fill=SAGE, outline=INK, width=3)
        d.text((90, y1 + 60), '+   "bytes": 30,', font=F(MONO, 50), fill=GREEN, anchor="lm")
    if v > 3.0: d.text((540, 1250), "una corrección, nada más", font=F(COND, 84), fill=INK, anchor="mm")
    return im

# 6 · rerun: valid; 26 tests OK (real output)
def scene6(t):
    im, d = base(6, OSW + " · tests/test_acceptance.py"); v = on(t, 7)
    header(d, "PASAJE 1 · OTRA VEZ", "VÁLIDO", size=250)
    rows = [("$ python3 osw_pkg.py inspect pasaje.æ", TC), ('"valid": true,', TG), ('"errors": [],', TG), ('"executed": false', TD), ("", TC),
            ("$ python3 tests/test_acceptance.py", TC), (RAN, TC), ("OK", TG)]
    rv = (v + 0.2) * 60 if v < 1.6 else 160 + (v - 1.6) * 70
    term(d, 520, rows, rv, size=32, lh=60)
    if v > 3.2: label(d, 540, 1300, "26 PRUEBAS · OK", SAGE, 64, fg=GREEN)
    return im

# 7 · three separate answers
def scene7(t):
    im, d = base(7, "SPEC.md §5: structure · signature · human approval · " + OSW); v = on(t, 8)
    header(d, "TRES RESPUESTAS", "SEPARADAS", size=250)
    boxes = [("ESTRUCTURA", "válida", GREEN, SAGE), ("FIRMA", "ausente", GREY, PAPER2), ("APROBACIÓN HUMANA", "la inspección nunca la da", RED, ROSE)]
    marks = (0.0, 0.9, 1.6)
    for j, (a, b, c, bg) in enumerate(boxes):
        if v > marks[j]:
            y = 540 + 230 * j
            d.rectangle((60, y, W - 60, y + 190), fill=bg, outline=INK, width=4)
            big(d, 90, y + 20, a, 84, maxw=W - 180); d.text((90, y + 150), b, font=F(MONO, 38), fill=c, anchor="ls")
    if v > 2.8:
        d.text((60, 1300), "«Portable intelligence,", font=F(MONO, 36), fill=INK)
        d.text((60, 1350), " non-transferable authority.»", font=F(MONO, 36), fill=INK)
        d.text((60, 1420), "«.æ preserves the root.", font=F(MONO, 32), fill=BLUE)
        d.text((60, 1462), " .llm transports intelligence.»", font=F(MONO, 32), fill=BLUE)
        d.text((60, 1530), "— README de osw-package, según sus autores", font=F(MONO, 26), fill=GREY)
    return im

# 8 · explain it to a friend
def face(cx, cy, s, flip, seed):
    """one continuous line: profile with nose, eye and chin"""
    pts = [(0, -1.2), (0.55, -1.15), (0.85, -0.7), (0.9, -0.2), (1.15, 0.05), (0.9, 0.2), (0.92, 0.45), (0.8, 0.6), (0.85, 0.75),
           (0.55, 1.0), (0.2, 1.05), (0.2, 1.5), (-0.6, 1.5), (-0.7, 0.6), (-0.9, 0.0), (-0.7, -0.9), (0, -1.2)]
    f = -1 if flip else 1
    return resample([(cx + f * x * s, cy + y * s) for x, y in pts], step=3, seed=seed, wob=2.0)
def scene8(t):
    im, d = base(8, PED); v = on(t, 9); p = pnt(t, 8)
    header(d, "PASAJE 1 · ENSEÑA", "A UN AMIGO", size=250)
    pen(d, face(280, 1230, 170, False, 51), ease(p / 0.8), 6)
    pen(d, face(800, 1230, 170, True, 52), ease((p - 0.2) / 0.8), 6)
    for (x, y) in ((360, 1150), (720, 1150)): 
        if p > 0.8: d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=INK)
    if v > 0.3:
        d.rounded_rectangle((70, 560, W - 70, 880), 30, fill=CREAM, outline=INK, width=4)
        d.polygon([(330, 878), (420, 878), (360, 990)], fill=INK)
        d.text((110, 650), "«bytes» es un número,", font=F(COND, 84), fill=INK, anchor="lm")
        d.text((110, 770), "no un texto.", font=F(COND, 84), fill=BLUE, anchor="lm")
    if v > 1.4:   # the friend gets it: a check drawn in one line
        pen(d, resample([(880, 960), (920, 1010), (1010, 900)], step=3, seed=53, wob=1.0), ease((v - 1.4) / 0.4), 8, GREEN, tip=False)
    return im

# 9 · rest: silence beat
def scene9(t):
    im, d = base(9, PED); v = on(t, 10)
    header(d, "Y DESCANSA", "SILENCIO", size=250)
    y0 = 860; staff(d, 80, W - 80, y0, 1.0, color=GREY)
    # quarter rest drawn as one line
    rest = [(530, 850), (575, 905), (535, 955), (580, 1010), (545, 1000), (520, 1030), (560, 1075)]
    pen(d, resample(rest, step=2, seed=61, wob=0.8), ease(v / 0.8), 9)
    if v > 2.3:               # breathing circle during the silence
        u = v - 2.3; r = 90 + 50 * math.sin(min(1, u / 1.9) * math.pi)
        d.ellipse((540 - r, 1380 - r, 540 + r, 1380 + r), outline=BLUE, width=4)
    if v > 1.0: d.text((540, 1640), "antes del siguiente pasaje", font=F(MONO, 38), fill=GREY, anchor="mm")
    return im

# 10 · don't measure in tokens or commits
def scene10(t):
    im, d = base(10, PED); v = on(t, 11)
    header(d, "NO MIDAS EL APRENDIZAJE EN", "NI EN…", size=10) if False else None
    d.text((60, 160), "NO MIDAS EL APRENDIZAJE EN", font=F(MONO, 34), fill=BLUE)
    if v > 0.9: big(d, 54, 380, "TOKENS", 300)
    if v > 1.6: big(d, 54, 800, "COMMITS", 300)
    if v > 1.4: pen(d, resample([(40, 560), (W - 40, 470)], step=3, seed=71, wob=1.5), ease((v - 1.4) / 0.4), 12, RED, tip=False)
    if v > 2.2: pen(d, resample([(40, 980), (W - 40, 890)], step=3, seed=72, wob=1.5), ease((v - 2.2) / 0.4), 12, RED, tip=False)
    return im

# 11 · measure what you can do on your own
def scene11(t):
    im, d = base(11, "Película CC BY 4.0 · código GPL-3.0-or-later · approved_by_principal: false"); v = on(t, 12)
    d.text((60, 160), ">_ HUMAN://ROOT", font=F(MONO, 30), fill=BLUE)
    if v > -0.1: big(d, 54, 240, "MIDE LO QUE", 170)
    if v > 0.5: big(d, 54, 440, "PUEDES HACER", 170, BLUE)
    if v > 0.9: big(d, 54, 640, "SOLO.", 220, BLUE)
    if v > 1.3: pen(d, resample([(60, 920), (W - 60, 920)], step=3, seed=81, wob=1.0), ease((v - 1.3) / 0.6), 5, INK, tip=False)
    cr = [("pedagogía", "Yael Méndez · IA a Mano"), ("pasaje", "osw-package v0.2 · osw_pkg.py"), ("", "salida real · 2026-12-28"),
          ("voces", "wætz M2 +2.0 · Asimov F2 −1.5"), ("", "tiny-voca-latam es-419"), ("película", "Yæl Méndez · CC BY 4.0")]
    for j, (a, b) in enumerate(cr):
        if v > 1.5 + 0.1 * j:
            y = 1000 + 74 * j
            d.text((60, y), a, font=F(MONO, 30), fill=GREY); d.text((300, y), b, font=fit(b, MONO, 32, W - 360), fill=INK)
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
    d.text((W // 2, 110), "IA A MANO", font=fit("IA A MANO", COND, 140, W - 140), fill=LINE + (255,), anchor="mm")
    d.line((140, 200, W - 140, 200), fill=LINE + (255,), width=3)
    d.text((W // 2, 252), "un pasaje a la vez", font=fit("un pasaje a la vez", MONO, 36, W - 140), fill=LINE + (255,), anchor="mm")
    d.text((W // 2, 318), "pedagogía de Yæl Méndez · #IAaMano", font=fit("pedagogía de Yæl Méndez · #IAaMano", MONO, 30, W - 140), fill=(120, 170, 255, 255), anchor="mm")
    im.save(D / "card.png")

def finale():
    """æ dude Picasso draw → fade → neon (with hum) → crossfade → Biblia del Oso final card (L://, #IAaMano)."""
    card_png()
    subprocess.run(["python3", str(D / "oso_card.py"), "#IAaMano", str(D / "card_oso.png")], check=True)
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
    r0 = int((STARTS[10] + vodur(10) + 0.2) * SR); r1 = int(SCENES[9][1] * SR); gain[r0:r1] *= 0.15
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
