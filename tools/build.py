#!/usr/bin/env python3
# æ://motion_pictures · molt.photos — static builder (GPL-3.0-or-later)
# Publishes films into the sala: manifest, WebVTT captions, film page, cartelera card, motion_pictures.json, sw.js.
# Usage (paths are repo-relative; nothing here reads /workspace):
#   python3 tools/build.py add build/<slug>        publish a film made by tools/make_film.py into films/<slug>/
#   python3 tools/build.py brand                   apply sala.config.json colours to assets/sala.css and assets/icon.svg
#   python3 tools/build.py legacy                  Institute only: rebuild the 12 original films from $AE_WORK (see tools/legacy_films.py)
#   --root DIR                                     repo root (default: the folder above tools/)
# Needs: python3, ffprobe.
import argparse, datetime, hashlib, html, json, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CREATED = "2026-11-29"

def load_config(root):
    """sala.config.json at the repo root: the one place for a sala's name, colours, fonts, voices, final card and licence."""
    f = pathlib.Path(root) / "sala.config.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
CFG = load_config(ROOT)
SALA = CFG.get("sala", {})
REPO = SALA.get("repo", "https://github.com/LutheranInstitute/molt-photos")

VOICES = {
    "F2-en": {"character": "waetz", "voice": "F2", "nickname": "nous girl", "language": "en",
              "model": "tiny-voca (4.5M params, English)", "model_url": "https://huggingface.co/n4ze3m/tiny-voca",
              "short": "tiny-voca EN", "short_license": "Apache-2.0", "model_license": "Apache-2.0", "runtime": "on-device (onnxruntime-web) via aeee-lab voice.html"},
    "M2-en": {"character": "asimov", "voice": "M2", "nickname": "hermes-agent", "language": "en",
              "model": "tiny-voca (4.5M params, English)", "model_url": "https://huggingface.co/n4ze3m/tiny-voca",
              "short": "tiny-voca EN", "short_license": "Apache-2.0", "model_license": "Apache-2.0", "runtime": "on-device (onnxruntime-web) via aeee-lab voice.html"},
    "F2-es": {"character": "waetz", "voice": "F2", "language": "es-419",
              "model": "tiny-voca-latam (tiny-voca-es + LATAM pronunciation map)",
              "model_url": "https://github.com/LutheranInstitute/tiny-voca-latam",
              "model_license": "GPL-3.0-or-later (code/demo); underlying tiny-voca-es model Apache-2.0",
              "short": "tiny-voca-latam es-419", "short_license": "GPL-3.0 · modelo base Apache-2.0"},
    "M2-es": {"character": "asimov", "voice": "M2", "language": "es-419",
              "model": "tiny-voca-latam (tiny-voca-es + LATAM pronunciation map)",
              "model_url": "https://github.com/LutheranInstitute/tiny-voca-latam",
              "model_license": "GPL-3.0-or-later (code/demo); underlying tiny-voca-es model Apache-2.0",
              "short": "tiny-voca-latam es-419", "short_license": "GPL-3.0 · modelo base Apache-2.0"},
}
NAMES = {"waetz": "wætz", "asimov": "Asimov", "nous": "nous girl", "hermes": "hermes-agent", "menlo": "menlo-research", "duo": "wætz + Asimov"}
NAMES.update({k: v["name"] for k, v in CFG.get("voices", {}).get("cast", {}).items() if v.get("name")})
def nm(c): return NAMES.get(c, c)
VOICE_NOTE = ("Built-in synthetic speakers of open models. No person's voice was cloned. "
              "Consent records of the upstream training speakers were not re-verified for this release.")


LIC = {"films": "CC-BY-SA-4.0", "code": "GPL-3.0-or-later", "decision": "pending Yael Méndez (principal)",
       "voice_models": {"tiny-voca": "Apache-2.0", "tiny-voca-es": "Apache-2.0", "tiny-voca-latam": "GPL-3.0-or-later"},
       "asimov_renders": "CERN-OHL-S-2.0 (Asimov 1 © Menlo Research)"}
