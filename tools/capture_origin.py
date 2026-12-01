"""Frame-exact capture of the live ORIGIN page (myaelmendez.github.io/origin/flight/) in headless Chromium.
The page's own code renders every frame; a virtual clock (performance.now + requestAnimationFrame) steps it at 30 fps
so each screenshot is one frame, and Math.random is seeded so the run is reproducible.
Input goes through the page's own controls: click #bPlay (Despegar), and real mouse moves (pointermove) aimed at the next gate.
Usage: capture.py OUTDIR   -> OUTDIR/%05d.jpg + OUTDIR/log.json
SPDX-License-Identifier: GPL-3.0-or-later"""
import sys, os, json, time, pathlib
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = "https://myaelmendez.github.io/origin/flight/"
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
VW, VH, FPS = 540, 960, 30
TITLE_S, PLAY_S, OVER_S = 2.5, 24.0, 4.0

INIT = """(()=>{let now=0;const q=[];
performance.now=()=>now;
window.requestAnimationFrame=cb=>{q.push(cb);return q.length};
window.__step=ms=>{now+=ms;const cbs=q.splice(0);for(const cb of cbs)cb(now);};
let s=20261201;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
try{localStorage.setItem('origin.lang','es');localStorage.removeItem('origin.best')}catch(_){}})();"""

# next undone gate ahead of the jet, mapped back to the pointer position the page's aim() expects
TARGET = """()=>{const ahead=gates.filter(g=>!g.done&&g.z>ZP).sort((a,b)=>a.z-b.z)[0];
const r={state,score,streak,best,light:+light.toFixed(3),W,H};
if(ahead){r.tx=ahead.x;r.ty=ahead.y;r.z=ahead.z;r.node=ahead.n.name}return r}"""

px = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
u = urlparse(px) if px else None
prox = {"server": f"{u.scheme}://{u.hostname}:{u.port}", "username": u.username or "", "password": u.password or ""} if u else None
log = []
with sync_playwright() as p:
    b = p.chromium.launch(**({"proxy": prox} if prox else {}))
    ctx = b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=2, locale="es-419", is_mobile=True, has_touch=True,
                        ignore_https_errors=True)
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    r = pg.goto(URL, wait_until="load", timeout=60000)
    status = r.status if r else None
    pg.wait_for_timeout(800)
    n = 0
    def shot(phase, info=None):
        global n
        pg.screenshot(path=str(OUT / f"{n:05d}.jpg"), type="jpeg", quality=93)
        log.append({"f": n, "phase": phase, **(info or {})}); n += 1
    dt = 1000 / FPS
    for i in range(int(TITLE_S * FPS)):
        pg.evaluate(f"__step({dt})"); shot("title")
    pg.click("#bPlay")                     # Despegar
    t0 = time.time(); miss_from = None
    i = 0
    while True:
        info = pg.evaluate(TARGET)
        tsec = i / FPS
        if info["state"] != "play": break
        if tsec < PLAY_S and "tx" in info:
            # aim at the gate centre (with a small deliberate offset on some gates so the streak varies)
            off = 0.0
            tx, ty = info["tx"] + off, info["ty"]
        else:
            if miss_from is None: miss_from = i
            tx, ty = (3.9, -2.3)            # fly to a corner, away from the gates: misses drain the light
        cx = ((tx / (4 * 1.15)) + 1) / 2 * info["W"]
        cy = (-ty / (2.4 * 1.2) + 1.04) / 2 * info["H"]
        pg.mouse.move(max(1, min(VW - 1, cx)), max(1, min(VH - 1, cy)))
        pg.evaluate(f"__step({dt})")
        shot("play" if miss_from is None else "fall", {k: info.get(k) for k in ("score", "streak", "light", "node")})
        i += 1
        if i > (PLAY_S + 30) * FPS: break
    for k in range(int(OVER_S * FPS)):
        pg.evaluate(f"__step({dt})"); shot("over")
    html_txt = pg.evaluate("[document.getElementById('oTitle').textContent, document.getElementById('oStats').textContent]")
    b.close()
json.dump({"url": URL, "status": status, "viewport": [VW, VH, 2], "fps": FPS, "frames": n, "over": html_txt,
           "miss_from": miss_from, "secs": round(time.time() - t0, 1), "log": log}, open(OUT / "log.json", "w"), ensure_ascii=False)
print("done", n, status, html_txt)
