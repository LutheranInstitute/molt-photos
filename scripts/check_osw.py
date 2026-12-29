#!/usr/bin/env python3
"""check_osw.py · static OSW checks for æ://motion_pictures (molt-photos).

Stdlib only. Run from anywhere:  python3 scripts/check_osw.py [--json]
  --status        write proofs/status.json and the basic (no-JS) list in paegr/index.html
  --status-check  exit 1 if either is stale (CI)
Every check has an id that matches a promise in specs/osw.md (OSW-n).
A finding listed in proofs/exemptions.json is reported as EXEMPT (with its
reason) instead of FAIL. Exit code 1 if any FAIL remains.

Measured, not declared. Evidence ≠ authority: a green run proves only the
static promises listed in proofs/; Yael decides.
"""
import hashlib
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SELF_HOSTS = {"lutheraninstitute.github.io", "molt.photos"}
TEXT_EXT = (".html", ".htm", ".css", ".js", ".mjs")
FONT_EXT = (".woff2", ".woff", ".ttf", ".otf")

results = []  # dicts: film, check, status, detail
SHAS = {}  # film -> manifest_sha (authority keys removed)


def add(film, check, ok, detail=""):
    results.append({"film": film, "check": check, "status": "PASS" if ok else "FAIL", "detail": detail})


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def other_origin(url):
    u = urlparse(url.strip())
    if u.scheme in ("http", "https") or url.strip().startswith("//"):
        return (u.hostname or "").lower() not in SELF_HOSTS
    return False


# ---------- Pægr approvals (OSW-14) ----------
AUTH_KEYS = ("approved_by_principal", "approval", "approved_by", "approved_at")
APPROVAL_FORMAT = "ae.osw.approval/0.1"
SEAL_CHECK = "OSW-14 approval sealed by Pægr"
GRANDFATHER = "aprobada antes de Pægr"
PAEGR_PIN = {  # vendor/paegr/ · LutheranInstitute/paegr main d30f2b0 (PÆGR 0.4.0)
    "paegr.js": "a431658ac04ea08078299bb7119bbffbba83b5599cbb461c323dbe4b1d716fdf",
    "paegr_core.wasm": "993746538cb58058658b0de1c4a04874c1a3f19975faf98a79ff239527abfa4d",
}