RULES = ["Ninguna voz se clona sin permiso de la persona.",
         "Evidence ≠ Authority: Yael aprueba el corte final.",
         "Many agents. One principal. HUMAN://ROOT."]

def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

def probe(p):
    o = json.loads(subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(p)],
                                  capture_output=True, text=True).stdout)
    v = next(s for s in o["streams"] if s["codec_type"] == "video")
    return round(float(o["format"]["duration"]), 2), v["width"], v["height"], int(o["format"]["size"])

def ts(t):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"

def vtt(script, lang):
    out = ["WEBVTT", ""]
    for ln in script:
        if lang in ln["text"]:
            out += [str(ln["n"]), f"{ts(ln['start'])} --> {ts(ln['end'] + 0.3)}", ln["text"][lang], ""]
    return "\n".join(out)

E = html.escape
CSP = ("default-src 'self'; img-src 'self'; media-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; "
       "connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'")

def head(title, rel, desc):
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<meta name="description" content="{E(desc)}">
<meta name="theme-color" content="{CFG.get('colors', {}).get('paper', '#f3eee3')}">
<title>{E(title)}</title>
<link rel="icon" href="{rel}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{rel}assets/sala.css">
</head>
"""

def stack(rel):
    return f'<a class="mark" href="{rel}index.html" aria-label="sala"><span class="sq y"></span><span class="sq b"></span><span class="sq g"></span><b>{E(CFG.get("mark", "æ"))}</b></a>'

def topbar(rel, right):
    return f"""<header class="top">{stack(rel)}<div class="addr"><span>{E(SALA.get("name", "æ://motion_pictures"))}</span><span class="dot">·</span><span>{E(SALA.get("domain", "molt.photos"))}</span></div><div class="pr">&gt;_ {E(right)}</div></header>"""

INK = ('<svg class="ink" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 C40 30 50 30 70 30 S100 6 115 30 S140 56 155 30 S175 4 190 30 '
       'S210 52 225 30 S250 10 262 30 S290 30 330 30 S350 2 368 30 S392 58 410 30 S432 12 446 30 S470 30 600 30"/></svg>')

def fmt(d):
    return f"{int(d // 60)}:{d % 60:04.1f}"

def legacy_build():
    """Institute only: regenerates the 12 original films and the whole sala from the workshop ($AE_WORK).
    It rewrites motion_pictures.json and index.html from those 12 films only, so films published later with `add` would
    drop out of the cartelera. Prefer `add` for anything new."""
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    from legacy_films import FILMS, WAETZ_SRC, ASIMOV_SRC, VOICES as _V, NAMES as _N
    VOICES.update(_V); NAMES.update(_N)   # legacy data registers its extra voices on the imported module's dicts
    cast = {
        "waetz": {"format": "ae.cast/0.1", "id": "waetz", "name": "wætz", "role": {"es": "voz raíz · la idea", "en": "root voice · the idea"},
                  "billing": "house star / host", "sheet": "waetz-model-sheet-jade.png (crop: assets/waetz.webp)",
                  "sheet_source": "/workspace/work/sheets/waetz-model-sheet-jade.png", "canon": "jade green shell, cream helmet head, black visor with cyan crescent eyes and smile, brown leather apron/overalls with stitched æ",
                  "voices": {"en": VOICES["F2-en"], "es-419": VOICES["F2-es"]}, "voice_note": VOICE_NOTE, "rights": WAETZ_SRC},
        "asimov": {"format": "ae.cast/0.1", "id": "asimov", "name": "Asimov", "role": {"es": "voz de construcción · el plan", "en": "build voice · the plan"},
                   "billing": "house star / host", "sheet": "asimov-model-sheet.png (crop: assets/asimov.webp, pose 'saluda')",
                   "sheet_source": "/workspace/work/sheets/asimov-model-sheet.png", "canon": "dark graphite shell, rounded helmet head, bone/beige forearms, shins and shoulder caps; 25-DOF humanoid; gate: human hold before acting",
                   "voices": {"en": VOICES["M2-en"], "es-419": VOICES["M2-es"]}, "voice_note": VOICE_NOTE, "rights": ASIMOV_SRC},
    }
    (ROOT / "cast").mkdir(exist_ok=True)
    for k, v in cast.items():
        (ROOT / "cast" / f"{k}.json").write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n")

    index = []
    for F in FILMS:
        d = ROOT / "films" / F["slug"]; mp4 = d / "video.mp4"
        dur, w, h, size = probe(mp4); h256 = sha(mp4)
        assert h256 == sha(F["src"]), "video.mp4 differs from source " + F["src"]
        for lang in ("es", "en"):
            (d / f"captions.{lang}.vtt").write_text(vtt(F["script"], lang) + "\n")
        m = {"format": "ae.motion_picture/0.1", "slug": F["slug"], "address": f"æ://motion_pictures/{F['slug']}",
             "public_view": f"https://molt.photos/{F['slug']}", "title": F["title"], "subtitle": F["title_alt"],
             "duration": dur, "video": {"file": "video.mp4", "width": w, "height": h, "bytes": size, "container": "mp4/h264+aac"},
             "poster": "poster.jpg", "poster_png": F.get("poster_png"), "derived_from": F.get("derived_from"), "language": F["language"], "cast": F["cast"], "cast_note": F.get("cast_note"),
             "voices": [dict(VOICES[v], id=v) for v in F["voices"]], "voice_note": VOICE_NOTE,
             "captions": {"es": "captions.es.vtt", "en": "captions.en.vtt"},
             "script": F["script"], "script_note": F["script_note"], "molt": F["molt"],
             "license": F.get("license", LIC), "credits": F.get("credits"), "sha256": h256, "approved_by_principal": False,
             "receipt": {"emoji": "📟", "script": "script[] in this manifest", "voices_models": [VOICES[v]["model"] + " · " + VOICES[v]["voice"] for v in F["voices"]],
                         "sources": F["sources"], "license": F.get("license", LIC), "sha256": h256, "sha256_of": "video.mp4", "master": F.get("derived_from"),
                         "approved_by_principal": False, "principal": "Yael Méndez", "rules": RULES,
                         "created": F.get("created", CREATED), "built_by": "Hark (agent) for Yael Méndez · tools/build.py"}}
        if F.get("notes"): m["notes"] = F["notes"]
        for k in ("poster_png", "credits"):
            if m.get(k) is None: m.pop(k, None)
        (d / "manifest.json").write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n")
        (d / "index.html").write_text(film_page(m, F))
        index.append({"slug": F["slug"], "address": m["address"], "title": F["title"], "subtitle": F["title_alt"], "duration": dur,
                      "language": F["language"], "cast": [c["id"] for c in F["cast"]], "manifest": f"films/{F['slug']}/manifest.json",
                      "page": f"films/{F['slug']}/", "cast_note": F.get("index_cast_note") or ("voces de wætz y Asimov" if F.get("cast_note") else None), "poster": f"films/{F['slug']}/poster.jpg", "sha256": h256, "approved_by_principal": False,
                      **({"license": F["license"]["film"]} if F.get("license") else {})})
    mp = {"format": "ae.motion_pictures/0.1", "name": "æ://motion_pictures", "public": "https://molt.photos/ (DNS pending)",
          "mirror": "https://lutheraninstitute.github.io/molt-photos/", "principle": "Motion = state.",
          "states": ["🛬", "💧", "🦞", "🧶", "📟"], "house_stars": ["waetz", "asimov"], "cast": ["cast/waetz.json", "cast/asimov.json"],
          "season": 1, "films": index, "license": LIC, "rules": RULES, "updated": "2026-12-01", "cast_current": {"waetz": "M2 +2.0 (test pilot)", "asimov": "F2 −1.5 (body)", "since": "elenco-es, 2026-11-30", "source": "cli.llc; Yael"}}
    (ROOT / "motion_pictures.json").write_text(json.dumps(mp, ensure_ascii=False, indent=1) + "\n")
    (ROOT / "index.html").write_text(sala(index))
    shell = ["./", "index.html", "assets/sala.css", "assets/sala.js", "assets/icon.svg", "assets/waetz.webp", "assets/asimov.webp",
             "fonts/NimbusSansNarrow-Bold.otf", "fonts/JetBrainsMono.ttf", "motion_pictures.json", "cast/waetz.json", "cast/asimov.json"]
    for f in index:
        b = "films/" + f["slug"] + "/"
        shell += [b, b + "index.html", b + "poster.jpg", b + "manifest.json", b + "captions.es.vtt", b + "captions.en.vtt"]
    sw = (ROOT / "tools" / "sw.template.js").read_text().replace("/*SHELL*/[]", json.dumps(shell)).replace("__VER__", hashlib.sha256("".join(sha(ROOT / x) for x in ("motion_pictures.json", "assets/sala.css", "assets/sala.js", "index.html")).encode()).hexdigest()[:12])
    (ROOT / "sw.js").write_text(sw)

def sala(index):
    cards = []
    for f in index:
        cast = f.get("cast_note") or " · ".join(nm(c) for c in f["cast"])
        cards.append(f"""<a class="card" href="films/{f['slug']}/">
