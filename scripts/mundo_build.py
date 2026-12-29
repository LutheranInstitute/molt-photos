#!/usr/bin/env python3
"""mundo_build.py · build mundo/channels.json for the «mundo» channel (outside the sala).

Stdlib only.  python3 scripts/mundo_build.py [--src DIR]   (DIR = already-downloaded API JSON, for offline runs)
Source: iptv-org/api (https://github.com/iptv-org/api) · data from iptv-org/database · The Unlicense (public domain).
Writes mundo/channels.json (compact, ≤ CAP channels) and mundo/SOURCE.md (fetch date + attribution).

Keeps a channel only if ALL hold:
  · it has at least one https stream that needs no special Referer/User-Agent (a browser page cannot set those);
  · is_nsfw is false, it is not closed/replaced, and it is not on the iptv-org blocklist;
  · language: the feed its chosen stream carries is in Spanish (spa), or its country is in LATAM (feeds without a language);
    US channels count only when a feed is in Spanish;
  · category: news, education, kids, culture, music, religious, documentary (ids checked against categories.json).
Logos are kept as text (URL) only; the page never loads them. Streams are links to servers we do not control.
SPDX-License-Identifier: GPL-3.0-or-later
"""
import datetime
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://iptv-org.github.io/api/"
FILES = ["channels", "feeds", "streams", "categories", "countries", "blocklist", "logos"]
CATS = ["news", "education", "kids", "culture", "music", "religious", "documentary"]
LATAM = ["GT", "MX", "SV", "HN", "NI", "CR", "PA", "CO", "AR", "CL", "PE"]
US = "US"
CAP = 400
QRANK = {"2160p": 6, "1440p": 5, "1080p": 4, "1080i": 4, "720p": 3, "576p": 2, "576i": 2, "480p": 1, "480i": 1}


