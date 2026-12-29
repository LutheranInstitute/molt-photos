/* Pægr TV · æ://motion_pictures · GPL-3.0-or-later
 * "TV is a computer; no remote; Pægr is better." The væwport is the system, TV is a surface in it,
 * Pægr is where the human seals. Reads ../proofs/status.json, pages each film into PÆGR (0.4.0, vendored,
 * WASM core with JS fallback). Holding v| for 2 s on a waiting film makes an æ2 receipt and an approval
 * file (approvals/<film>.json). It never changes approved_by_principal: that goes through a PR. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (id) => document.getElementById(id);
  const HOLD_MS = 2000;
  const ES = {}, EN = {
    kick: ">_ pægr tv · the sala is a computer",
    h1: "TV is a computer.",
    lede: "No remote: Pægr is better. The væwport is the system, TV is a surface inside it, and Pægr is where you seal. Every film runs through the OSW checks; the ones that pass and wait for your signature ring the pager.",
    how: "Tap a film waiting for your signature, write your words and hold v| for two seconds. You keep a receipt and an approval file. Sealing here approves nothing on its own: the file goes in through a PR (install.md §6). Evidence informs, you decide.",
    h2: "Status", src: "source:", seal: "Seal", words: "Your words",
    hold: "hold 2 s to seal", hint: "Press and hold (or Space/Enter) for two seconds. Let go early and nothing is sealed.",
    verify: "verify receipt", down: "download approval",
    next: "Save the file in approvals/ under its name, set approved_by_principal: true and approval in the manifest and in motion_pictures.json, and open a PR. check_osw.py accepts true only if the file verifies.",
  };
  const T = {
    es: { paso: "✓ pasó", espera: "● espera tu firma", fallo: "✗ falló", exenta: "⊘ exenta", sealme: "sellar →",
      counts: (c) => `✓ ${c.paso} pasó · ● ${c.espera} espera tu firma · ✗ ${c.fallo} falló · ⊘ ${c.exenta} exenta`,
      engine: (e) => `motor: ${e === "wasm" ? "WASM (Rust)" : "JS (respaldo)"}`, holding: "sellando… no sueltes", let: "sin firma · soltaste antes",
      sealed: "sellado ✓", intact: "✓ recibo íntegro · verificado en tu dispositivo", tampered: "✗ el recibo no verifica",
      summary: (c) => `${c.espera} película(s) esperan tu firma`, waitpage: "espera tu firma · mantené v|", grand: "aprobada antes de Pægr",
      nostatus: "No pude leer status.json; queda la lista de texto.", sealedfile: "sellada con Pægr" },
    en: { paso: "✓ passed", espera: "● awaits your signature", fallo: "✗ failed", exenta: "⊘ exempt", sealme: "seal →",
      counts: (c) => `✓ ${c.paso} passed · ● ${c.espera} await your signature · ✗ ${c.fallo} failed · ⊘ ${c.exenta} exempt`,
      engine: (e) => `engine: ${e === "wasm" ? "WASM (Rust)" : "JS (fallback)"}`, holding: "sealing… keep holding", let: "not signed · let go early",
      sealed: "sealed ✓", intact: "✓ receipt intact · verified on your device", tampered: "✗ receipt does not verify",
      summary: (c) => `${c.espera} film(s) await your signature`, waitpage: "awaits your signature · hold v|", grand: "approved before Pægr",
      nostatus: "Could not read status.json; the text list stays.", sealedfile: "sealed with Pægr" },
  };
  let lang = "es", status = null, pick = null, P = null, engine = "…";
  const t = () => T[lang];

  document.querySelectorAll("[data-i]").forEach((el) => { ES[el.dataset.i] = el.textContent; });
  function setLang(l) {
    lang = l; document.documentElement.lang = l;
    document.querySelectorAll("[data-i]").forEach((el) => { el.textContent = (l === "en" ? EN : ES)[el.dataset.i]; });
    $("lang").textContent = l === "en" ? "ES" : "EN"; $("lang").setAttribute("aria-label", l === "en" ? "Español" : "English");
    $("engine").textContent = t().engine(engine); render(); if (pick) showSeal(pick, false);
  }
  $("lang").addEventListener("click", () => setLang(lang === "es" ? "en" : "es"));

  const tierOf = (s) => (s === "espera" ? "ae2" : s === "paso" ? "info" : "no");
  function why(f) {
    return [...f.exempt.map((e) => e.reason), ...f.failures.map((e) => e.check + ": " + e.detail)].join("; ");
  }
  function render() {
    if (!status) return;
    $("counts").textContent = t().counts(status.counts);
    const ol = $("status"); ol.textContent = "";
    for (const f of status.films) {
      const li = document.createElement("li"); li.className = "st-" + f.state + (pick && pick.id === f.id ? " on" : "");
      li.dataset.id = f.id;
      const b = document.createElement("b"); b.textContent = t()[f.state]; li.append(b, " · ");
      const a = document.createElement("a"); a.href = "../" + f.page; a.textContent = f.title; li.append(a, " ");
      const n = document.createElement("span"); n.className = "n"; n.textContent = `${f.checks.passed}/${f.checks.total}` + (f.sealed_by_paegr ? " · 📟 " + t().sealedfile : ""); li.append(n);
      const w = why(f);
      if (w) { const s = document.createElement("small"); s.textContent = w; li.append(s); }
      if (f.state === "espera") {
        li.classList.add("pick"); li.tabIndex = 0; li.setAttribute("role", "button");
        li.setAttribute("aria-label", `${t().sealme} ${f.title}`);
        const go = document.createElement("span"); go.className = "go"; go.textContent = "📟 " + t().sealme; li.append(document.createElement("br"), go);
        const choose = (ev) => { if (ev.target.closest("a")) return; ev.preventDefault(); showSeal(f, true); };
        li.addEventListener("click", choose);
        li.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") choose(ev); });
      }
      ol.append(li);
    }
  }

  function page(f) { // one film onto the pager
    if (!P) return;
    const tier = tierOf(f.state);
    P.page({ from: (tier === "ae2" ? "æ2 · " : "") + "OSW → " + (lang === "en" ? "YOU" : "VOS"),
      msg: f.title + "\n" + (f.state === "espera" ? t().waitpage : t()[f.state] + (f.grandfathered ? " · " + t().grand : "")),
      tier, sticky: tier === "ae2", ms: 2600 });
  }

  function showSeal(f, scroll) {
    pick = f; render();
    $("seal").hidden = false; $("sfilm").textContent = f.title;
    $("ssha").textContent = "manifest sha256 " + f.manifest_sha256;
    $("receipt").hidden = true; $("hold").classList.remove("done"); $("bar").style.width = "0%";
    $("holdlabel").textContent = (lang === "en" ? EN : ES).hold;
    if (scroll) { page(f); $("seal").scrollIntoView({ block: "start" }); $("words").focus({ preventScroll: true }); }
  }

  // ── hold v| : the gate is PÆGR's core (WASM or JS); the bar is P.sign() ──
  let t0 = 0, raf = 0, busy = false;
  function frame() {
    const p = Math.min(1, (performance.now() - t0) / HOLD_MS);
    $("bar").style.width = Math.round(p * 100) + "%"; P.sign(p);
    const g = P.core ? P.core.sign(p) : (p >= 1 ? "signed" : "holding");
    if (g === "signed" || p >= 1) { raf = 0; seal(); } else raf = requestAnimationFrame(frame);
  }
  function down(ev) {
    if (!pick || busy || raf) return; if (ev) ev.preventDefault();
    if (P.core) P.core.ask();
    t0 = performance.now(); $("holdlabel").textContent = t().holding; raf = requestAnimationFrame(frame);
  }
  function up() {
    if (!raf) return; cancelAnimationFrame(raf); raf = 0;
    if (P.core) P.core.release();
    $("bar").style.width = "0%"; P.sign(0); $("holdlabel").textContent = t().let;
  }
  const hold = $("hold");
  hold.addEventListener("pointerdown", (e) => { hold.setPointerCapture && hold.setPointerCapture(e.pointerId); down(e); });
  hold.addEventListener("pointerup", up); hold.addEventListener("pointercancel", up); hold.addEventListener("lostpointercapture", up);
  hold.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); else if (e.key === " " || e.key === "Enter") e.preventDefault(); });
  hold.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") up(); });
  hold.addEventListener("contextmenu", (e) => e.preventDefault());

  let lastUrl = null;
  async function seal() {
    busy = true;
    const f = pick, words = $("words").value.trim() || (lang === "en" ? "Yes" : "Sí");
    try {
      const r = await P.receipt({ tier: "æ2", authority: "principal · human hold", film: f.id, manifest_sha256: f.manifest_sha256, words });
      const v = await PAEGR.verify(JSON.parse(JSON.stringify(r)));
      const approval = { format: "ae.osw.approval/0.1", film: f.id, title: f.title, manifest_sha256: f.manifest_sha256,
        t: r.t, words, by: "Yael Méndez (principal)", engine: P.engine, receipt: r,
        verify: P.link(r, new URL("r/", location.href).href),
        note: "Sealed in Pægr TV. Approves nothing until committed to approvals/ through a PR; check_osw.py verifies it." };
      const blob = new Blob([JSON.stringify(approval, null, 1) + "\n"], { type: "application/json" });
      if (lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = URL.createObjectURL(blob);
      const d = $("rdown"); d.href = lastUrl; d.download = f.id + ".json";
      $("rverify").href = approval.verify;
      $("rae").textContent = r.ae + " · " + r.hash;
      $("rstate").textContent = (v.ok ? t().intact : t().tampered) + " · " + t().engine(P.engine);
      $("rstate").className = v.ok ? "ok" : "ok bad";
      $("receipt").hidden = false; hold.classList.add("done"); $("holdlabel").textContent = t().sealed;
      P.page({ from: "📟:///receipts/" + String(r.n).padStart(3, "0"), msg: f.title + "\n" + r.ae, tier: "info", ms: 3200 });
      window.__paegrTV = { receipt: r, approval, ok: v.ok };
    } finally { busy = false; }
  }

  // ── boot ──
  (async () => {
    try { engine = await PAEGR.ready; } catch (_) { engine = "js"; }
    P = PAEGR.create({ space: "molt-photos", beep: false });
    for (let i = 0; i < 300 && !P.core; i++) await new Promise((ok) => setTimeout(ok, 10)); // genesis hash → core ready
    $("engine").textContent = t().engine(engine);
    try {
      const res = await fetch("../proofs/status.json", { cache: "no-cache" });
      status = await res.json(); render();
      const q = []; // page each film into PÆGR's queue: no > ae2 > info
      for (const f of status.films) P.core && P.core.push({ id: f.id, tier: tierOf(f.state) });
      if (P.core) while (P.core.length) q.push(P.core.next());
      window.__paegrQueue = q;
      P.page({ from: "OSW → " + (lang === "en" ? "YOU" : "VOS"), msg: t().summary(status.counts) + "\n" + t().counts(status.counts), tier: status.counts.espera ? "ae2" : "info", ms: 4200 });
    } catch (_) { $("counts").textContent += " · " + t().nostatus; }
  })();
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const root = new URL("../", location.href);
    navigator.serviceWorker.register(new URL("sw.js", root).href, { scope: root.pathname }).catch(() => {});
  }
})();
