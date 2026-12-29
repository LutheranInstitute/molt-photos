#!/usr/bin/env python3
# æ://motion_pictures · make_film.py — script.json → voces → cuadros → MP4 9:16 + subtítulos (GPL-3.0-or-later)
#
#   python3 tools/make_film.py examples/hola-sala-es/script.json            → build/hola-sala-es/
#   python3 tools/make_film.py guion.json --out build/mi-peli --tts silent  (sin voces: solo para ver el cuadro)
#
# Salida (lista para `python3 tools/build.py add build/<slug>`):
#   video.mp4 (1080×1920, 30 fps, H.264/AAC, −16 LUFS) · captions.es.vtt (+ captions.en.vtt si el guion trae "en")
#   poster.png (1080×1920) · poster.jpg (720×1280) · film.json (guion con tiempos, voces, fuentes, licencia) · vo/ (voces)
#
# Todo local y gratis ($0): Python + Pillow, ffmpeg, Node + tiny-voca-latam en CPU. Nada lee /workspace:
# las rutas salen de este archivo (pathlib) o de la línea de comandos.
#
# TTS: cloná https://github.com/LutheranInstitute/tiny-voca-latam junto a tu fork y corré `npm install` en su carpeta tools/.
# Este script lo busca en --tts-render, en $TINY_VOCA_RENDER o en ../tiny-voca-latam/tools/render.mjs (al lado del repo).
# La primera vez descarga el modelo tiny-voca-es (~21 MB, Apache-2.0) de Hugging Face y lo guarda en su .cache/.
import argparse, datetime, json, math, os, pathlib, random, re, shutil, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent
from PIL import Image, ImageDraw, ImageFont  # pip install -r requirements.txt

def run(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], check=True, **kw)

def dur(path):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True)
    return float(o.stdout.strip())

def lufs(path):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", o.stderr)
    return float(m[-1]) if m else None

def has_filter(name):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True)
    return re.search(r"\s" + name + r"\s", o.stdout) is not None

# ------------------------------------------------------------------------------------------------ guion
def load(script_path, cfg):
    S = json.loads(pathlib.Path(script_path).read_text(encoding="utf-8"))
    cast = cfg["voices"]["cast"]
    lines = S["lines"]
    for i, l in enumerate(lines):
        l.setdefault("n", i + 1)
        assert l.get("who") in cast, f"línea {l['n']}: who debe ser uno de {list(cast)} (sala.config.json → voices.cast)"
        l["spk"] = cast[l["who"]]["speaker"]
        l["tts_input"] = l.get("tts_input") or l.get("say") or l["es"]
    assert re.fullmatch(r"[a-z0-9][a-z0-9-]*", S["slug"]), "slug: minúsculas, números y guiones (ej. mi-peli-es)"
    return S

# ------------------------------------------------------------------------------------------------ voces
def find_render(arg):
    for c in (arg, os.environ.get("TINY_VOCA_RENDER"), REPO.parent / "tiny-voca-latam" / "tools" / "render.mjs", REPO / "tiny-voca-latam" / "tools" / "render.mjs"):
        if c and pathlib.Path(c).exists():
            return pathlib.Path(c).resolve()
    sys.exit("No encuentro tiny-voca-latam. Cloná https://github.com/LutheranInstitute/tiny-voca-latam al lado del repo, "
             "corré `npm install` en tiny-voca-latam/tools y volvé a probar (o pasá --tts-render RUTA/render.mjs).")

