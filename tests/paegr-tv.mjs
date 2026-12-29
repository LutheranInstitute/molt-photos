// Headless test of /paegr/ (Pægr TV), local only: node tests/paegr-tv.mjs [shots-dir]  (needs playwright + chromium).
// Status list, hold v| → receipt (WASM / no WASM), approval download → check_osw (temporarily edits and restores one manifest), nojs, 390 px, 0 other-origin.
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."); const shots = process.argv[2] || fs.mkdtempSync("/tmp/paegr-tv-");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".svg": "image/svg+xml", ".otf": "font/otf", ".ttf": "font/ttf", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".md": "text/plain; charset=utf-8" };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\/molt-photos/, ""); if (f.endsWith("/")) f += "index.html";
  const fp = path.join(root, f); if (!fp.startsWith(root) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(fp)] || "application/octet-stream" }); fs.createReadStream(fp).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const O = `http://127.0.0.1:${srv.address().port}/molt-photos`;
const browser = await chromium.launch();
let fails = 0; const ck = (c, m) => { console.log(c ? "✓" : "✗", m); if (!c) fails++; };
const sh = (args) => { try { return execFileSync("python3", args, { cwd: root, encoding: "utf8" }); } catch (e) { return (e.stdout || "") + (e.stderr || "") + " EXIT" + e.status; } };
async function run(mode) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: mode !== "nojs", acceptDownloads: true, reducedMotion: mode === "nowasm" ? "reduce" : "no-preference" });
  if (mode === "nowasm") await ctx.addInitScript(() => { delete window.WebAssembly; });
  const reqs = []; ctx.on("request", (q) => reqs.push(q.url()));
  const page = await ctx.newPage(); const errs = [], csp = [];
  page.on("pageerror", (e) => errs.push(String(e))); page.on("console", (m) => { if (/Content Security Policy|Refused/i.test(m.text())) csp.push(m.text()); });
  await page.goto(O + "/paegr/"); await page.waitForLoadState("networkidle");
  const n = await page.locator("#status li").count(); ck(n === 25, `${mode}: ${n} películas en la lista`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth); ck(sw <= 390, `${mode}: 390 px sin scroll horizontal (scrollWidth ${sw})`);
  if (mode === "nojs") {
    ck(await page.locator("#counts").isVisible(), "nojs: conteo visible como texto: " + (await page.textContent("#counts")));
    ck(!(await page.locator("#seal").isVisible()) && !(await page.locator("#lang").isVisible()), "nojs: sin controles");
    await page.screenshot({ path: `${shots}/nojs-390.png`, fullPage: false });
  } else {
    await page.waitForFunction(() => !/…/.test(document.getElementById("engine").textContent));
    const eng = await page.evaluate(() => PAEGR.engine); ck(eng === (mode === "wasm" ? "wasm" : "js"), `${mode}: motor ${eng}`);
    const q = await page.evaluate(() => (window.__paegrQueue || []).map((x) => x.tier)); ck(q.length === 25 && q[0] !== "info", `${mode}: 25 páginas en la cola PÆGR, orden ${[...new Set(q)].join(">")}`);
    const lb = await page.locator("#lang").boundingBox(); ck(lb.width >= 44 && lb.height >= 44, `${mode}: botón EN ≥44px`);
    const pick = page.locator("#status li.pick").first(); const pb = await pick.boundingBox(); ck(pb.height >= 44, `${mode}: tarjeta en espera ≥44px`);
    const id = await pick.getAttribute("data-id"); await pick.click();
    await page.fill("#words", "Sí, apruebo el corte final (prueba headless)");
    const b = await page.locator("#hold").boundingBox(); ck(b.height >= 44 && b.width >= 44, `${mode}: v| ≥44px (${Math.round(b.width)}×${Math.round(b.height)})`);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(200);
    ck(!(await page.evaluate(() => !!window.__paegrTV)) && (await page.locator("#receipt").isHidden()), `${mode}: soltar a 0.7 s no sella`);
    await page.mouse.down(); await page.waitForTimeout(2300); await page.mouse.up();
    await page.waitForFunction(() => !!window.__paegrTV);
    const v = await page.evaluate(() => ({ ok: window.__paegrTV.ok, eng: window.__paegrTV.approval.engine, ae: window.__paegrTV.receipt.ae, link: window.__paegrTV.approval.verify }));
    ck(v.ok, `${mode}: recibo íntegro ${v.ae}`); ck(v.eng === (mode === "wasm" ? "wasm" : "js"), `${mode}: cadena firmada por motor ${v.eng}`);
    if (mode === "wasm") await page.screenshot({ path: `${shots}/wasm-sealed-390.png` });
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#rdown")]);
    ck(dl.suggestedFilename() === id + ".json", `${mode}: descarga ${dl.suggestedFilename()}`);
    const dest = path.join(root, "approvals", id + ".json"); await dl.saveAs(dest);
    fs.copyFileSync(dest, `${shots}/${mode}-${id}.json`);
    const out = sh(["scripts/check_osw.py", "-v"]);
    const row = out.split("\n").find((l) => l.includes(id) && l.includes("OSW-14")) || "";
    ck(/^PASS/.test(row) && row.includes("sello Pægr verificado") && /0 fail/.test(out), `${mode}: check_osw acepta approvals/${id}.json · ${row.slice(0, 40).trim()}…`);
    // flip approved_by_principal → true in manifest + index, check passes; tamper words → fails
    const mp = path.join(root, "films", id, "manifest.json"), ix = path.join(root, "motion_pictures.json");
    const m0 = fs.readFileSync(mp, "utf8"), i0 = fs.readFileSync(ix, "utf8");
    const m = JSON.parse(m0); m.approved_by_principal = true; m.approval = { by: "Yael Méndez", words: "prueba", date: "2026-12-29", paegr: `approvals/${id}.json` }; fs.writeFileSync(mp, JSON.stringify(m, null, 1));
    const ixj = JSON.parse(i0); ixj.films.find((f) => f.slug === id).approved_by_principal = true; fs.writeFileSync(ix, JSON.stringify(ixj, null, 1));
    const out2 = sh(["scripts/check_osw.py"]); if (!/0 fail/.test(out2)) console.log(out2.split("\n").filter(l=>!l.startsWith("EXEMPT")).join("\n").slice(0,800)); ck(/0 fail/.test(out2), `${mode}: con approved_by_principal true + archivo → 0 fail`);
    const a = JSON.parse(fs.readFileSync(dest, "utf8")); a.words = a.receipt.words = "otra cosa"; fs.writeFileSync(dest, JSON.stringify(a));
    const out3 = sh(["scripts/check_osw.py"]); ck(/receipt hash does not verify/.test(out3) && !/0 fail/.test(out3), `${mode}: archivo alterado → FAIL`);
    fs.unlinkSync(dest); const out4 = sh(["scripts/check_osw.py"]); ck(/without approvals/.test(out4), `${mode}: true sin archivo → FAIL`);
    fs.writeFileSync(mp, m0); fs.writeFileSync(ix, i0);
    ck(/0 fail/.test(sh(["scripts/check_osw.py"])), `${mode}: repo restaurado, 0 fail`);
    // verify page (same fragment), and approval-file verifier
    const p2 = await ctx.newPage(); const vlink = new URL(v.link); await p2.goto(O + "/paegr/r/" + vlink.hash);
    await p2.waitForFunction(() => !!window.__verify); const vv = await p2.evaluate(() => window.__verify);
    ck(vv.ok && vv.engine === (mode === "wasm" ? "wasm" : "js"), `${mode}: /paegr/r/ verifica ✓ (${vv.engine})`);
    await p2.setInputFiles("#file", `${shots}/${mode}-${id}.json`); await p2.waitForFunction(() => document.getElementById("fst").textContent.length > 0);
    const ft = await p2.textContent("#fst"); ck(ft.startsWith("✓"), `${mode}: verificador de archivo: ${ft}`);
    const sw2 = await p2.evaluate(() => document.documentElement.scrollWidth); ck(sw2 <= 390, `${mode}: /r/ 390 px sin scroll (${sw2})`);
    await p2.close();
    if (mode === "nowasm") {
      const anim = await page.evaluate(() => { const e = document.querySelector(".paegr"); e.classList.add("ae2"); return getComputedStyle(e).animationName; });
      ck(anim === "none", `nowasm+reduce: pager sin animación (${anim})`);
    }
    await page.click("#lang"); ck((await page.textContent("h1")).startsWith("TV is a computer"), `${mode}: EN toggle`);
    ck(errs.length === 0, `${mode}: sin errores ${errs.join(" ")}`);
    ck(csp.length === 0, `${mode}: sin violaciones CSP ${csp.join(" | ").slice(0, 300)}`);
  }
  // sala header link
  const s = await ctx.newPage(); await s.goto(O + "/"); const pg = s.locator("header a.pg");
  const gb = await pg.boundingBox(); ck(gb && gb.height >= 44 && gb.x + gb.width <= 390, `${mode}: sala 📟 Pægr en la cabecera ≥44px, dentro de 390`);
  ck((await s.evaluate(() => document.documentElement.scrollWidth)) <= 390, `${mode}: sala 390 px sin scroll`);
  if (mode === "wasm") await s.screenshot({ path: `${shots}/sala-header-390.png`, clip: { x: 0, y: 0, width: 390, height: 120 } });
  await s.close();
  const foreign = reqs.filter((u) => !u.startsWith(O)); ck(foreign.length === 0, `${mode}: 0 pedidos a otros orígenes (${reqs.length} total) ${foreign.slice(0, 3).join(" ")}`);
  ck(reqs.some((u) => u.endsWith("paegr_core.wasm")) === (mode === "wasm"), `${mode}: paegr_core.wasm ${mode === "wasm" ? "cargado" : "no pedido"}`);
  await ctx.close();
}
for (const m of ["wasm", "nowasm", "nojs"]) await run(m);
await browser.close(); srv.close(); console.log(fails ? `FAIL ${fails}` : "ok paegr-tv"); process.exit(fails ? 1 : 0);
