/*! PÆGR · paegr.js 0.4.0 · agents page the human, the human signs last.
 *  MIT License · © 2026 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Source: 🐙📜://LutheranInstitute/paegr · Distribution: 🤗>_://CommandPrompt/paegr
 *  No dependencies. One element, one page at a time, SHA-256 receipt chain.
 *  0.4: væwport core — queue, hold-to-sign gate and receipt chain run in Rust → WASM (paegr_core.wasm,
 *       same origin, no bundler); falls back to this JS when WebAssembly is unavailable. Same API, same bytes.
 *  0.3: æQR — each receipt packs into a verify link + QR (qr.js, MIT © Kazuhiko Arase, optional).
 *  0.2: every receipt carries its æ:/// address (æ:///<space>/receipts/NNN#hash12) and tier (æ0–æ3).
 */
(function (root) {
  "use strict";
  const CSS = `.paegr{position:fixed;left:50%;transform:translateX(-50%);bottom:max(24px,env(safe-area-inset-bottom));z-index:2147483000;width:min(88vw,360px);
  background:#92b84a;color:#131c09;border:2px solid #2b3818;border-radius:6px;padding:6px 10px;font:700 12px/1.4 ui-monospace,Menlo,Consolas,monospace;
  box-shadow:inset 0 2px 8px #0006,0 0 18px #92b84a55;opacity:0;pointer-events:none;transition:opacity .2s;overflow:hidden}
  .paegr.on{opacity:1}.paegr.ae2{background:#00f3ff;box-shadow:inset 0 2px 8px #0006,0 0 22px #00f3ffaa;animation:paegr-b .5s steps(2) infinite}
  .paegr.no{background:#ff6b5a}@keyframes paegr-b{50%{filter:brightness(1.25)}}
  .paegr::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#0000000f 0 1px,transparent 1px 3px)}
  .paegr .ph{display:flex;justify-content:space-between;gap:8px;font-size:10px;opacity:.8;border-bottom:1px dashed #131c0966;margin-bottom:2px}
  .paegr .pm{white-space:pre-line}.paegr .pb{height:3px;background:#131c0933;margin-top:4px}.paegr .pb i{display:block;height:100%;width:0;background:#131c09}
  @media (prefers-reduced-motion:reduce){.paegr{transition:none}.paegr.ae2{animation:none}}`;
  const enc = new TextEncoder(), dec = new TextDecoder();
  // ── væwport core: Rust → WASM, hand-written glue (no wasm-bindgen, no bundler, no CDN) ──
  const doc = root.document, cur = doc && doc.currentScript;
  const WASM_URL = root.PAEGR_WASM || (cur && cur.src ? new URL("paegr_core.wasm", cur.src).href : null);
  let W = null, engine = "loading";
  const ready = (async () => {
    try {
      if (root.PAEGR_NO_WASM || typeof WebAssembly !== "object" || !WASM_URL || typeof fetch !== "function") throw 0;
      const res = await fetch(WASM_URL, { credentials: "same-origin" }); if (!res.ok) throw 0;
      const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
      W = instance.exports; engine = "wasm";
    } catch (_) { W = null; engine = "js"; }
    return engine;
  })();
  const put = (str) => { const b = enc.encode(str), p = W.pg_alloc(b.length); new Uint8Array(W.memory.buffer, p, b.length).set(b); return [p, b.length]; };
  const out = () => dec.decode(new Uint8Array(W.memory.buffer, W.pg_out_ptr(), W.pg_out_len()));
  function call(fn, ...strs) { // strings in, numbers pass through; frees what it allocated
    const a = [], f = []; for (const x of strs) { if (typeof x === "string") { const [p, l] = put(x); a.push(p, l); f.push([p, l]); } else a.push(x); }
    try { return W[fn](...a); } finally { for (const [p, l] of f) W.pg_free(p, l); }
  }
  async function sha256(txt) {
    await ready;
    if (W) { try { call("pg_sha256", txt); return out(); } catch (_) {} }
    if (!(root.crypto && crypto.subtle)) return "no-subtle";
    const b = await crypto.subtle.digest("SHA-256", enc.encode(txt));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  /** queue + gate, in WASM when loaded, else the same rules in JS (no > ae2 > info, FIFO; ‰ hold, refuse) */
  const TIER = { info: 0, ae2: 1, no: 2 }, TIERN = ["info", "ae2", "no"], GATE = ["idle", "holding", "signed", "refused"];
  function makeCore() {
    if (W) {
      const q = W.pg_queue_new(), g = W.pg_gate_new();
      return { engine: "wasm",
        push: (page) => call("pg_queue_push", q, TIER[page && page.tier] || 0, JSON.stringify(page || {})),
        next: () => { const t = W.pg_queue_pop(q); return t < 0 ? null : Object.assign(JSON.parse(out()), { tier: TIERN[t] }); },
        get length() { return W.pg_queue_len(q); },
        ask: () => W.pg_gate_ask(g), sign: (p) => GATE[W.pg_gate_sign(g, Math.round(Math.max(0, Math.min(1, +p || 0)) * 1000))],
        release: () => GATE[W.pg_gate_release(g)], refuse: () => GATE[W.pg_gate_refuse(g)] };
    }
    const lanes = [[], [], []]; let asked = false, pm = 0, done = null;
    const st = () => done || (asked && pm > 0 ? "holding" : "idle");
    return { engine: "js",
      push: (page) => { lanes[TIER[page && page.tier] || 0].push(Object.assign({}, page)); return lanes.reduce((a, l) => a + l.length, 0); },
      next: () => { for (let i = 2; i >= 0; i--) if (lanes[i].length) return Object.assign(lanes[i].shift(), { tier: TIERN[i] }); return null; },
      get length() { return lanes.reduce((a, l) => a + l.length, 0); },
      ask: () => { asked = true; pm = 0; done = null; },
      sign: (p) => { if (done || !asked) return st(); pm = Math.round(Math.max(0, Math.min(1, +p || 0)) * 1000); if (pm >= 1000) done = "signed"; return st(); },
      release: () => { if (!done) pm = 0; return st(); }, refuse: () => { if (asked && !done) done = "refused"; return st(); } };
  }
  const VERIFY = "https://lutheraninstitute.github.io/paegr/r/";
  const b64u = (str) => btoa(String.fromCharCode(...enc.encode(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
  /** core: the receipt as it was hashed (creation key order, without hash/uri/ae) */
  function core(r) { const c = {}; for (const k of Object.keys(r)) if (k !== "hash" && k !== "uri" && k !== "ae") c[k] = r[k]; return c; }
  /** link(r, base) → verify URL carrying the receipt in its #fragment (never sent to a server) */
  function link(r, base = VERIFY) { return base + "#" + b64u(JSON.stringify(Object.assign(core(r), { hash: r.hash }))); }
  /** verify(linkOrObj) → Promise<{ok, receipt, ae}> · integrity check (SHA-256), not a signature */
  async function verify(x) {
    const o = typeof x === "string" ? JSON.parse(unb64u(x.includes("#") ? x.slice(x.indexOf("#") + 1) : x)) : x;
    const c = core(o); delete c.hash; const h = await sha256(o.prev + "|" + JSON.stringify(c));
    const nn = String(o.n).padStart(3, "0"); return { ok: h === o.hash, receipt: o, ae: "æ:///" + o.space + "/receipts/" + nn + "#" + String(o.hash).slice(0, 12) };
  }
  /** qr(text, cell) → SVG string, or null when qr.js is not loaded */
  function qr(text, cell = 4) {
    if (typeof root.qrcode !== "function") return null;
    const q = root.qrcode(0, "M"); q.addData(unescape(encodeURIComponent(text)), "Byte"); q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  }
  function create(opts = {}) {
    const o = Object.assign({ beep: true, mount: document.body, space: "paegr", genesis: "PÆGR · GENESIS · HUMAN://ROOT" }, opts);
    const space = String(o.space).toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
    if (!document.getElementById("paegr-css")) { const s = document.createElement("style"); s.id = "paegr-css"; s.textContent = CSS; document.head.appendChild(s); }
    const el = document.createElement("div"); el.className = "paegr"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "assertive");
    el.innerHTML = '<div class="ph"><span class="pf">📟 PÆGR</span><span class="pt"></span></div><div class="pm"></div><div class="pb" hidden><i></i></div>';
    o.mount.appendChild(el);
    const $ = (c) => el.querySelector(c);
    let ac = null, timer = 0, sticky = false, head = null, wc = 0, core = null;
    let chain = sha256(o.genesis).then((h) => { head = h; core = makeCore();
      if (W) try { wc = call("pg_chain_new", o.genesis, space, 1); call("pg_chain_head", wc); if (out() !== h) wc = 0; } catch (_) { wc = 0; } });
    const receipts = [];
    function tone(f, d) { if (!o.beep) return; try { ac = ac || new (root.AudioContext || root.webkitAudioContext)();
      const os = ac.createOscillator(), g = ac.createGain(); os.type = "square"; os.frequency.value = f;
      g.gain.setValueAtTime(0.03, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
      os.connect(g).connect(ac.destination); os.start(); os.stop(ac.currentTime + d); } catch (_) {} }
    const api = {
      /** page({from, msg, tier:'info'|'ae2'|'no', ms, sticky}) */
      page({ from = "PÆGR", msg = "", tier = "info", ms = 2200, sticky: st = false } = {}) {
        clearTimeout(timer); el.className = "paegr on " + (tier === "info" ? "" : tier);
        $(".pf").textContent = "📟 " + from; $(".pm").textContent = msg;
        const d = new Date(); $(".pt").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
        $(".pb").hidden = !st; $(".pb i").style.width = "0%"; sticky = st;
        tone(2093, 0.04); setTimeout(() => tone(tier === "no" ? 880 : 2637, 0.05), 70);
        if (!st) timer = setTimeout(api.clear, ms);
        el.dispatchEvent(new CustomEvent("paegr:page", { detail: { from, msg, tier } }));
        return api;
      },
      /** sign(progress 0..1) fills the hold bar of a sticky æ2 page */
      sign(p) { if (sticky) $(".pb i").style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + "%"; return api; },
      clear() { clearTimeout(timer); sticky = false; el.className = "paegr"; return api; },
      get sticky() { return sticky; },
      /** receipt(payload) → Promise<{n, uri, hash, prev, ...payload}> chained by SHA-256 */
      receipt(payload = {}) {
        return (chain = chain.then(async () => {
          const t = new Date().toISOString();
          const r = Object.assign({ n: receipts.length + 1, tier: "æ1", space, t }, payload);
          let h = null;
          if (wc) try { // Rust builds JSON.stringify(r) itself and hashes prev|json — byte-identical, proven by tests/vectors.json
            if (call("pg_chain_receipt", wc, t, JSON.stringify(Object.assign({}, payload))) === 0) h = out().slice(0, 64);
          } catch (_) {}
          if (!h) wc = 0; // any surprise → this chain continues in JS from the same head
          r.prev = head; r.hash = h || await sha256(head + "|" + JSON.stringify(r)); head = r.hash;
          const nn = String(r.n).padStart(3, "0");
          r.uri = "📟:///receipts/" + nn;                                   // what the human reads
          r.ae = "æ:///" + space + "/receipts/" + nn + "#" + r.hash.slice(0, 12); // protocol address (æ:///)
          receipts.push(r); return r;
        }));
      },
      get receipts() { return receipts.slice(); },
      get head() { return head; },
      /** æ:/// address of the chain head: æ:///<space>/head#<hash12> */
      get ae() { return head ? "æ:///" + space + "/head#" + head.slice(0, 12) : null; },
      space,
      /** æQR: verify link and QR SVG for a receipt */
      link: (r, base) => link(r, base),
      qr: (r, cell) => qr(link(r), cell),
      /** væwport core of this pager: queue (push/next/length) and v| gate (ask/sign/release/refuse) */
      get core() { return core; },
      get engine() { return wc ? "wasm" : core ? "js" : "loading"; },
      el,
      doctrine: "Many agents. One principal.",
    };
    return api;
  }
  root.PAEGR = { create, verify, link, qr, version: "0.4.0", ready, get engine() { return engine; } };
})(typeof window !== "undefined" ? window : globalThis);