<span class="poster"><img src="films/{f['slug']}/poster.jpg" alt="{E(f['title'])}" loading="lazy" width="720" height="1280"></span>
<span class="meta"><span class="slug">/{E(f['slug'])}</span><span class="t{' long' if ((' ' not in f['title'] and len(f['title']) > 14) or max(len(w) for w in f['title'].split()) > 12) else ''}">{E(f['title']).replace('opensourcesince', 'opensource<wbr>since')}</span><span class="s">{E(f['subtitle'])}</span>
<span class="row"><span class="tag">{E(f['language'])}</span><span class="tag">{fmt(f['duration'])}</span><span class="tag pend">corte sin aprobar</span></span>
<span class="cast">{cast}</span></span></a>""")
    return head("æ://motion_pictures · molt.photos — la sala", "", "Sala de cine de æ://motion_pictures: wætz y Asimov presentan la primera temporada.") + f"""<body>
{topbar('', 'sala')}
<main>
<section class="hero">
<p class="kick">&gt;_ temporada 01 · la sala</p>
<h1>Motion<br>= state.</h1>
<p class="lede">Cada película es una muda: una secuencia de estados que se suelta cuadro a cuadro. Tus anfitriones esta noche:</p>
<div class="hosts">
<figure class="host"><img src="assets/waetz.webp" alt="wætz, robot jade con delantal de cuero" width="260" height="435"><figcaption><b>wætz</b><span>voz raíz · la idea</span><q>¿Qué onda? Tengo una idea.</q></figcaption></figure>
<figure class="host"><img src="assets/asimov.webp" alt="Asimov saludando" width="210" height="365"><figcaption><b>Asimov</b><span>voz de construcción · el plan</span><q>Yo propongo un plan. Tú decides.</q></figcaption></figure>
</div>
{INK}
<ol class="molt" aria-label="estados de una muda">
<li><i>🛬</i><span>llega</span></li><li><i>💧</i><span>voz</span></li><li><i>🦞</i><span>muda</span></li><li><i>🧶</i><span>teje</span></li><li><i>📟</i><span>recibo</span></li>
</ol>
</section>
<section id="cartelera">
<h2>Cartelera</h2>
<p class="sub">&gt;_ æ://motion_pictures/&lt;slug&gt; → manifiesto · molt.photos/&lt;slug&gt; → vista pública</p>
<div class="grid">
{''.join(cards)}
</div>
</section>
<section id="elenco">
<h2>Elenco</h2>
<div class="cast2">
<article class="person"><img src="assets/waetz.webp" alt="" width="260" height="435" loading="lazy"><div><h3>wætz</h3><p class="role">voz raíz · la idea</p>
<dl><dt>EN</dt><dd>tiny-voca F2 “nous girl”</dd><dt>ES</dt><dd>tiny-voca-latam es-419 F2</dd><dt>desde #ELENCO</dt><dd>M2 +2.0 · test pilot (cli.llc)</dd></dl><a class="mono" href="cast/waetz.json">cast/waetz.json</a></div></article>
<article class="person"><img src="assets/asimov.webp" alt="" width="210" height="365" loading="lazy"><div><h3>Asimov</h3><p class="role">voz de construcción · el plan</p>
<dl><dt>EN</dt><dd>tiny-voca M2 “hermes-agent”</dd><dt>ES</dt><dd>tiny-voca-latam es-419 M2</dd><dt>desde #ELENCO</dt><dd>F2 −1.5 · body (cli.llc)</dd></dl><a class="mono" href="cast/asimov.json">cast/asimov.json</a></div></article>
</div>
</section>
<section id="reglas">
<h2>Reglas</h2>
<ul class="rules">{''.join(f'<li>{E(r)}</li>' for r in RULES)}</ul>
<p class="small">Cada película lleva su recibo 📟: guion, voces y modelos, fuentes, licencia y SHA-256 del MP4.</p>
</section>
</main>
<footer>
<p>Películas: CC BY-SA 4.0 (Luxar Lab · æ-space, No empieces de cero: tu propia sala, Ola abierta: emprende, ORIGIN, ¿Aguanta æ dude?, Opensourceware since 1517, #ELENCO, #CLI🍊LLC y #opensourcesince1517: CC BY 4.0, elegida por Yael) · código: GPL-3.0 · voces: tiny-voca (Apache-2.0), tiny-voca-latam (GPL-3.0) · Asimov 1 © Menlo Research, CERN-OHL-S-2.0. <b>Licencias pendientes de la decisión de Yael.</b></p>
<p class="mono"><a href="motion_pictures.json">motion_pictures.json</a> · <a href="{REPO}">código fuente</a></p>
<p class="mono">L:// Instituto Luterano Latinoamericano · Yæl Méndez · #opensourceware</p>
</footer>
<script src="assets/sala.js"></script>
</body>
</html>
"""

def film_page(m, F):
    rel = "../../"
    rows = "".join(
        f'<li data-s="{ln["start"]}" data-e="{ln["end"]}"><button type="button" class="ln" data-seek="{ln["start"]}"><span class="tc">{fmt(ln["start"])}</span>'
        f'<span class="who {ln["character"]}">{E(nm(ln["character"]))} · {E(ln["speaker"])}</span>'
        f'<span class="tx">{E(ln["text"].get("es") or "")}</span><span class="tx en">{E(ln["text"].get("en") or "")}</span></button></li>'
        for ln in m["script"])
    voices = "".join(f'<tr><td>{E(nm(v["character"]))}</td><td>{E(v["short"])} · {E(v["voice"])}{(" “" + v["nickname"] + "”") if v.get("nickname") else ""}</td><td>{E(v["short_license"])}</td></tr>' for v in m["voices"])
    srcs = "".join(f'<li>{E(s["what"])} — {E(s["credit"])} · <i>{E(s["license"])}</i></li>' for s in F["sources"])
    molt = "".join(f"<li>{E(x)}</li>" for x in m["molt"])
    deflang = "en" if m["language"] == "en" else "es"
    cast = m.get("cast_note") or " · ".join(c["credit"] for c in m["cast"])
    return head(f"{m['title']} · æ://motion_pictures", rel, m["subtitle"]) + f"""<body class="film">
{topbar(rel, 'proyección')}
<main>
<p class="back"><a href="{rel}index.html">← sala</a></p>
<p class="kick">&gt;_ {E(m['address'])}</p>
<h1 class="ftitle{' long' if ((' ' not in m['title'] and len(m['title']) > 14) or max(len(w) for w in m['title'].split()) > 12) else ''}">{E(m['title'])}</h1>
<p class="lede">{E(m['subtitle'])} <span class="mono">· {fmt(m['duration'])} · {E(m['language'])}</span></p>
<div class="screen">
<video id="v" controls playsinline preload="metadata" poster="poster.jpg" width="{m['video']['width']}" height="{m['video']['height']}">
<source src="video.mp4" type="video/mp4">
<track kind="captions" src="captions.es.vtt" srclang="es" label="Español">
<track kind="captions" src="captions.en.vtt" srclang="en" label="English">
</video>
<div class="capbar" aria-live="polite"><span id="cap"></span></div>
<div class="cc" role="group" aria-label="subtítulos"><span class="mono">CC</span>
<button type="button" data-lang="es">ES</button><button type="button" data-lang="en">EN</button><button type="button" data-lang="off">off</button></div>
</div>
<p class="small">El cuadro ya trae títulos grabados; los subtítulos (WebVTT, del guion del manifiesto) van debajo, sin taparlos.</p>
<section>
<h2>Guion</h2>
<ol class="script" id="script" data-default="{deflang}">{rows}</ol>
<p class="small">{E(m['script_note'])}</p>
</section>
<section class="receipt" id="recibo">
<h2>📟 Recibo</h2>
<p class="pend big">approved_by_principal: false — Evidence ≠ Authority: {E(SALA.get("principal_short", "Yael"))} aprueba el corte final.</p>
<dl class="kv">
<dt>sha-256 · video.mp4</dt><dd class="hash">{m['sha256']}</dd>
{('<dt>máster</dt><dd>' + E(F["derived_from"]["file"]) + ' · sha-256 <span class="hash">' + F["derived_from"]["sha256"] + '</span><br>' + E(F["derived_from"]["change"]) + '</dd>') if F.get("derived_from") else ''}
<dt>duración</dt><dd>{m['duration']} s · {m['video']['width']}×{m['video']['height']} · {m['video']['bytes']:,} bytes</dd>
<dt>elenco</dt><dd>{E(cast)}</dd>
<dt>licencia película</dt><dd>{F.get("license_label", "CC BY-SA 4.0 <i>(pendiente de Yael)</i>")}</dd>
<dt>licencia código</dt><dd>GPL-3.0-or-later</dd>
</dl>
<h3>Voces y modelos</h3>
<div class="tw"><table><tr><th>personaje</th><th>modelo · voz</th><th>licencia</th></tr>{voices}</table></div>
<p class="small">{E(VOICE_NOTE)} Ninguna voz se clona sin permiso de la persona.</p>
<h3>Fuentes</h3><ul class="srcs">{srcs}</ul>
<h3>Muda</h3><ol class="moltlist">{molt}</ol>
<p class="mono"><a href="manifest.json">manifest.json</a> · <a href="video.mp4" download>video.mp4</a>{(' · <a href="' + F["poster_png"] + '">poster.png</a>') if F.get("poster_png") else ''} · <a href="captions.es.vtt">es.vtt</a> · <a href="captions.en.vtt">en.vtt</a></p>
</section>
</main>
<footer><p class="mono">Many agents. One principal. HUMAN://ROOT.</p></footer>
<script src="{rel}assets/sala.js"></script>
</body>
</html>
"""

# ---------------------------------------------------------------- add: publish one film (fork-safe) ----------
def _long(title):
    return (" " not in title and len(title) > 14) or max(len(w) for w in title.split()) > 12

def card_html(f):
    cast = f.get("cast_note") or " · ".join(nm(c) for c in f["cast"])
    return (f'<a class="card" href="films/{f["slug"]}/">\n<span class="poster"><img src="films/{f["slug"]}/poster.jpg" alt="{E(f["title"])}" loading="lazy" width="720" height="1280"></span>\n'
            f'<span class="meta"><span class="slug">/{E(f["slug"])}</span><span class="t{" long" if _long(f["title"]) else ""}">{E(f["title"])}</span><span class="s">{E(f["subtitle"])}</span>\n'
            f'<span class="row"><span class="tag">{E(f["language"])}</span><span class="tag">{fmt(f["duration"])}</span><span class="tag pend">corte sin aprobar</span></span>\n'
            f'<span class="cast">{E(cast)}</span></span></a>')

def add_film(src):
    """Publish a film folder written by tools/make_film.py (film.json, video.mp4, poster.png/jpg, captions.*.vtt)
    into films/<slug>/, then update motion_pictures.json, the cartelera in index.html and sw.js. Existing films are untouched."""
    src = pathlib.Path(src).resolve()
    F = json.loads((src / "film.json").read_text(encoding="utf-8"))
    slug = F["slug"]; assert re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug), "slug: lowercase letters, digits and -"
    d = ROOT / "films" / slug; d.mkdir(parents=True, exist_ok=True)
    langs = [l for l in ("es", "en") if (src / f"captions.{l}.vtt").exists()]
    for f in ["video.mp4", "poster.jpg", "poster.png"] + [f"captions.{l}.vtt" for l in langs]:
        shutil.copyfile(src / f, d / f)
    dur, w, h, size = probe(d / "video.mp4"); h256 = sha(d / "video.mp4")
    lic = CFG.get("license", {}); principal = SALA.get("principal", "Yael Méndez")
    addr = SALA.get("address_prefix", "æ://motion_pictures/") + slug
    public = SALA.get("public_url", "https://molt.photos/").rstrip("/") + "/" + slug
    voices = F.get("voices", [])
    rules = CFG.get("rules", RULES)
    m = {"format": "ae.motion_picture/0.1", "slug": slug, "address": addr, "public_view": public, "title": F["title"], "subtitle": F["subtitle"],
         "duration": dur, "video": {"file": "video.mp4", "width": w, "height": h, "bytes": size, "container": "mp4/h264+aac"},
         "poster": "poster.jpg", "poster_png": "poster.png", "language": F.get("language", "es-419"), "cast": F["cast"], "cast_note": F.get("cast_note"),
         "voices": voices, "voice_note": VOICE_NOTE, "captions": {l: f"captions.{l}.vtt" for l in langs},
         "script": F["script"], "script_note": F.get("script_note", ""), "molt": F.get("molt", []),
         "license": {"film": lic.get("film", "CC-BY-4.0"), "film_url": lic.get("film_url"), "code": lic.get("code", "GPL-3.0-or-later")},
         "credits": F.get("credits"), "sha256": h256, "approved_by_principal": False,
         "receipt": {"emoji": "📟", "script": "script[] in this manifest", "voices_models": [v.get("model", "") + " · " + v.get("voice", "") for v in voices],
                     "sources": F.get("sources", []), "license": lic.get("film", "CC-BY-4.0"), "sha256": h256, "sha256_of": "video.mp4",
                     "approved_by_principal": False, "principal": principal, "rules": rules,
                     "created": F.get("created", datetime.date.today().isoformat()), "built_by": F.get("built_by", "tools/make_film.py + tools/build.py add")}}
    if F.get("notes"): m["notes"] = F["notes"]
    if m["credits"] is None: m.pop("credits")
    (d / "manifest.json").write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    Fp = {"sources": [{"what": s.get("what", s.get("fact", "")), "credit": s.get("credit", s.get("url", "")), "license": s.get("license", s.get("label", ""))} for s in F.get("sources", [])],
          "license_label": E(lic.get("label", lic.get("film", "CC BY 4.0"))), "poster_png": "poster.png"}
    page = film_page(m, Fp)
    if "en" not in langs:
        page = page.replace('<track kind="captions" src="captions.en.vtt" srclang="en" label="English">\n', "").replace('<button type="button" data-lang="en">EN</button>', "").replace(' · <a href="captions.en.vtt">en.vtt</a>', "")
    (d / "index.html").write_text(page, encoding="utf-8")

    entry = {"slug": slug, "address": addr, "title": F["title"], "subtitle": F["subtitle"], "duration": dur, "language": m["language"],
             "cast": [c["id"] for c in F["cast"]], "manifest": f"films/{slug}/manifest.json", "page": f"films/{slug}/",
             "cast_note": F.get("cast_note"), "poster": f"films/{slug}/poster.jpg", "sha256": h256, "approved_by_principal": False,
             "license": m["license"]["film"]}
    mpf = ROOT / "motion_pictures.json"
    mp = json.loads(mpf.read_text(encoding="utf-8")) if mpf.exists() else {"format": "ae.motion_pictures/0.1", "name": SALA.get("name"), "films": []}
    mp["films"] = [entry] + [f for f in mp.get("films", []) if f.get("slug") != slug]
    mp["updated"] = datetime.date.today().isoformat()
    mpf.write_text(json.dumps(mp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    ix = (ROOT / "index.html").read_text(encoding="utf-8")
    ix = re.sub(r'<a class="card" href="films/' + re.escape(slug) + r'/">.*?</a>\n?', "", ix, flags=re.S)
    k = '<div class="grid">\n'; assert k in ix, "index.html has no cartelera grid"
    ix = ix.replace(k, k + card_html(entry) + "\n", 1)
    (ROOT / "index.html").write_text(ix, encoding="utf-8")

    swf = ROOT / "sw.js"; sw = swf.read_text(encoding="utf-8")
    mm = re.search(r"const SHELL = (\[.*?\]);", sw, flags=re.S); shell = json.loads(mm.group(1))
    b = f"films/{slug}/"
    add = [b, b + "index.html", b + "poster.jpg", b + "manifest.json"] + [b + f"captions.{l}.vtt" for l in langs]
    shell = [x for x in shell if not x.startswith(b)]
    i = shell.index("cast/asimov.json") + 1 if "cast/asimov.json" in shell else len(shell)
    shell[i:i] = add
    ver = hashlib.sha256(json.dumps(shell).encode() + h256.encode()).hexdigest()[:12]
    sw = re.sub(r"const V = '([a-z-]*?)-?[0-9a-f]+';", lambda g: f"const V = '{g.group(1) or 'molt'}-{ver}';", sw, count=1)
    sw = sw.replace(mm.group(1), json.dumps(shell, ensure_ascii=False))
    swf.write_text(sw, encoding="utf-8")
    for q in shell:
        t = ROOT / q
        assert ((t / "index.html") if q.endswith("/") else t).exists(), "sw.js lists a missing file: " + q
    print(json.dumps({"published": f"films/{slug}/", "sha256": h256, "duration": dur, "bytes": size, "sw": ver, "captions": langs}, ensure_ascii=False))

# ---------------------------------------------------------------- brand: apply sala.config.json colours ----------
def apply_brand():
    c = CFG.get("colors", {}); mark = CFG.get("mark", "æ")
    css = ROOT / "assets" / "sala.css"; s = css.read_text(encoding="utf-8")
    for var in ("paper", "ink", "mute", "y", "b", "g"):
        if c.get(var): s = re.sub(r"(--" + var + r":)#[0-9a-fA-F]{3,8}", r"\g<1>" + c[var], s, count=1)
    css.write_text(s, encoding="utf-8")
    ico = ROOT / "assets" / "icon.svg"
    ico.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
                   f'<rect width="64" height="64" fill="{c.get("paper", "#f3eee3")}"/><rect x="6" y="6" width="14" height="14" fill="{c.get("y", "#f0be28")}"/>'
                   f'<rect x="6" y="25" width="14" height="14" fill="{c.get("b", "#2864d2")}"/><rect x="6" y="44" width="14" height="14" fill="{c.get("g", "#32a050")}"/>'
                   f'<text x="42" y="44" font-family="sans-serif" font-weight="700" font-size="34" text-anchor="middle" fill="{c.get("ink", "#111")}">{E(mark)}</text></svg>\n', encoding="utf-8")
    print("brand applied: assets/sala.css :root, assets/icon.svg (pages pick up name, domain and mark on the next `add`)")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="æ://motion_pictures sala builder")
    ap.add_argument("cmd", choices=["add", "brand", "legacy"])
    ap.add_argument("film_dir", nargs="?", help="for add: folder written by tools/make_film.py (e.g. build/<slug>)")
    ap.add_argument("--root", help="repo root (default: folder above tools/)")
    a = ap.parse_args()
    if a.root:
        ROOT = pathlib.Path(a.root).resolve(); CFG = load_config(ROOT); SALA = CFG.get("sala", {})
    if a.cmd == "add":
        if not a.film_dir: ap.error("add needs a film folder, e.g. build/hola-sala-es")
        add_film(a.film_dir)
    elif a.cmd == "brand":
        apply_brand()
    else:
        legacy_build(); print("built")