def js_json(o):
    """JSON.stringify(o) byte for byte (key order kept, no spaces, non-ASCII as is)."""
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def manifest_sha(m):
    """SHA-256 of the manifest without its authority keys (sorted keys, compact JSON).
    Flipping approved_by_principal does not change it; any other edit does. Integral floats count as ints,
    so re-saving the manifest with another JSON tool (Python or JS) keeps the same hash."""
    def norm(v):  # 2.0 and 2 are the same number in JSON (JS writes 2); keep the hash tool-independent
        if isinstance(v, float) and v.is_integer():
            return int(v)
        if isinstance(v, dict):
            return {k: norm(x) for k, x in v.items()}
        if isinstance(v, list):
            return [norm(x) for x in v]
        return v
    core = norm({k: v for k, v in m.items() if k not in AUTH_KEYS})
    return hashlib.sha256(json.dumps(core, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


def verify_receipt(r):
    """PAEGR.verify(r).ok in Python: sha256(prev + "|" + JSON.stringify(r without hash/uri/ae))."""
    c = {k: v for k, v in r.items() if k not in ("hash", "uri", "ae")}
    return hashlib.sha256((str(r.get("prev")) + "|" + js_json(c)).encode()).hexdigest() == r.get("hash")


def check_approval(film, msha):
    """None if approvals/<film>.json is absent, else (ok, detail)."""
    p = os.path.join(ROOT, "approvals", film + ".json")
    if not os.path.exists(p):
        return None
    try:
        a = json.load(open(p, encoding="utf-8"), object_pairs_hook=dict)
        r = a["receipt"]
        probs = []
        if a.get("format") != APPROVAL_FORMAT:
            probs.append(f"format ≠ {APPROVAL_FORMAT}")
        if a.get("film") != film or r.get("film") != film:
            probs.append("film id does not match")
        if a.get("manifest_sha256") != msha or r.get("manifest_sha256") != msha:
            probs.append("manifest_sha256 does not match the manifest as committed")
        if r.get("tier") != "æ2" or r.get("authority") != "principal · human hold":
            probs.append("receipt is not an æ2 human hold")
        if not str(a.get("words", "")).strip() or a.get("words") != r.get("words"):
            probs.append("words empty or not the sealed words")
        if a.get("t") != r.get("t"):
            probs.append("timestamp differs from the receipt")
        if not verify_receipt(r):
            probs.append("receipt hash does not verify")
        return (not probs, "; ".join(probs) or f"sello Pægr verificado · {r.get('ae', '')}")
    except Exception as e:  # noqa: BLE001
        return (False, f"approvals/{film}.json unreadable: {e}")


# ---------- loadable references (not citation links) ----------
LOAD_ATTRS = {  # tag -> attributes that make the browser fetch something
    "script": ("src",), "img": ("src", "srcset"), "source": ("src", "srcset"),
    "video": ("src", "poster"), "audio": ("src",), "track": ("src",),
    "iframe": ("src",), "embed": ("src",), "object": ("data",), "input": ("src",),
    "image": ("href", "xlink:href"), "use": ("href", "xlink:href"),
}
LINK_LOAD_RELS = {"stylesheet", "preload", "modulepreload", "prefetch", "icon",
                  "manifest", "apple-touch-icon", "preconnect", "dns-prefetch", "mask-icon"}
CSS_URL = re.compile(r"url\(\s*['\"]?([^'\")\s]+)", re.I)
CSS_IMPORT = re.compile(r"@import\s+(?:url\()?\s*['\"]([^'\"]+)", re.I)
JS_LOAD = re.compile(
    r"(?:\bfetch|\bimportScripts|\bimport|new\s+(?:Worker|SharedWorker|EventSource|WebSocket|Audio)|"
    r"\.open|sendBeacon)\s*\(\s*[`'\"]((?:https?:)?//[^`'\"]+)|"
    r"\bfrom\s+[`'\"]((?:https?:)?//[^`'\"]+)|"
    r"\.(?:src|href)\s*=\s*[`'\"]((?:https?:)?//[^`'\"]+)", re.I)
CSP_TOKEN = re.compile(r"(?:https?:)?//[^\s;'\"]+|\b[\w*.-]+\.(?:co|com|net|org|io|space|app|dev)\b", re.I)


class RefParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs, self.csp, self.viewport, self.noscript = [], [], False, False
        self._in = None
        self.inline = []  # (kind, text) for <style>/<script> bodies

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        for att in LOAD_ATTRS.get(tag, ()):
            if a.get(att):
                vals = [p.strip().split(" ")[0] for p in a[att].split(",")] if att == "srcset" else [a[att]]
                self.refs += [(f"<{tag} {att}>", v) for v in vals]
        if tag == "link":
            rels = set(a.get("rel", "").lower().split())
            if rels & LINK_LOAD_RELS and a.get("href"):
                self.refs.append((f"<link rel={a.get('rel')}>", a["href"]))
        if tag == "meta":
            if a.get("http-equiv", "").lower() == "content-security-policy":
                self.csp.append(a.get("content", ""))
            if a.get("name", "").lower() == "viewport":
                self.viewport = True
        if tag == "noscript":
            self.noscript = True
        if a.get("style"):
            self.refs += [("style=url()", u) for u in CSS_URL.findall(a["style"])]
        if tag in ("style", "script") and not a.get("src"):
            self._in = tag

    def handle_endtag(self, tag):
        if tag == self._in:
            self._in = None

    def handle_data(self, data):
        if self._in:
            self.inline.append((self._in, data))


def scan_text(path, rel):
    """Return (loadable other-origin refs, parser-or-None)."""
    with open(path, encoding="utf-8", errors="replace") as f:
        src = f.read()
    found, p = [], None
    css, js = [], []
    if path.endswith((".html", ".htm")):
        p = RefParser()
        p.feed(src)
        found += [(k, u) for k, u in p.refs]
        css += [t for k, t in p.inline if k == "style"]
        js += [t for k, t in p.inline if k == "script"]
        for c in p.csp:
            for tok in CSP_TOKEN.findall(c):
                host = urlparse(tok if "//" in tok else "//" + tok).hostname or tok
                if host.lstrip("*.") not in SELF_HOSTS:
                    found.append(("CSP allows", tok))
    elif path.endswith(".css"):
        css.append(src)
    else:
        js.append(src)
    for c in css:
        found += [("css url()", u) for u in CSS_URL.findall(c)]
        found += [("css @import", u) for u in CSS_IMPORT.findall(c)]
    for j in js:
        for m in JS_LOAD.finditer(j):
            found.append(("js load", next(g for g in m.groups() if g)))
    bad = [(k, u) for k, u in found if k == "CSP allows" or other_origin(u)]
    return [f"{rel}: {k} {u}" for k, u in bad], p


def walk(folder):
    for dp, dn, fn in os.walk(folder):
        dn[:] = [d for d in dn if not d.startswith(".")]
        for n in sorted(fn):
            yield os.path.join(dp, n)


def check_licences(film, folder):
    """OSW-9: a licence/OFL text beside every vendored lib or font."""
    probs = []
    for path in walk(folder):
        name = os.path.basename(path).lower()
        d = os.path.dirname(path)
        sib = [s.lower() for s in os.listdir(d)]
        if name.endswith(FONT_EXT):
            lic = [s for s in sib if (s.startswith(("ofl", "license", "licence")) and s.endswith((".txt", ".md")))]
            if not lic:
                probs.append(f"{os.path.relpath(path, ROOT)}: no OFL/LICENSE file beside font")
        if re.match(r"three(\.module)?(\.min)?\.js$", name):
            if not any(("license" in s or "licence" in s) and "three" in s for s in sib):
                probs.append(f"{os.path.relpath(path, ROOT)}: vendored three.js without LICENSE-three")
    return probs


def check_film(film, folder, entry):
    rel = os.path.relpath(folder, ROOT)
    if not os.path.isdir(folder):
        add(film, "OSW-0 folder exists", False, f"{rel}/ missing")
        return
    add(film, "OSW-0 folder exists", True, rel + "/")

    # OSW-1/2: no loadable other-origin references
    bad, live = [], False
    pages = []
    for path in walk(folder):
        if path.endswith(TEXT_EXT):
            b, p = scan_text(path, os.path.relpath(path, ROOT))
            bad += b
            if p is not None:
                pages.append((os.path.relpath(path, ROOT), p))
        if os.path.basename(path) == "film.js":
            live = True
    add(film, "OSW-1 no other-origin loads", not bad, "; ".join(bad))

    # OSW-6 (static part): every page declares a mobile viewport
    novp = [r for r, p in pages if not p.viewport]
    add(film, "OSW-6 viewport meta", not novp, "; ".join(novp))

    # OSW-7/8 for live HTML films: basic text mode + reduced motion
    if live:
        css_js = "".join(open(p, encoding="utf-8", errors="replace").read()
                         for p in walk(folder) if p.endswith((".css", ".js")))
        add(film, "OSW-8 prefers-reduced-motion", "prefers-reduced-motion" in css_js,
            "" if "prefers-reduced-motion" in css_js else "live film has no prefers-reduced-motion rule")
        idx = os.path.join(folder, "index.html")
        html = open(idx, encoding="utf-8", errors="replace").read() if os.path.exists(idx) else ""
        basic = bool(re.search(r'class="[^"]*\bbasic\b|id="basic"|<noscript', html))
        add(film, "OSW-7 basic mode without JS", basic, "" if basic else "no basic/noscript block in index.html")

    # OSW-10/11: manifest parses; hashes match; approval honest
    mpath = os.path.join(folder, "manifest.json")
    try:
        m = json.load(open(mpath, encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        add(film, "OSW-10 manifest parses", False, f"{rel}/manifest.json: {e}")
        return
    add(film, "OSW-10 manifest parses", True, "")
    mism = []
    files = m.get("files") or {}
    if isinstance(files, dict):
        for fp, h in files.items():
            p = os.path.join(folder, fp)
            if not os.path.exists(p):
                mism.append(f"{fp}: listed but missing")
            elif sha256(p) != h:
                mism.append(f"{fp}: sha256 differs")
    v = m.get("video")
    vfile = v.get("file") if isinstance(v, dict) else (v if isinstance(v, str) and not v.startswith("http") else None)
    linked = isinstance(v, dict) and str(v.get("src", "")).startswith("http")
    if vfile and m.get("sha256"):
        p = os.path.join(folder, vfile)
        if not os.path.exists(p):
            mism.append(f"{vfile}: missing")
        elif sha256(p) != m["sha256"]:
            mism.append(f"{vfile}: sha256 differs from manifest.sha256")
        if isinstance(v, dict) and v.get("bytes") and os.path.exists(p) and os.path.getsize(p) != v["bytes"]:
            mism.append(f"{vfile}: bytes differ")
    if entry.get("sha256") and m.get("sha256") and entry["sha256"] != m["sha256"]:
        mism.append("motion_pictures.json sha256 ≠ manifest sha256")
    note = f"{len(files)} files + video" if files else ("video linked, not hashed locally" if linked else "video")
    add(film, "OSW-10 sha256 match", not mism, "; ".join(mism) or note)

    # OSW-5: a film with a local video carries ES and EN captions
    if vfile:
        caps = [c for c in ("captions.es.vtt", "captions.en.vtt") if not os.path.exists(os.path.join(folder, c))]
        add(film, "OSW-5 captions ES+EN", not caps, "missing " + ", ".join(caps) if caps else "")

    appr = m.get("approved_by_principal")
    msha = manifest_sha(m)
    SHAS[film] = msha
    seal = check_approval(film, msha)
    evidence = any(k in m for k in ("approval", "approved_by", "approved_at")) or bool(seal and seal[0])
    ok = appr is False or (appr is True and evidence)
    if entry.get("approved_by_principal") not in (None, appr):
        ok = False
    add(film, "OSW-11 approval honest", ok,
        "" if ok else f"approved_by_principal={appr!r} evidence={evidence} index={entry.get('approved_by_principal')!r}")

    # OSW-14: approved_by_principal true only with a verifying Pægr approval (approvals/<film>.json)
    if seal is not None:
        add(film, SEAL_CHECK, seal[0], seal[1] + ("" if appr is True or not seal[0] else " · falta approved_by_principal: true"))
    elif appr is True:
        add(film, SEAL_CHECK, False, f"approved_by_principal true without approvals/{film}.json")
    else:
        add(film, SEAL_CHECK, True, "espera la firma de Yael")

    probs = check_licences(film, folder)
    add(film, "OSW-9 licence beside vendored", not probs, "; ".join(probs))


def check_repo(index):
    film = "(sala)"
    # motion_pictures.json
    try:
        d = json.load(open(os.path.join(ROOT, "motion_pictures.json"), encoding="utf-8"))
        films = d["films"]
        assert isinstance(films, list)
        add(film, "OSW-12 motion_pictures.json valid", True, f"{len(films)} films")
    except Exception as e:  # noqa: BLE001
        add(film, "OSW-12 motion_pictures.json valid", False, str(e))
        return []
    slugs = [f.get("slug") for f in films]
    dup = sorted({s for s in slugs if slugs.count(s) > 1})
    missing = [i for i, f in enumerate(films) if not f.get("slug") or not f.get("page")]
    add(film, "OSW-12 unique ids", not dup and not missing,
        ("duplicates: " + ", ".join(dup) if dup else "") + (f" entries without slug/page: {missing}" if missing else ""))
    # CNAME must not exist (no custom domain until Yael points DNS)
    add(film, "OSW-13 no CNAME", not os.path.exists(os.path.join(ROOT, "CNAME")), "CNAME present" if os.path.exists(os.path.join(ROOT, "CNAME")) else "")
    # sala shell: own pages scanned like a film
    bad, novp = [], []
    for rel in ["index.html", "assets/sala.css", "assets/sala.js", "sw.js", "paegr/index.html", "paegr/paegr-tv.css",
                "paegr/paegr-tv.js", "paegr/r/index.html", "paegr/r/verify.js", "vendor/paegr/paegr.js"]:
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            b, parser = scan_text(p, rel)
            bad += b
            if parser is not None and not parser.viewport:
                novp.append(rel)
    add(film, "OSW-1 no other-origin loads", not bad, "; ".join(bad))
    add(film, "OSW-6 viewport meta", not novp, "; ".join(novp))
    # sw.js SHELL
    sw = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
    m = re.search(r"const\s+SHELL\s*=\s*(\[.*?\]);", sw, re.S)
    if not m:
        add(film, "OSW-4 sw.js SHELL paths exist", False, "SHELL array not found")
    else:
        shell = json.loads(m.group(1))
        miss = [s for s in shell if s not in ("./",) and not os.path.exists(os.path.join(ROOT, s.rstrip("/")))]
        add(film, "OSW-4 sw.js SHELL paths exist", not miss, "; ".join(miss) or f"{len(shell)} paths")
    reg = "serviceWorker" in open(os.path.join(ROOT, "assets/sala.js"), encoding="utf-8").read()
    add(film, "OSW-4 sala registers sw.js", reg, "" if reg else "assets/sala.js does not register a service worker")
    probs = check_licences(film, os.path.join(ROOT, "fonts")) + check_licences(film, os.path.join(ROOT, "assets"))
    vd = os.path.join(ROOT, "vendor", "paegr")
    if not os.path.exists(os.path.join(vd, "LICENSE")):
        probs.append("vendor/paegr/: no LICENSE beside PÆGR")
    add(film, "OSW-9 licence beside vendored", not probs, "; ".join(probs))
    bad = [n for n, h in PAEGR_PIN.items() if not os.path.exists(os.path.join(vd, n)) or sha256(os.path.join(vd, n)) != h]
    add(film, "OSW-10 vendor/paegr pinned", not bad, ("differs from pin: " + ", ".join(bad)) if bad else "PÆGR 0.4.0 · d30f2b0")
    slugs = {f.get("slug") for f in films}
    ad = os.path.join(ROOT, "approvals")
    orphan = [n for n in sorted(os.listdir(ad)) if n.endswith(".json") and n[:-5] not in slugs] if os.path.isdir(ad) else []
    add(film, SEAL_CHECK, not orphan, ("approvals for unknown films: " + ", ".join(orphan)) if orphan else "approvals/ ↔ motion_pictures.json")
    return films


# ---------- mundo: an explicit zone OUTSIDE the sala (OSW-15) ----------
MUNDO = "(mundo)"
MUNDO_CHECK = "OSW-15 mundo stays outside the sala"
MUNDO_SHELL = {"mundo/", "mundo/index.html", "mundo/mundo.css", "mundo/mundo.js", "mundo/channels.json"}
MUNDO_WIDE = {"media-src", "connect-src"}  # the only directives allowed past 'self' (https: and blob:)
HLS_PIN = {"mundo/vendor/hls/hls.light.min.js": "f7e2119b620b9e46b765e9fb85c4ef8a6295b07cf29b87907425103d76518a7f"}  # hls.js 1.7.5


def loads_of(path):
    """Every loadable reference (any origin) in one html/css/js file, as raw strings."""
    src = open(path, encoding="utf-8", errors="replace").read()
    refs, css, js = [], [], []
    if path.endswith((".html", ".htm")):
        p = RefParser()
        p.feed(src)
        refs += [u for _, u in p.refs]
        css += [t for k, t in p.inline if k == "style"]
        js += [t for k, t in p.inline if k == "script"]
    elif path.endswith(".css"):
        css.append(src)
    else:
        js.append(src)
    for c in css:
        refs += CSS_URL.findall(c) + CSS_IMPORT.findall(c)
    for j in js:
        refs += [next(g for g in m.groups() if g) for m in JS_LOAD.finditer(j)]
        refs += re.findall(r"""(?:fetch|import|importScripts)\s*\(\s*[`'"]([^`'"]*mundo/[^`'"]*)""", j)
    return refs


def check_mundo(films):
    folder = os.path.join(ROOT, "mundo")
    if not os.path.isdir(folder):
        add(MUNDO, MUNDO_CHECK, False, "mundo/ missing")
        return
    # 1. not a film: nothing in motion_pictures.json points into mundo/
    as_film = [f.get("slug") for f in films if str(f.get("page") or "").startswith("mundo") or f.get("slug") == "mundo"]
    add(MUNDO, MUNDO_CHECK, not as_film, ("listed as a film: " + ", ".join(map(str, as_film))) if as_film else "zone, not a film")
    # 2. the sala and every film never load a /mundo/ resource (text links <a href> are fine)
    shell = ["index.html", "assets/sala.css", "assets/sala.js", "paegr/index.html", "paegr/paegr-tv.css",
             "paegr/paegr-tv.js", "paegr/r/index.html", "paegr/r/verify.js"]
    paths = [os.path.join(ROOT, r) for r in shell]
    for f in films:
        page = os.path.join(ROOT, (f.get("page") or f"films/{f.get('slug')}/").rstrip("/"))
        if os.path.isdir(page):
            paths += [x for x in walk(page) if x.endswith(TEXT_EXT)]
    leaks = []
    for x in paths:
        if os.path.exists(x):
            leaks += [f"{os.path.relpath(x, ROOT)}: {u}" for u in loads_of(x) if "mundo/" in u or u.rstrip("/").endswith("mundo")]
    add(MUNDO, "OSW-15 sala and films never load /mundo/", not leaks, "; ".join(leaks) or f"{len(paths)} files scanned")
    # 3. sw.js precaches only the mundo page shell + channels.json (never streams, never other origins)
    sw = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
    m = re.search(r"const\s+SHELL\s*=\s*(\[.*?\]);", sw, re.S)
    entries = [e for e in (json.loads(m.group(1)) if m else []) if "mundo" in e]
    extra = [e for e in entries if e not in MUNDO_SHELL]
    add(MUNDO, "OSW-15 sw.js caches only the mundo shell", not extra, ("not shell: " + ", ".join(extra)) if extra else f"{len(entries)} mundo paths")
    # 4. CSP: only media-src/connect-src widened, to https:/blob: only; every other directive self/none
    pages = [x for x in walk(folder) if x.endswith((".html", ".htm"))]
    bad_csp, wide, novp = [], [], []
    for x in pages:
        rp = RefParser()
        rp.feed(open(x, encoding="utf-8", errors="replace").read())
        if not rp.viewport:
            novp.append(os.path.relpath(x, ROOT))
        if not rp.csp:
            bad_csp.append(f"{os.path.relpath(x, ROOT)}: no CSP")
        for c in rp.csp:
            for d in [d.strip() for d in c.split(";") if d.strip()]:
                name, *vals = d.split()
                for v in vals:
                    if v in ("'self'", "'none'"):
                        continue
                    if name in MUNDO_WIDE and v in ("https:", "blob:"):
                        wide.append(f"{name} {v}")
                    else:
                        bad_csp.append(f"{os.path.relpath(x, ROOT)}: {name} {v}")
    add(MUNDO, "OSW-15 mundo CSP widened only for media", not bad_csp, "; ".join(bad_csp) or "default/script/style/img/font 'self'")
    # The widening itself is a known finding against OSW-1, kept as an explicit exemption in proofs/exemptions.json.
    add(MUNDO, "OSW-1 no other-origin loads", not wide, ("CSP allows " + ", ".join(sorted(set(wide))) + " for external signals") if wide else "")
    add(MUNDO, "OSW-6 viewport meta", not novp, "; ".join(novp))
    # 5. page promises: no autoplay, basic list without JS, reduced motion, pinned + licensed hls.js, no logo loads
    html = open(os.path.join(folder, "index.html"), encoding="utf-8").read() if os.path.exists(os.path.join(folder, "index.html")) else ""
    css_js = "".join(open(x, encoding="utf-8").read() for x in walk(folder) if x.endswith((".css", "mundo.js")))
    probs = []
    if re.search(r"<(video|audio)[^>]*\bautoplay", html, re.I) or ".autoplay" in css_js:
        probs.append("autoplay")
    if 'id="basic"' not in html or html.count("<li>") < 1:
        probs.append("no basic (no-JS) list")
    if "prefers-reduced-motion" not in css_js:
        probs.append("no prefers-reduced-motion")
    if '"logo"' in css_js or ".logo" in css_js:
        probs.append("mundo.js/css reads logo URLs")
    for rel, h in HLS_PIN.items():
        fp = os.path.join(ROOT, rel)
        if not os.path.exists(fp) or sha256(fp) != h:
            probs.append(f"{rel} differs from pin")
        if not os.path.exists(os.path.join(os.path.dirname(fp), "LICENSE")):
            probs.append(f"{os.path.dirname(rel)}/: no LICENSE")
    try:
        d = json.load(open(os.path.join(folder, "channels.json"), encoding="utf-8"))
        n = len(d["channels"])
        if html.count("<li>") != n:
            probs.append(f"basic list has {html.count('<li>')} items, channels.json {n}: run scripts/mundo_build.py")
        if not os.path.exists(os.path.join(folder, "SOURCE.md")):
            probs.append("no mundo/SOURCE.md attribution")
    except Exception as e:  # noqa: BLE001
        probs.append(f"channels.json: {e}")
    add(MUNDO, "OSW-15 mundo page promises", not probs, "; ".join(probs) or "no autoplay · basic list · reduced motion · hls.js 1.7.5 pinned + LICENSE")


def main():
    exempt = {}
    ep = os.path.join(ROOT, "proofs", "exemptions.json")
    if os.path.exists(ep):
        for e in json.load(open(ep, encoding="utf-8"))["exemptions"]:
            exempt[(e["film"], e["check"])] = e["reason"]
    films = check_repo(None)
    for f in films:
        if not f.get("slug"):
            continue
        page = (f.get("page") or f"films/{f['slug']}/").rstrip("/")
        check_film(f["slug"], os.path.join(ROOT, page), f)
    check_mundo(films)
    used = set()
    for r in results:
        k = (r["film"], r["check"])
        if r["status"] == "FAIL" and k in exempt:
            r["status"], r["reason"] = "EXEMPT", exempt[k]
            used.add(k)
    for k in exempt:
        if k not in used:
            results.append({"film": k[0], "check": k[1], "status": "FAIL",
                            "detail": "stale exemption: this check passes now (or does not exist); remove it from proofs/exemptions.json"})
    if "--status" in sys.argv or "--status-check" in sys.argv:
        sys.exit(write_status(films, check="--status-check" in sys.argv))
    if "--json" in sys.argv:
        print(json.dumps(results, ensure_ascii=False, indent=1))
    else:
        for r in results:
            if r["status"] != "PASS" or "-v" in sys.argv:
                extra = f"  [reason: {r['reason']}]" if r.get("reason") else ""
                print(f"{r['status']:6} {r['film']:44} {r['check']:34} {r['detail'][:400]}{extra}")
        c = {s: sum(r["status"] == s for r in results) for s in ("PASS", "FAIL", "EXEMPT")}
        print(f"\ncheck_osw: {len(films)} films · {c['PASS']} pass · {c['EXEMPT']} exempt · {c['FAIL']} fail")
    sys.exit(1 if any(r["status"] == "FAIL" for r in results) else 0)


STATUS = os.path.join(ROOT, "proofs", "status.json")
PAGE = os.path.join(ROOT, "paegr", "index.html")
BEGIN, END = "<!-- status:begin · generated by scripts/check_osw.py --status -->", "<!-- status:end -->"
LABEL = {"paso": "✓ pasó", "espera": "● espera tu firma", "fallo": "✗ falló", "exenta": "⊘ exenta"}


def build_status(films):
    out = []
    for f in films:
        sid = f.get("slug")
        rs = [r for r in results if r["film"] == sid]
        fails = [{"check": r["check"], "detail": r["detail"]} for r in rs if r["status"] == "FAIL"]
        exem = [{"check": r["check"], "reason": r.get("reason", "")} for r in rs if r["status"] == "EXEMPT"]
        seal = [r for r in rs if r["check"] == SEAL_CHECK]
        sealed = bool(seal) and seal[0]["status"] == "PASS" and "sello Pægr verificado" in seal[0]["detail"]
        appr = None
        try:
            page = (f.get("page") or f"films/{sid}/").rstrip("/")
            appr = json.load(open(os.path.join(ROOT, page, "manifest.json"), encoding="utf-8")).get("approved_by_principal")
        except Exception:  # noqa: BLE001
            pass
        grand = [e for e in exem if e["check"] == SEAL_CHECK and e["reason"].startswith(GRANDFATHER)]
        other = [e for e in exem if e not in grand]
        state = "fallo" if fails else "exenta" if other else "espera" if appr is not True else "paso"
        out.append({"id": sid, "title": f.get("title", sid), "page": f.get("page") or f"films/{sid}/", "state": state,
                    "checks": {"passed": sum(r["status"] == "PASS" for r in rs), "total": len(rs)},
                    "exempt": exem, "failures": fails, "approved_by_principal": appr, "sealed_by_paegr": sealed,
                    "grandfathered": bool(grand), "manifest_sha256": SHAS.get(sid)})
    sala = [r for r in results if r["film"] == "(sala)"]
    count = {k: sum(x["state"] == k for x in out) for k in ("paso", "espera", "fallo", "exenta")}
    return {"format": "ae.osw.status/0.1",
            "note": "Generated by scripts/check_osw.py --status; CI fails if stale. Evidence ≠ authority: Yael decides.",
            "manifest_sha256": "sha256 of manifest.json without approved_by_principal/approval/approved_by/approved_at, sorted keys, compact JSON",
            "counts": count,
            "sala": {"passed": sum(r["status"] == "PASS" for r in sala), "total": len(sala),
                     "exempt": [{"check": r["check"], "reason": r.get("reason", "")} for r in sala if r["status"] == "EXEMPT"],
                     "failures": [{"check": r["check"], "detail": r["detail"]} for r in sala if r["status"] == "FAIL"]},
            "films": out}


def esc(t):
    return str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def basic_block(st):
    c = st["counts"]
    li = []
    for x in st["films"]:
        why = "; ".join([e["reason"] for e in x["exempt"]] + [e["check"] + ": " + e["detail"] for e in x["failures"]])
        li.append(f'<li class="st-{x["state"]}"><b>{LABEL[x["state"]]}</b> · <a href="../{esc(x["page"])}">{esc(x["title"])}</a>'
                  f' <span class="n">{x["checks"]["passed"]}/{x["checks"]["total"]}</span>'
                  + (f'<br><small>{esc(why)}</small>' if why else "") + "</li>")
    return (f'{BEGIN}\n<p class="counts" id="counts">✓ {c["paso"]} pasó · ● {c["espera"]} espera tu firma · ✗ {c["fallo"]} falló · ⊘ {c["exenta"]} exenta</p>\n'
            f'<ol class="status" id="status">\n' + "\n".join(li) + f"\n</ol>\n{END}")


def write_status(films, check=False):
    st = build_status(films)
    js = json.dumps(st, ensure_ascii=False, indent=1) + "\n"
    page = open(PAGE, encoding="utf-8").read() if os.path.exists(PAGE) else ""
    i, j = page.find(BEGIN), page.find(END)
    newpage = page[:i] + basic_block(st) + page[j + len(END):] if i >= 0 and j > i else page
    if check:
        stale = []
        if not os.path.exists(STATUS) or open(STATUS, encoding="utf-8").read() != js:
            stale.append("proofs/status.json")
        if i < 0 or j < i or newpage != page:
            stale.append("paegr/index.html basic list")
        print("status: stale → run python3 scripts/check_osw.py --status: " + ", ".join(stale) if stale else "status: current", st["counts"])
        return 1 if stale else 0
    open(STATUS, "w", encoding="utf-8").write(js)
    if newpage != page:
        open(PAGE, "w", encoding="utf-8").write(newpage)
    print("wrote proofs/status.json + paegr/index.html basic list", st["counts"])
    return 0


if __name__ == "__main__":
    main()