def voices(S, out, cfg, mode, render_arg):
    vo = out / "vo"; vo.mkdir(parents=True, exist_ok=True)
    cast = cfg["voices"]["cast"]
    if mode == "silent":   # vista previa sin TTS: silencio con la duración aproximada de cada línea
        for l in S["lines"]:
            d = max(1.2, 0.075 * len(l["tts_input"]))
            run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", f"{d:.2f}", vo / f"{l['n']:02d}-{l['who']}.wav"])
        return
    render = find_render(render_arg)
    env = dict(os.environ, TINY_VOCA_RENDER=str(render), VO_SPEED=str(cfg["voices"].get("speed", 1.15)))
    # vo_render.mjs reads <dir>/script.json; give it the normalised lines in a scratch dir
    tmp = pathlib.Path(tempfile.mkdtemp()); (tmp / "script.json").write_text(json.dumps(S["lines"], ensure_ascii=False), encoding="utf-8")
    run(["node", HERE / "vo_render.mjs", tmp], env=env)
    rb = has_filter("rubberband")
    if not rb: print("aviso: ffmpeg sin rubberband; uso asetrate+atempo para el tono (suena un poco distinto)")
    trim = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse,"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse,afade=t=in:d=0.01")
    for l in S["lines"]:
        st = float(cast[l["who"]].get("semitones", 0)); k = 2 ** (st / 12)
        src = tmp / "vo" / f"raw-{l['n']:02d}-{l['spk']}.wav"; dst = vo / f"{l['n']:02d}-{l['who']}.wav"
        shift = (f"rubberband=pitch={k:.6f}:formant=shifted:pitchq=quality" if rb else f"asetrate=24000*{k:.6f},aresample=24000,atempo={1/k:.6f}")
        run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"{shift},{trim}", "-ar", "24000", "-ac", "1", dst])
    shutil.rmtree(tmp, ignore_errors=True)

# ------------------------------------------------------------------------------------------------ línea de tiempo
INTRO, GAP, TAIL = 1.6, 0.35, 0.4

def timeline(S, out, cfg):
    t = INTRO; rows = []
    for l in S["lines"]:
        d = round(dur(out / "vo" / f"{l['n']:02d}-{l['who']}.wav"), 3)
        rows.append({"n": l["n"], "start": round(t, 3), "end": round(t + d, 3)}); t += d + GAP
    fin_start = round(t - GAP + TAIL, 3)
    total = round(fin_start + float(cfg["final_card"].get("seconds", 2.5)), 3)
    return rows, fin_start, total

# ------------------------------------------------------------------------------------------------ audio
def mix(S, rows, total, out, cfg):
    target = float(cfg["film_spec"].get("lufs", -16))
    ins, flt = [], []
    for i, (l, r) in enumerate(zip(S["lines"], rows)):
        ins += ["-i", out / "vo" / f"{l['n']:02d}-{l['who']}.wav"]
        ms = int(r["start"] * 1000); flt.append(f"[{i}:a]aresample=48000,adelay={ms}|{ms}[a{i}]")
    n = len(rows)
    # a soft bed (two low sines, −30 dB) so the pauses are not dead air; original, procedural, CC BY 4.0 with the film
    ins += ["-f", "lavfi", "-t", f"{total}", "-i", "sine=f=110:r=48000", "-f", "lavfi", "-t", f"{total}", "-i", "sine=f=164.8:r=48000"]
    flt.append(f"[{n}:a][{n+1}:a]amix=inputs=2:normalize=0,volume=0.02,afade=t=in:d=1,afade=t=out:st={max(0, total-1.2):.2f}:d=1.2[bed]")
    flt.append("".join(f"[a{i}]" for i in range(n)) + f"[bed]amix=inputs={n+1}:normalize=0:duration=longest,apad,atrim=0:{total}[m]")
    pre = out / "premix.wav"
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(flt), "-map", "[m]", "-ac", "2", "-ar", "48000", pre])
    # loudness: measure, apply the gain, limit; one correction pass if still off by > 0.5 LU
    final = out / "mix16.wav"; g = target - (lufs(pre) or target)
    for _ in range(2):
        run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false", "-ar", "48000", final])
        got = lufs(final)
        if got is None or abs(got - target) <= 0.5: break
        g += target - got
    return final, lufs(final)

# ------------------------------------------------------------------------------------------------ cuadros (línea Picasso)
def hexrgb(h):
    h = h.lstrip("#"); h = "".join(c * 2 for c in h) if len(h) == 3 else h
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