def load(name, src):
    if src:
        return json.load(open(os.path.join(src, name + ".json"), encoding="utf-8"))
    req = urllib.request.Request(API + name + ".json", headers={"User-Agent": "molt-photos-mundo/0.1"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    src = sys.argv[sys.argv.index("--src") + 1] if "--src" in sys.argv else None
    d = {n: load(n, src) for n in FILES}
    known = {c["id"] for c in d["categories"]}
    missing = [c for c in CATS if c not in known]
    if missing:
        sys.exit(f"category ids not in iptv-org categories.json: {missing}")
    cname = {c["code"]: c["name"] for c in d["countries"]}
    blocked = {b["channel"] for b in d["blocklist"]}
    flang, main = {}, {}  # languages per (channel, feed); main feed per channel
    for f in d["feeds"]:
        flang[(f["channel"], f["id"])] = sorted(f.get("languages") or [])
        if f.get("is_main") or f["channel"] not in main:
            main[f["channel"]] = f["id"]
    logo = {}
    for l in d["logos"]:
        if l.get("feed") is None and l.get("in_use") and l["channel"] not in logo:
            logo[l["channel"]] = l["url"]
    best = {}
    for s in d["streams"]:
        ch, u = s.get("channel"), s.get("url") or ""
        if not ch or not u.startswith("https://") or s.get("referrer") or s.get("user_agent"):
            continue
        ls = flang.get((ch, s.get("feed") or main.get(ch)), [])
        # a channel with several feeds (e.g. France 24) must play its Spanish feed, not another language
        score = (50 if "spa" in ls else 0) + (0 if s.get("labels") else 10) + QRANK.get(s.get("quality") or "", 0) + (2 if ".m3u8" in u else 0)
        if ch not in best or score > best[ch][0]:
            best[ch] = (score, s, ls)
    out = []
    for c in d["channels"]:
        cid = c["id"]
        if cid not in best or c.get("is_nsfw") or c.get("closed") or c.get("replaced_by") or cid in blocked:
            continue
        cats = [x for x in c.get("categories") or [] if x in CATS]
        if not cats:
            continue
        score, s, ls = best[cid]  # languages of the feed this stream carries
        spa = "spa" in ls
        country = c.get("country") or ""
        if not (spa or (country in LATAM and not ls)):
            continue
        out.append({
            "id": cid, "name": c["name"], "country": country, "langs": ls, "categories": cats,
            "logo": logo.get(cid), "stream": s["url"], "quality": s.get("quality"),
            "labels": s.get("labels") or [], "website": c.get("website"),
            "_rank": (score % 50, country in LATAM or country == US, spa),
        })
    total = len(out)
    out.sort(key=lambda x: (x["_rank"], x["name"].lower()), reverse=True)
    out = out[:CAP]
    for x in out:
        del x["_rank"]
    out.sort(key=lambda x: (x["country"], x["name"].lower()))
    countries = sorted({x["country"] for x in out})
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()
    doc = {
        "format": "ae.mundo.channels/0.1",
        "fetched": now,
        "source": "https://github.com/iptv-org/api (data: https://github.com/iptv-org/database) · The Unlicense, public domain",
        "notice": "Señales externas enviadas por usuarios a iptv-org. Ni iptv-org ni la sala controlan esos servidores. Fuera de la sala; sin garantía.",
        "filter": {"categories": CATS, "languages": ["spa"], "countries": LATAM + [US + " (spa only)"],
                   "https_only": True, "no_referrer_or_user_agent": True, "nsfw": False, "closed": False, "blocklist": True,
                   "matched": total, "cap": CAP},
        "countries": {k: cname.get(k, k) for k in countries},
        "channels": out,
    }
    os.makedirs(os.path.join(ROOT, "mundo"), exist_ok=True)
    p = os.path.join(ROOT, "mundo", "channels.json")
    with open(p, "w", encoding="utf-8") as f:
        f.write(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    with open(os.path.join(ROOT, "mundo", "SOURCE.md"), "w", encoding="utf-8") as f:
        f.write(SOURCE.format(now=now, n=len(out), total=total, cats=", ".join(CATS), countries=", ".join(LATAM)))
    write_basic(doc)
    print(f"mundo: {len(out)} channels (matched {total}, cap {CAP}) · {os.path.getsize(p)} bytes · {now}")


BEGIN, END = "<!-- basic:begin · generated by scripts/mundo_build.py -->", "<!-- basic:end -->"


def esc(t):
    return str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def basic_block(doc):
    li = [f'<li><b>{esc(c["name"])}</b> <small>{esc(doc["countries"].get(c["country"], c["country"]))} · {esc(" · ".join(c["categories"]))}</small><br>'
          f'<a href="{esc(c["stream"])}" rel="noopener noreferrer nofollow">señal externa ↗</a></li>' for c in doc["channels"]]
    return f'{BEGIN}\n<ol class="basic" id="basic">\n' + "\n".join(li) + f"\n</ol>\n{END}"


def write_basic(doc):
    """No-JS text list inside mundo/index.html (links are text a reader may follow; nothing is loaded)."""
    p = os.path.join(ROOT, "mundo", "index.html")
    page = open(p, encoding="utf-8").read()
    i, j = page.find(BEGIN), page.find(END)
    if i < 0 or j < i:
        sys.exit("mundo/index.html: basic markers missing")
    open(p, "w", encoding="utf-8").write(page[:i] + basic_block(doc) + page[j + len(END):])


SOURCE = """# mundo · fuente y atribución

Datos: **iptv-org** · API https://github.com/iptv-org/api · base de datos https://github.com/iptv-org/database.
Licencia de los datos: The Unlicense (dominio público). Igual damos crédito: gracias, iptv-org.

- Descargado: {now} (UTC) por `scripts/mundo_build.py`.
- Canales en `channels.json`: {n} (coincidieron {total}; tope 400).
- Filtro: con señal https que no pide Referer/User-Agent; is_nsfw falso; no cerrado ni reemplazado; fuera de la blocklist de iptv-org;
  idioma español (spa), o país {countries} sin idioma declarado; EE. UU. solo en español;
  categorías: {cats}.
- Logos: solo el texto de la URL; la página no los carga (cero pedidos a otros orígenes hasta que tocás un canal).

Aviso de iptv-org (README de iptv-org/iptv, «Legal»): los enlaces son URLs de señales públicas enviadas por usuarios;
iptv-org no controla el destino del enlace. La sala tampoco: **mundo está fuera de la sala**, no es una película,
no entra en las pruebas OSW y no hay garantía ni derechos de la sala sobre ninguna señal.
"""

if __name__ == "__main__":
    main()
