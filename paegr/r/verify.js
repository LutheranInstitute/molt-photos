/* æQR verifier for Pægr TV (GPL-3.0-or-later): PAEGR.verify on this device, plus approval-file checks
 * that mirror scripts/check_osw.py (film, manifest sha256, words, æ2 human hold, receipt hash). */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (id) => document.getElementById(id);
  function rows(ol, obj) {
    ol.textContent = "";
    for (const [k, v] of Object.entries(obj)) {
      const li = document.createElement("li"); const b = document.createElement("b"); b.textContent = k;
      li.append(b, " ", typeof v === "object" ? JSON.stringify(v) : String(v)); ol.append(li);
    }
  }
  function say(el, ok, txt) { el.textContent = txt; el.className = ok ? "ok" : "ok bad"; }
  (async () => {
    await PAEGR.ready;
    if (location.hash.length > 8) {
      try {
        const v = await PAEGR.verify(location.href);
        say($("st"), v.ok, (v.ok ? "✓ íntegro · intact" : "✗ alterado · tampered") + " · " + PAEGR.engine);
        $("ae").textContent = v.ae; rows($("t"), v.receipt);
        window.__verify = { ok: v.ok, engine: PAEGR.engine };
      } catch (_) { say($("st"), false, "✗ recibo ilegible · unreadable"); window.__verify = { ok: false }; }
    }
  })();
  $("file").addEventListener("change", async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const a = JSON.parse(await f.text()), r = a.receipt, probs = [];
      const v = await PAEGR.verify(r);
      if (!v.ok) probs.push("hash");
      if (a.format !== "ae.osw.approval/0.1") probs.push("format");
      if (a.film !== r.film || a.manifest_sha256 !== r.manifest_sha256 || a.words !== r.words || a.t !== r.t) probs.push("campos ≠ recibo");
      if (r.tier !== "æ2" || r.authority !== "principal · human hold") probs.push("no es æ2");
      try {
        const st = await (await fetch("../../proofs/status.json", { cache: "no-cache" })).json();
        const film = st.films.find((x) => x.id === a.film);
        if (!film) probs.push("película desconocida"); else if (film.manifest_sha256 !== a.manifest_sha256) probs.push("el manifiesto cambió");
      } catch (_) { probs.push("sin status.json"); }
      say($("fst"), !probs.length, probs.length ? "✗ " + probs.join(" · ") : `✓ aprobación verifica · ${a.film} · approvals/${a.film}.json`);
      rows($("ft"), { film: a.film, words: a.words, t: a.t, manifest_sha256: a.manifest_sha256, ae: v.ae, engine: PAEGR.engine });
    } catch (_) { say($("fst"), false, "✗ archivo ilegible · unreadable"); }
  });
})();