class Painter:
    def __init__(self, S, cfg):
        sp = cfg["film_spec"]; self.W, self.H = sp["width"], sp["height"]
        c = cfg["colors"]; self.paper, self.ink = hexrgb(c["film_paper"]), hexrgb(c["film_ink"])
        self.acc = [hexrgb(c["y"]), hexrgb(c["b"]), hexrgb(c["g"])]; self.red = hexrgb(c["rubric"]); self.blue = hexrgb(c["b"])
        self.ft = str(REPO / cfg["fonts"]["title"]); self.fm = str(REPO / cfg["fonts"]["mono"])
        self.cfg, self.S = cfg, S
        self.addr = cfg["sala"].get("address_prefix", "") + S["slug"]

    def font(self, path, size): return ImageFont.truetype(path, size)

    def wrap(self, text, path, size, maxw):
        f = self.font(path, size); words, lines, cur = text.split(), [], ""
        for w in words:
            t = (cur + " " + w).strip()
            if f.getlength(t) <= maxw or not cur: cur = t
            else: lines.append(cur); cur = w
        if cur: lines.append(cur)
        return f, lines

    def fit(self, text, path, maxw, maxh, big=150, small=56):
        for size in range(big, small - 1, -4):
            f, ls = self.wrap(text, path, size, maxw)
            if all(f.getlength(x) <= maxw for x in ls) and len(ls) * size * 1.02 <= maxh: return f, ls, size
        f, ls = self.wrap(text, path, small, maxw); return f, ls, small

    def base(self, who_label=None):
        im = Image.new("RGB", (self.W, self.H), self.paper); d = ImageDraw.Draw(im)
        for x in range(0, self.W, 60): d.line([(x, 0), (x, self.H)], fill=tuple((a * 9 + b) // 10 for a, b in zip(self.paper, self.blue)), width=1)
        for y in range(0, self.H, 60): d.line([(0, y), (self.W, y)], fill=tuple((a * 9 + b) // 10 for a, b in zip(self.paper, self.blue)), width=1)
        for i, col in enumerate(self.acc): d.rectangle([60, 70 + i * 46, 98, 108 + i * 46], fill=col)
        d.text((122, 70), self.cfg.get("mark", "æ"), font=self.font(self.ft, 128), fill=self.ink)
        d.text((60, 230), ">_ " + self.addr, font=self.font(self.fm, 30), fill=self.ink)
        d.line([(60, 285), (self.W - 60, 285)], fill=self.ink, width=5)
        if who_label: d.text((60, 320), who_label, font=self.font(self.fm, 34), fill=self.red)
        return im

    def path(self, seed):
        # one continuous line: a smooth wandering curve across the lower band (different for every line)
        rnd = random.Random(seed); pts = []; N = 360
        a = [rnd.uniform(0.6, 1.6) for _ in range(3)]; ph = [rnd.uniform(0, 6.28) for _ in range(3)]
        for i in range(N + 1):
            u = i / N; x = 80 + u * (self.W - 160) + 70 * math.sin(6.28 * a[0] * u * 2 + ph[0])
            y = 1560 + 140 * math.sin(6.28 * a[1] * u + ph[1]) + 70 * math.sin(6.28 * a[2] * u * 3 + ph[2])
            pts.append((x, y))
        return pts

    def card(self, text, who_label, seed):
        im = self.base(who_label); d = ImageDraw.Draw(im)
        f, ls, size = self.fit(text.upper(), self.ft, self.W - 120, 900)
        y = 420
        for x in ls: d.text((60, y), x, font=f, fill=self.ink); y += int(size * 1.02)
        return im, self.path(seed)

    def draw_line(self, im, pts, p, accent):
        d = ImageDraw.Draw(im); k = max(2, int(len(pts) * min(1, p)))
        d.line(pts[:k], fill=self.ink, width=7, joint="curve")
        x, y = pts[k - 1]; d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=accent)
        return im

    def title(self):
        im = self.base(); d = ImageDraw.Draw(im)
        f, ls, size = self.fit(self.S["title"].upper(), self.ft, self.W - 120, 700, big=190)
        y = 600
        for x in ls: d.text((60, y), x, font=f, fill=self.ink); y += int(size * 1.0)
        if self.S.get("tag"): d.text((60, y + 30), self.S["tag"], font=self.font(self.fm, 40), fill=self.red)
        return im

    def final(self):
        fc = self.cfg["final_card"]; im = Image.new("RGB", (self.W, self.H), self.paper); d = ImageDraw.Draw(im)
        for i, col in enumerate(self.acc): d.rectangle([self.W // 2 - 120 + i * 90, 640, self.W // 2 - 60 + i * 90, 700], fill=col)
        tag = self.S.get("tag") or fc.get("tag", "")
        f = self.font(self.ft, 120)
        while f.getlength(tag) > self.W - 120 and f.size > 40: f = self.font(self.ft, f.size - 6)
        d.text((self.W // 2, 900), tag, font=f, fill=self.red, anchor="mm")
        y = 1060
        for i, t in enumerate(fc.get("lines", [])):
            ff = self.font(self.ft if i == 0 else self.fm, 76 if i == 0 else 44)
            while ff.getlength(t) > self.W - 120 and ff.size > 24: ff = self.font(ff.path, ff.size - 4)
            d.text((self.W // 2, y), t, font=ff, fill=self.ink, anchor="mm"); y += 100
        return im

def render_video(S, rows, fin_start, total, mixwav, out, cfg):
    P = Painter(S, cfg); fps = cfg["film_spec"]["fps"]; cast = cfg["voices"]["cast"]
    cards = []
    for i, (l, r) in enumerate(zip(S["lines"], rows)):
        c = cast[l["who"]]; lab = f"{c['name'].upper()} · {c['speaker']} {c.get('semitones', 0):+.1f}"
        im, pts = P.card(l["es"], lab, seed=f"{S['slug']}-{l['n']}")
        nxt = rows[i + 1]["start"] if i + 1 < len(rows) else fin_start
        cards.append((r["start"] - (0.15 if i else 0), nxt, im, pts, P.acc[i % 3], r["end"] - r["start"]))
    title, fin = P.title(), P.final()
    pic = out / "picture.mp4"
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{P.W}x{P.H}", "-r", str(fps), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-tune", "animation", "-pix_fmt", "yuv420p", str(pic)], stdin=subprocess.PIPE)
    poster = None
    for k in range(int(math.ceil(total * fps))):
        t = k / fps
        if t < cards[0][0]: fr = title
        elif t >= fin_start: fr = fin
        else:
            s0, s1, im, pts, acc, sd = next(c for c in cards if c[0] <= t < c[1]) if any(c[0] <= t < c[1] for c in cards) else cards[-1]
            p = (t - s0) / max(0.8, sd * 0.9)
            fr = P.draw_line(im.copy(), pts, p, acc)
            if poster is None and p >= 1: poster = fr
        enc.stdin.write(fr.tobytes())
    enc.stdin.close(); enc.wait(); assert enc.returncode == 0, "ffmpeg (frames) failed"
    (poster or title).save(out / "poster.png"); (poster or title).resize((720, 1280), Image.LANCZOS).save(out / "poster.jpg", quality=86)
    # final mux: crf 28 for line animation; step up crf until under max_bytes
    mp4 = out / "video.mp4"
    for crf in (28, 31, 34):
        run(["ffmpeg", "-v", "error", "-y", "-i", pic, "-i", mixwav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
             "-tune", "animation", "-pix_fmt", "yuv420p", "-r", str(fps), "-c:a", "aac", "-b:a", "96k", "-ar", "48000", "-t", f"{total}", "-movflags", "+faststart", mp4])
        if mp4.stat().st_size <= cfg["film_spec"].get("max_bytes", 3_000_000): break
    pic.unlink()
    return mp4

# ------------------------------------------------------------------------------------------------ subtítulos
def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60); return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"

def captions(S, rows, total, out):
    langs = ["es"] + (["en"] if all(l.get("en") for l in S["lines"]) else [])
    for lang in langs:
        o = ["WEBVTT", ""]
        for i, (l, r) in enumerate(zip(S["lines"], rows)):
            nxt = rows[i + 1]["start"] - 0.05 if i + 1 < len(rows) else total
            o += [str(l["n"]), f"{ts(r['start'])} --> {ts(min(r['end'] + 0.3, nxt))}", l[lang], ""]
        (out / f"captions.{lang}.vtt").write_text("\n".join(o), encoding="utf-8")
    return langs

# ------------------------------------------------------------------------------------------------ film.json
def film_json(S, rows, out, cfg, tts_mode, langs):
    cast = cfg["voices"]["cast"]; acc = cfg["voices"].get("accent", "es-419"); who_used = list(dict.fromkeys(l["who"] for l in S["lines"]))
    vmodel = f"{cfg['voices'].get('tts', 'tiny-voca-latam')} {acc}" if tts_mode == "tiny-voca" else "silencio (vista previa, --tts silent)"
    voices = [{"id": w, "character": w, "voice": f"{cast[w]['speaker']} {cast[w].get('semitones', 0):+.1f}", "language": acc,
               "model": vmodel, "model_url": cfg["voices"].get("tts_url"), "short": vmodel, "short_license": "GPL-3.0 · modelo base Apache-2.0"} for w in who_used]
    script = [{"n": l["n"], "start": r["start"], "end": r["end"], "speaker": f"{cast[l['who']]['speaker']} {cast[l['who']].get('semitones', 0):+.1f}",
               "character": l["who"], "text": {k: l[k] for k in ("es", "en") if l.get(k)}, "tts_input": l["tts_input"]} for l, r in zip(S["lines"], rows)]
    src = list(S.get("sources", [])) + [
        {"what": "voces sintéticas: " + vmodel + " en CPU, tono por semitonos (ffmpeg)", "credit": "LutheranInstitute/tiny-voca-latam", "license": "GPL-3.0-or-later · modelo base Apache-2.0"},
        {"what": "cuadros de línea continua y fondo sonoro procedural, tools/make_film.py (Pillow + ffmpeg)", "credit": S.get("author", cfg["sala"].get("principal", "")), "license": cfg["license"].get("label", "CC BY 4.0")},
        {"what": "tipografías: " + ", ".join(pathlib.Path(v).stem for v in cfg["fonts"].values()), "credit": "URW++ / JetBrains", "license": "AGPL-3.0 con excepción de fuentes / OFL-1.1"}]
    F = {"slug": S["slug"], "title": S["title"], "subtitle": S.get("subtitle", S["title"]), "tag": S.get("tag"), "language": S.get("language", "es-419"),
         "cast": [{"id": w, "credit": cast[w]["name"], "voice": f"{cast[w]['speaker']}"} for w in who_used],
         "cast_note": "voces de " + " y ".join(f"{cast[w]['name']} ({cast[w]['speaker']} {cast[w].get('semitones', 0):+.1f})" for w in who_used),
         "voices": voices, "script": script, "captions": langs,
         "script_note": "Guion de " + str(pathlib.Path(S.get("_path", "script.json")).name) + "; tts_input es lo que leyó el sintetizador, text.es el subtítulo." +
                        (" Subtítulos EN incluidos." if "en" in langs else ""),
         "molt": ["🛬 guion: script.json", f"💧 voz: {vmodel}", "🦞 muda: tarjetas de línea continua, 30 fps, 1080×1920", "🧶 tejido: voces + fondo, −16 LUFS", "📟 recibo: manifest.json"],
         "sources": src, "created": datetime.date.today().isoformat(), "built_by": "tools/make_film.py + tools/build.py add"}
    if S.get("notes"): F["notes"] = S["notes"]
    (out / "film.json").write_text(json.dumps(F, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

# ------------------------------------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser(description="script.json → película 9:16 con voces y subtítulos")
    ap.add_argument("script"); ap.add_argument("--out", help="carpeta de salida (por defecto build/<slug>)")
    ap.add_argument("--config", default=str(REPO / "sala.config.json"))
    ap.add_argument("--tts", choices=["tiny-voca", "silent"], default="tiny-voca"); ap.add_argument("--tts-render", help="ruta a tiny-voca-latam/tools/render.mjs")
    a = ap.parse_args()
    for tool in ("ffmpeg", "ffprobe") + (("node",) if a.tts == "tiny-voca" else ()):
        if not shutil.which(tool): sys.exit(f"falta {tool}: instalalo y volvé a probar")
    cfg = json.loads(pathlib.Path(a.config).read_text(encoding="utf-8"))
    S = load(a.script, cfg); S["_path"] = a.script
    out = pathlib.Path(a.out or REPO / "build" / S["slug"]).resolve(); out.mkdir(parents=True, exist_ok=True)
    print("1/5 voces…", flush=True); voices(S, out, cfg, a.tts, a.tts_render)
    rows, fin_start, total = timeline(S, out, cfg)
    print("2/5 mezcla…", flush=True); mixwav, L = mix(S, rows, total, out, cfg)
    print("3/5 cuadros + video…", flush=True); mp4 = render_video(S, rows, fin_start, total, mixwav, out, cfg)
    print("4/5 subtítulos…", flush=True); langs = captions(S, rows, total, out)
    print("5/5 film.json…", flush=True); film_json(S, rows, out, cfg, a.tts, langs)
    for f in ("premix.wav",): (out / f).unlink(missing_ok=True)
    print(json.dumps({"out": str(out), "video": mp4.name, "seconds": round(dur(mp4), 2), "bytes": mp4.stat().st_size, "lufs": L, "captions": langs,
                      "next": f"python3 tools/build.py add {os.path.relpath(out, REPO)}"}, ensure_ascii=False))

if __name__ == "__main__":
    main()
