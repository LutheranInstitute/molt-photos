/* 🌎 mundo · guía de señales externas (GPL-3.0-or-later). FUERA DE LA SALA.
 * Reglas: la guía sale de channels.json (mismo origen). Ningún pedido a otro origen hasta que el usuario toca un canal
 * y acepta el aviso. Sin autoplay, sin control remoto. HLS nativo donde existe (Safari/iOS); si no, hls.js vendorizado
 * (vendor/hls, Apache-2.0) cargado recién ahí; si tampoco, copiar URL / abrir enlace. */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (id) => document.getElementById(id);
  const CATS = ["news", "education", "kids", "culture", "music", "religious", "documentary"];
  const T = {
    es: { out: "fuera de la sala", out2: "fuera de la sala", kick: ">_ 🌎 mundo · una guía dentro del væwport", h1: "Mundo",
      lede: "Señales públicas en español del mundo: noticias, educación, niñez, cultura, música, fe y documentales. La guía vive acá; las señales no. Cada una sale de un servidor ajeno, recién cuando tocás y aceptás.",
      redline: "● Fuera de la sala: no es una película, no pasa por las pruebas OSW y la sala no tiene derechos ni da garantía sobre ninguna señal.",
      h2: "Guía", search: "Buscar", country: "País", all: "Todos", ph: "canal, país…",
      warn: "Señal externa: abre un servidor ajeno, sin garantía ni derechos de la sala.",
      warn2: "Al aceptar, tu navegador se conecta solo a ese servidor. No hay reproducción automática.",
      accept: "Entiendo · ver señal", cancel: "Volver a la guía", copy: "Copiar URL", open: "Abrir en el reproductor",
      data: "Datos:", legal: "iptv-org reúne enlaces públicos enviados por usuarios y no controla sus destinos. La sala tampoco.",
      cats: { news: "noticias", education: "educación", kids: "niñez", culture: "cultura", music: "música", religious: "fe", documentary: "documental" },
      count: (n, t) => `${n} de ${t} canales`, host: (h) => `servidor: ${h}`, fetched: (d) => `datos del ${d}`,
      loading: "conectando…", playing: "en vivo · podés pausar", err: "Esta señal no responde acá. Probá «Abrir en el reproductor» o copiá la URL.",
      nomse: "Este navegador no reproduce HLS acá. Copiá la URL o abrila en tu reproductor.", copied: "URL copiada.", tapplay: "Tocá ▶ para empezar.",
      labels: { "Geo-blocked": "puede estar bloqueada por región", "Not 24/7": "no transmite 24/7" } },
    en: { out: "outside the sala", out2: "outside the sala", kick: ">_ 🌎 mundo · a guide inside the væwport", h1: "World",
      lede: "Public Spanish-language signals from around the world: news, education, kids, culture, music, faith and documentaries. The guide lives here; the signals don't. Each one comes from someone else's server, only after you tap and accept.",
      redline: "● Outside the sala: not a film, not covered by the OSW checks, and the sala holds no rights and gives no guarantee for any signal.",
      h2: "Guide", search: "Search", country: "Country", all: "All", ph: "channel, country…",
      warn: "External signal: opens someone else's server, with no guarantee or rights from the sala.",
      warn2: "If you accept, your browser connects only to that server. Nothing autoplays.",
      accept: "I understand · watch", cancel: "Back to the guide", copy: "Copy URL", open: "Open in your player",
      data: "Data:", legal: "iptv-org collects public links submitted by users and does not control where they lead. Neither does the sala.",
      cats: { news: "news", education: "education", kids: "kids", culture: "culture", music: "music", religious: "faith", documentary: "documentary" },
      count: (n, t) => `${n} of ${t} channels`, host: (h) => `server: ${h}`, fetched: (d) => `data from ${d}`,
      loading: "connecting…", playing: "live · you can pause", err: "This signal does not play here. Try “Open in your player” or copy the URL.",
      nomse: "This browser can't play HLS here. Copy the URL or open it in your player.", copied: "URL copied.", tapplay: "Tap ▶ to start.",
      labels: { "Geo-blocked": "may be geo-blocked", "Not 24/7": "not 24/7" } },
  };
  let lang = "es", data = null, cat = "", cur = null, hls = null;
  const t = () => T[lang];
  const norm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const initials = (n) => { const w = n.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/); return ((w[0] || "?")[0] + (w[1] ? w[1][0] : (w[0] || "")[1] || "")).toUpperCase(); };
  const host = (u) => { try { return new URL(u).host; } catch (e) { return "?"; } };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  function setLang(l) {
    lang = l; document.documentElement.lang = l;
    document.querySelectorAll("[data-i]").forEach((e) => { const v = t()[e.dataset.i]; if (typeof v === "string") e.textContent = v; });
    $("q").placeholder = t().ph;
    $("lang").textContent = l === "en" ? "ES" : "EN"; $("lang").setAttribute("aria-label", l === "en" ? "Español" : "English");
    if (data) { chips(); render(); $("fetched").textContent = t().fetched(data.fetched.slice(0, 10)); }
  }

  function chips() {
    const box = $("cats"); box.textContent = "";
    [["", t().all]].concat(CATS.map((c) => [c, t().cats[c]])).forEach(([id, label]) => {
      const b = el("button", "chip", label); b.type = "button"; b.setAttribute("aria-pressed", String(cat === id));
      b.addEventListener("click", () => { cat = id; chips(); render(); }); box.appendChild(b);
    });
  }

  function render() {
    const q = norm($("q").value), pais = $("pais").value, list = $("list");
    const all = data.channels;
    const rows = all.filter((c) => (!cat || c.categories.includes(cat)) && (!pais || c.country === pais) &&
      (!q || norm(c.name + " " + (data.countries[c.country] || "") + " " + c.country + " " + c.categories.map((k) => t().cats[k]).join(" ")).includes(q)));
    $("count").textContent = t().count(rows.length, all.length);
    list.textContent = "";
    const frag = document.createDocumentFragment();
    rows.forEach((c) => {
      const li = el("li"), b = el("button", "ch"); b.type = "button";
      b.appendChild(el("span", "ini", initials(c.name)));
      const txt = el("span"); txt.appendChild(el("b", "", c.name));
      txt.appendChild(el("small", "", [data.countries[c.country] || c.country, c.categories.map((k) => t().cats[k]).join(" · "), c.quality].filter(Boolean).join(" · ")));
      b.appendChild(txt); b.addEventListener("click", () => openCh(c)); li.appendChild(b); frag.appendChild(li);
    });
    list.appendChild(frag);
  }

  function stop() {
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
    const v = $("v"); v.pause(); v.removeAttribute("src"); v.load();
  }

  function openCh(c) {
    stop(); cur = c;
    $("pl-name").textContent = c.name;
    $("pl-host").textContent = t().host(host(c.stream)) + (c.labels.length ? " · " + c.labels.map((l) => t().labels[l] || l).join(" · ") : "");
    $("notice").hidden = false; $("stage").hidden = true; $("player").hidden = false; $("accept").focus();
  }

  function closeP() { stop(); cur = null; $("player").hidden = true; }

  function state(s) { $("pl-state").textContent = s; }

  function loadHls() {
    return new Promise((ok, bad) => { if (window.Hls) return ok(window.Hls); const s = document.createElement("script");
      s.src = "vendor/hls/hls.light.min.js"; s.onload = () => (window.Hls ? ok(window.Hls) : bad()); s.onerror = bad; document.head.appendChild(s); });
  }

  async function accept() {
    if (!cur) return; const c = cur, v = $("v");
    $("notice").hidden = true; $("stage").hidden = false; $("open").href = c.stream; state(t().loading);
    v.onerror = () => state(t().err); v.onplaying = () => state(t().playing);
    if (v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = c.stream;
    } else if (window.MediaSource || window.ManagedMediaSource) {
      try {
        const H = await loadHls(); if (cur !== c) return;
        if (!H.isSupported()) return state(t().nomse);
        hls = new H({ enableWorker: false, lowLatencyMode: false, autoStartLoad: true });
        hls.on(H.Events.ERROR, (e, d) => { if (d && d.fatal) { state(t().err); try { hls.destroy(); } catch (x) {} hls = null; } });
        hls.loadSource(c.stream); hls.attachMedia(v);
      } catch (e) { return state(t().nomse); }
    } else return state(t().nomse);
    // The accept tap is the user gesture; this is not autoplay. If the browser still refuses, the ▶ control is there.
    v.play().catch(() => state(t().tapplay));
  }

  async function copy() {
    if (!cur) return;
    try { await navigator.clipboard.writeText(cur.stream); state(t().copied); }
    catch (e) { window.prompt(t().copy, cur.stream); }
  }

  $("lang").addEventListener("click", () => setLang(lang === "es" ? "en" : "es"));
  $("q").addEventListener("input", () => render());
  $("pais").addEventListener("change", () => render());
  $("accept").addEventListener("click", accept);
  $("cancel").addEventListener("click", closeP);
  $("close").addEventListener("click", closeP);
  $("copy").addEventListener("click", copy);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("player").hidden) closeP(); });

  fetch("channels.json").then((r) => r.json()).then((d) => {
    data = d;
    const sel = $("pais");
    Object.entries(d.countries).sort((a, b) => a[1].localeCompare(b[1])).forEach(([k, n]) => { const o = el("option", "", n); o.value = k; sel.appendChild(o); });
    setLang(lang);
  }).catch(() => { $("count").textContent = "channels.json ✗"; });
  window.MUNDO = { get data() { return data; }, get playing() { return cur && cur.stream; } };
})();
