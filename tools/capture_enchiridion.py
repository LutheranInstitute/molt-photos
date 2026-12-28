"""Playwright 390 px @2x capture of the taller CommandPrompt/ae-package in Español: top, demo, pasaje-30 (HOLD), pasaje-ok, Descargar ejemplo → own copy."""
import os, json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
URL="https://commandprompt-ae-package.static.hf.space/"
px=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy"); u=urlparse(px) if px else None
prox={"server":f"{u.scheme}://{u.hostname}:{u.port}","username":u.username or "","password":u.password or ""} if u else None
BOX = """(()=>{const g=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top+scrollY,r.width,r.height]};
return {lang:g('#lang'),demo:g('#demo'),dl:g('a[download]'),choose:g('label[for=file]'),status:g('#status'),facts:g('.facts'),preview:g('#preview'),digest:g('#digest'),pre:g('#data'),work:g('.work'),h1:g('h1')}})()"""
out={}
with sync_playwright() as p:
    b=p.chromium.launch(**({"proxy":prox} if prox else {}))
    ctx=b.new_context(ignore_https_errors=True, viewport={"width":390,"height":844}, device_scale_factor=2, accept_downloads=True, is_mobile=True, has_touch=True)
    pg=ctx.new_page()
    pg.goto(URL, wait_until="networkidle", timeout=90000); pg.wait_for_timeout(1500)
    pg.select_option("#lang", "es"); pg.wait_for_timeout(800)
    pg.screenshot(path="cap/s_top.png", full_page=True); out["top"]={"boxes":pg.evaluate(BOX)}
    def shot(name, files=None, demo=False):
        if demo: pg.click("#demo")
        if files: pg.set_input_files("#file", files)
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f"cap/s_{name}.png", full_page=True)
        out[name]={"boxes":pg.evaluate(BOX),"status":pg.inner_text("#status"),"preview":pg.inner_text("#preview"),"signature":pg.inner_text("#signature"),"digest":pg.inner_text("#digest")}
        pg.click("#clear"); pg.wait_for_timeout(600)
    shot("demo", demo=True)
    shot("bad", files="cap/pasaje-30.æ")
    shot("ok", files="cap/pasaje-ok.æ")
    with pg.expect_download() as dl: pg.click("text=Descargar ejemplo")
    dl.value.save_as("cap/mi-copia-sample.æ"); out["download_name"]=dl.value.suggested_filename
    shot("mine", files="cap/mi-copia-sample.æ")
    b.close()
json.dump(out, open("cap/states.json","w"), ensure_ascii=False, indent=1)
for k,v in out.items(): print(k, json.dumps(v, ensure_ascii=False)[:700])
