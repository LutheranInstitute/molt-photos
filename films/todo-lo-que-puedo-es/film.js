// Todo lo que yo puedo, tú puedes · OSW para empezar — live HTML film · æ://motion_pictures/todo-lo-que-puedo-es · Español (EN subtitles with the button)
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + two self-hosted audio files aligned to t = 0:
// assets/voz.m4a (wætz + Asimov) and assets/score.m4a (Yæl Méndez's «Tristán · Orbit», cut to picture).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// For people who have barely used a computer: OSW (opensourceware) = open-source work, code = the computer's recipe,
// use · read · copy · change · share, your files are yours (open formats), agents help but the person decides,
// one small step today. Built on Yael's line «Todo lo que yo puedo hacer, quiero que tú puedas.» Sources: manifest.json receipt.sources.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), es-419; synthetic, CPU, no cloning.
'use strict';
(function () {
  var T = 61.0;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#F3EEE3', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'todo-lo-que-puedo-es', PRIMARY = 'es', ALTL = 'en';
  var HTMLLANG = {"en": "en", "es": "es-419"};
  // the voice track: [start, duration] of each spoken line (s), measured from assets/voz.m4a
  var VO = [[0.45, 3.927], [4.619, 5.698], [10.559, 5.405], [16.206, 4.073], [20.52, 4.247], [25.009, 5.873], [31.124, 5.182], [36.548, 4.26], [41.05, 4.014], [45.306, 4.836], [50.783, 3.567]];
  // when key words are spoken (s): faster-whisper word timestamps on the same voice track; the pictures follow the words
  var KEY = {"open": 5.92, "obra": 6.96, "receta": 9.16, "usar": 12.66, "leer": 13.46, "copiar": 14.02, "cambiar": 14.7, "compartir": 15.4, "40": 19.54, "tuyo": 21.3, "archivos": 22.08, "carta": 22.82, "foto": 23.6, "clase": 24.36, "formatos": 25.38, "computadora": 29.04, "internet": 30.44, "voz": 32.46, "buscan": 34.58, "explican": 35.08, "proponen": 35.8, "tuya": 37.68, "evidencia": 38.62, "persona": 40.02, "abre": 43.1, "prueba": 43.58, "guarda": 44.04, "comparte": 44.52, "copia": 47.86, "atrás": 49.62, "dice": 51.16, "todo": 52.14, "quiero": 53.46, "puedas": 53.9};
  var UIS = {"es": {"play": "reproducir", "pause": "pausa", "son": "♪ sonido: sí", "soff": "♪ sonido: no", "norec": "Este navegador no puede grabar. Descarga el MP4.", "dlrec": "⬇ descarga tu grabación (.", "rec": "● grabar", "stop": "■ detener", "srcfail": "Abre los archivos directamente: index.html · film.js · film.css (enlaces abajo)."}, "en": {"play": "play", "pause": "pause", "son": "♪ sound: on", "soff": "♪ sound: off", "norec": "This browser cannot record. Download the MP4 instead.", "dlrec": "⬇ download your recording (.", "rec": "● record", "stop": "■ stop", "srcfail": "Open the files directly: index.html · film.js · film.css (links below)."}};
  function U(k) { return (UIS[lang] || UIS[PRIMARY])[k]; }
  // ---- seeded PRNG (mulberry32): the only randomness in the film ----
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }


  // ---- easing / timing helpers ----
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
  function fade(t, a, b) { return Math.min(ss(a, a + 0.5, t), 1 - ss(b - 0.5, b, t)); }   // 0.5 s fades
  var RM = false;                    // prefers-reduced-motion: lines appear whole, nothing flickers
  function draw(p) { return RM ? (p > 0 ? 1 : 0) : clamp(p, 0, 1); }

  // ---- one continuous line: Catmull-Rom through control points, drawn up to progress p ----
  function spline(pts, n) {
    var out = [], i, k, s;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (k = 0; k < n; k++) {
        s = k / n;
        var s2 = s * s, s3 = s2 * s;
        out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * s + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * s2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * s3),
                  0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * s + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3)]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function withLen(poly) { var L = [0], i; for (i = 1; i < poly.length; i++) L.push(L[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); poly.L = L; return poly; }
  function stroke(c, poly, p, color, w, alpha) {
    p = draw(p); if (p <= 0) return null;
    var L = poly.L, tot = L[L.length - 1] * p, i;
    c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(poly[0][0], poly[0][1]);
    var tip = poly[0];
    for (i = 1; i < poly.length; i++) {
      if (L[i] <= tot) { c.lineTo(poly[i][0], poly[i][1]); tip = poly[i]; }
      else { var f = (tot - L[i - 1]) / (L[i] - L[i - 1]); tip = [poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * f, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * f]; c.lineTo(tip[0], tip[1]); break; }
    }
    c.stroke(); c.restore();
    return p < 1 ? tip : null;
  }
  function pen(c, tip) { if (!tip || RM) return; c.save(); c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = 18; c.beginPath(); c.arc(tip[0], tip[1], 6, 0, 7); c.fill(); c.restore(); }
  function place(pts, x, y, w, h, flip) { return pts.map(function (q) { return [x + (flip ? 1 - q[0] : q[0]) * w, y + q[1] * h]; }); }

  // ---- canvas text: the cue html subset (<br>, <i>, <b> = gold) wrapped to a width ----
  function runs(html) {
    var out = [], re = /(<br>|<\/?i>|<\/?b>)/g, parts = html.split(re), it = false, bo = false, i;
    for (i = 0; i < parts.length; i++) {
      var s = parts[i];
      if (s === '<br>') out.push({ br: 1 }); else if (s === '<i>') it = true; else if (s === '</i>') it = false;
      else if (s === '<b>') bo = true; else if (s === '</b>') bo = false; else if (s) out.push({ s: s, it: it, bo: bo });
    }
    return out;
  }
  function font(size, it, mono) { return (it ? 'italic ' : '') + size + 'px ' + (mono ? MONO : SERIF); }
  function textBlock(c, html, cx, y, maxW, size, color, align, mono) {
    var rs = runs(html), lines = [[]], words = [], i;
    rs.forEach(function (r) { if (r.br) words.push({ br: 1 }); else r.s.split(/( )/).forEach(function (w) { if (w) words.push({ s: w, it: r.it, bo: r.bo }); }); });
    var lw = 0;
    for (i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.br) { lines.push([]); lw = 0; continue; }
      c.font = font(size, w.it, mono); var ww = c.measureText(w.s).width;
      if (w.s !== ' ' && lw + ww > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; }
      if (w.s === ' ' && lw === 0) continue;
      w.w = ww; lines[lines.length - 1].push(w); lw += ww;
    }
    var lh = size * 1.22;
    lines.forEach(function (ln, k) {
      while (ln.length && ln[ln.length - 1].s === ' ') ln.pop();
      var tw = ln.reduce(function (a, w) { return a + w.w; }, 0), x = align === 'left' ? cx : cx - tw / 2;
      ln.forEach(function (w) { c.font = font(size, w.it, mono); c.fillStyle = w.bo ? GOLD : color; c.fillText(w.s, x, y + k * lh); x += w.w; });
    });
    return lines.length * lh;
  }

  // ---- the frame ----
  var cv, c, scale = 1, imgs = {};
  function bg(t) {
    c.fillStyle = INK; c.fillRect(0, 0, W, H);
    c.fillStyle = CREAM; G.grain.forEach(function (g) { c.globalAlpha = g[2]; c.fillRect(g[0], g[1], 2, 2); }); c.globalAlpha = 1;
    // blueprint geometry: big circle, golden rectangle + spiral, construction lines
    var rot = RM ? 0 : t * 0.01;
    c.save(); c.strokeStyle = CREAM; c.lineWidth = 1.2; c.globalAlpha = 0.11;
    c.beginPath(); c.arc(540, 1060, 430, 0, 7); c.stroke();
    c.beginPath(); c.arc(540, 1060, 300, rot, rot + Math.PI * 1.7); c.stroke();
    c.beginPath(); c.moveTo(40, 1060); c.lineTo(1040, 1060); c.moveTo(540, 560); c.lineTo(540, 1560); c.stroke();
    var gx = 206, gy = 854, gw = 668, gh = 413; c.strokeRect(gx, gy, gw, gh);
    c.beginPath(); var s = gh, x = gx + gw - s, y = gy;            // golden spiral as quarter arcs
    c.arc(x, y + s, s, -Math.PI / 2, 0); c.stroke();
    c.beginPath(); c.arc(x, y + s, s - 0.382 * s * 0, Math.PI, Math.PI * 1.5); c.globalAlpha = 0.06; c.stroke();
    c.restore();
    // hairline frame + corner crosshair circles
    c.save(); c.strokeStyle = CREAM; c.globalAlpha = 0.5; c.lineWidth = 1.5; c.strokeRect(24, 24, W - 48, H - 48);
    [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 11, 0, 7); c.moveTo(p[0] - 18, p[1]); c.lineTo(p[0] + 18, p[1]); c.moveTo(p[0], p[1] - 18); c.lineTo(p[0], p[1] + 18); c.stroke(); });
    c.restore();
  }
  function chapter(label, a) { if (!label) return; c.save(); c.globalAlpha = a; c.font = '500 34px ' + MONO; c.fillStyle = GOLD; c.textAlign = 'left'; c.fillText(label, 84, 150); c.globalAlpha = a * 0.6; c.fillRect(84, 172, 120, 2); c.restore(); }
  function codeLine(s, x, y, color) { // one glyph at a time, so no font ligature turns === into ≡
    c.save(); c.globalAlpha *= 0.85; c.font = '25px ' + MONO; c.fillStyle = color; var adv = c.measureText('M').width;
    for (var i = 0; i < s.length; i++) if (s[i] !== ' ') c.fillText(s[i], x + i * adv, y);
    c.restore();
  }
  function mono(s, x, y, size, color, a, align) { c.save(); c.globalAlpha *= a; c.font = size + 'px ' + MONO; c.fillStyle = color; c.textAlign = align || 'left'; c.fillText(s, x, y); c.restore(); }
  function rrect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function node(x, y, r, color, a) { c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); }


  // ---- line-drawn UI pieces (drawn by hand; not screenshots) ----
  function L(en, es) { return lang === 'en' ? en : es; }
  function box(x, y, w, h, r, color, a, lw) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = lw || 3; rrect(x, y, w, h, r); c.stroke(); c.restore(); }
  function win(x, y, w, h, url, a, gold) {   // a browser window in line: three dots, address bar
    if (a <= 0) return;
    box(x, y, w, h, 22, CREAM, a, 3);
    c.save(); c.globalAlpha *= a; c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 74); c.lineTo(x + w, y + 74); c.stroke();
    [0, 1, 2].forEach(function (i) { c.beginPath(); c.arc(x + 34 + i * 26, y + 37, 7, 0, 7); c.stroke(); });
    c.restore();
    box(x + 118, y + 16, w - 140, 42, 21, CREAM, a * 0.6, 2);
    var pre = url[0], hi = url[1] || '', post = url[2] || '';
    c.save(); c.font = '22px ' + MONO; var w0 = c.measureText(pre).width, w1 = c.measureText(hi).width; c.restore();
    mono(pre, x + 138, y + 45, 22, CREAM, a * 0.8); mono(hi, x + 138 + w0, y + 45, 22, GOLD, a * (gold == null ? 1 : gold)); mono(post, x + 138 + w0 + w1, y + 45, 22, CREAM, a * 0.8);
  }
  function check(x, y, s, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.38, y + s * 0.36); c.lineTo(x + s, y - s * 0.5); c.stroke(); c.restore(); }
  function dots3(x, y, color, a) { c.save(); c.globalAlpha *= a; c.fillStyle = color; [0, 1, 2].forEach(function (i) { c.beginPath(); c.arc(x, y - 16 + i * 16, 5, 0, 7); c.fill(); }); c.restore(); }
  function serif(s, x, y, size, color, a, it, align) { c.save(); c.globalAlpha *= a; c.font = (it ? 'italic ' : '') + size + 'px ' + SERIF; c.fillStyle = color; c.textAlign = align || 'left'; c.fillText(s, x, y); c.restore(); }

  // ---- cue table [start, end, position, html] (Español): the spoken lines, burned in as subtitles ----
  var CUES = [
    [0.3, 4.54, "sub", "<b>No necesitas saberlo todo</b> para empezar. Nadie nace sabiendo usar una computadora."],
    [4.52, 10.48, "sub", "OSW es opensourceware: <b>obra de código abierto.</b> El código es la receta de la computadora."],
    [10.46, 16.13, "sub", "Como una receta a la vista: la puedes <b>usar, leer, copiar, cambiar y compartir.</b>"],
    [16.11, 20.44, "sub", "No lo inventamos nosotros: mucha gente comparte así desde hace <b>más de cuarenta años.</b>"],
    [20.42, 24.93, "sub", "<b>Lo que guardas es tuyo:</b> tus archivos, una carta, una foto, una clase."],
    [24.91, 31.04, "sub", "Usamos formatos abiertos, de reglas públicas: tu trabajo se abre en casi cualquier computadora, <b>incluso sin internet.</b>"],
    [31.02, 36.47, "sub", "Los agentes, como esta voz, son programas que <b>te ayudan:</b> buscan, explican y proponen."],
    [36.45, 40.97, "sub", "Pero la última palabra es tuya. La evidencia informa; <b>la persona decide.</b>"],
    [40.95, 45.23, "sub", "Tu primer paso puede ser pequeño: <b>abre, prueba, guarda y comparte.</b>"],
    [45.21, 50.7, "sub", "Si algo sale mal, no pasa nada: con una copia guardada, <b>siempre puedes volver atrás.</b>"],
    [50.68, 54.6, "big", "Como dice Yael: <b>«Todo lo que yo puedo hacer, quiero que tú puedas.»</b>"],
    [54.5, 58.75, "vtt", "æ dude · Yæl Méndez · música: Wagner, Tristan und Isolde (Preludio), arr. Yæl Méndez · #opensourceware"],
    [58.75, 60.9, "vtt", "#opensourceware · Lutheran Institute · æ://motion_pictures"]
  ];
  // ---- EN dictionary over the ES cues (no second file). ----
  var ALT = {
    "<b>No necesitas saberlo todo</b> para empezar. Nadie nace sabiendo usar una computadora.": "<b>You don't need to know everything</b> to start. Nobody is born knowing how to use a computer.",
    "OSW es opensourceware: <b>obra de código abierto.</b> El código es la receta de la computadora.": "OSW is opensourceware: <b>open-source work.</b> Code is the computer's recipe.",
    "Como una receta a la vista: la puedes <b>usar, leer, copiar, cambiar y compartir.</b>": "Like a recipe in plain sight: you can <b>use it, read it, copy it, change it and share it.</b>",
    "No lo inventamos nosotros: mucha gente comparte así desde hace <b>más de cuarenta años.</b>": "We didn't invent it: many people have shared this way for <b>more than forty years.</b>",
    "<b>Lo que guardas es tuyo:</b> tus archivos, una carta, una foto, una clase.": "<b>What you save is yours:</b> your files, a letter, a photo, a lesson.",
    "Usamos formatos abiertos, de reglas públicas: tu trabajo se abre en casi cualquier computadora, <b>incluso sin internet.</b>": "We use open formats, with public rules: your work opens on almost any computer, <b>even without the internet.</b>",
    "Los agentes, como esta voz, son programas que <b>te ayudan:</b> buscan, explican y proponen.": "Agents, like this voice, are programs that <b>help you:</b> they search, explain and suggest.",
    "Pero la última palabra es tuya. La evidencia informa; <b>la persona decide.</b>": "But the last word is yours. Evidence informs; <b>the person decides.</b>",
    "Tu primer paso puede ser pequeño: <b>abre, prueba, guarda y comparte.</b>": "Your first step can be small: <b>open, try, save and share.</b>",
    "Si algo sale mal, no pasa nada: con una copia guardada, <b>siempre puedes volver atrás.</b>": "If something goes wrong, that's okay: with a saved copy, <b>you can always go back.</b>",
    "Como dice Yael: <b>«Todo lo que yo puedo hacer, quiero que tú puedas.»</b>": "As Yael says: <b>«Everything I can do, I want you to be able to do.»</b>"
  };
  var lang = PRIMARY;
  function tr(h) { return lang !== PRIMARY && Object.prototype.hasOwnProperty.call(ALT, h) ? ALT[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }
  // ---- the one place that knows when: scene table [start, end, id, chapter ES, chapter EN] ----
  // Built from the voice track (VO[i] = [start, dur] of spoken line i+1) and the word times in KEY (faster-whisper on assets/voz.m4a).
  var PAPER = '#F2EDE1', BLUE = '#9FC0FF';
  var IDS = ['start', 'osw', 'recipe', 'history', 'files', 'anywhere', 'agents', 'decide', 'steps', 'undo', 'close'];
  var CH = {
    start: ['01 / PARA EMPEZAR', '01 / TO BEGIN'],
    osw: ['02 / ¿QUÉ ES OSW?', '02 / WHAT IS OSW?'],
    recipe: ['03 / UNA RECETA A LA VISTA', '03 / A RECIPE IN PLAIN SIGHT'],
    history: ['04 / NO ES NUEVO', '04 / NOT NEW'],
    files: ['05 / LO TUYO ES TUYO', '05 / YOURS IS YOURS'],
    anywhere: ['06 / EN CASI CUALQUIER COMPUTADORA', '06 / ON ALMOST ANY COMPUTER'],
    agents: ['07 / LOS AGENTES AYUDAN', '07 / AGENTS HELP'],
    decide: ['08 / TÚ DECIDES', '08 / YOU DECIDE'],
    steps: ['09 / UN PASO HOY', '09 / ONE STEP TODAY'],
    undo: ['10 / SIN MIEDO', '10 / NO FEAR'],
    close: ['11 / LA FRASE DE YÆL', '11 / YÆL’S LINE']
  };
  var END_V = VO[VO.length - 1][0] + VO[VO.length - 1][1];         // last spoken word (54.35 s)
  var F0 = END_V + 0.15, F1 = F0 + 2.25, F2 = F1 + 2.0;             // finale: æ dude line draw → neon (with hum) → L:// card
  var SCENES = IDS.map(function (id, i) { var ch = CH[id] || ['', '']; return [i ? VO[i][0] - 0.15 : 0, i + 1 < VO.length ? VO[i + 1][0] + 0.1 : F0 + 0.3, id, ch[0], ch[1]]; });
  SCENES.push([F0, F2 + 0.3, 'aedude', '', ''], [F2, T, 'card', '', '']);
  var S0 = 0, T_now = 0, SI = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }     // ss() relative to the start of the scene being drawn
  function kw(name, d, off) { var x = KEY[name]; if (x == null) return 0; x += off || 0; return ss(x - 0.08, x - 0.08 + (d || 0.35), T_now); }   // eased 0→1 from a spoken word
  function X(es, en) { return lang === 'en' ? en : es; }     // on-screen labels in the language on screen
  function lerp(a, b, u) { return a + (b - a) * u; }

  // ---- shapes for the one object that travels through the film: card → folder → laptop → arrow (closed outlines, resampled so they morph) ----
  var NPT = 180;
  function rr(w, h, r) {            // rounded rectangle outline, clockwise from the top-left corner
    var p = [], s, q = 6;
    function arc(cx, cy, a0) { for (s = 0; s <= q; s++) { var an = a0 + s / q * Math.PI / 2; p.push([cx + r * Math.cos(an), cy + r * Math.sin(an)]); } }
    arc(-w / 2 + r, -h / 2 + r, Math.PI); arc(w / 2 - r, -h / 2 + r, -Math.PI / 2); arc(w / 2 - r, h / 2 - r, 0); arc(-w / 2 + r, h / 2 - r, Math.PI / 2);
    return p;
  }
  function resample(p, n) {          // closed polyline → n points evenly spaced by length
    var pts = p.concat([p[0]]), L = [0], i; for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var tot = L[L.length - 1], out = [], j = 1;
    for (i = 0; i < n; i++) { var d = tot * i / n; while (L[j] < d) j++; var f = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push([lerp(pts[j - 1][0], pts[j][0], f), lerp(pts[j - 1][1], pts[j][1], f)]); }
    return out;
  }
  var SHAPE = {
    card: resample(rr(200, 136, 16), NPT),
    folder: resample([[-170, -118], [-74, -118], [-50, -94], [170, -94], [170, 112], [-170, 112]], NPT),
    laptop: resample([[-160, -118], [160, -118], [160, 78], [204, 118], [-204, 118], [-160, 78]], NPT),
    arrow: resample([[-150, 40], [-150, -20], [20, -20], [20, -92], [170, 10], [20, 112], [20, 40]], NPT)
  };
  // keyframes of the object: [t, shape, cx, cy, scale, alpha, arc height on the way IN to this key]
  var OBJ = [];
  function hands0(t) { return { gx: 150, gy: 1215, rx: 930, ry: 1262 }; }
  function buildObj() {
    var g = hands0(0), pg = [g.gx + 300 * 0.92, g.gy - 40 * 0.92 - 64], pr = [g.rx - 300 * 0.92, g.ry - 40 * 0.92 - 64];   // the card rests on the palm
    var kR = KEY.receta || VO[1][0] + 4.0, kC = KEY.compartir || VO[2][0] + 4.6, kT = KEY.tuyo || VO[4][0] + 1.0;
    OBJ = [
      [kR - 0.2, 'card', pg[0], pg[1], 0.9, 0, 0],
      [kR + 0.5, 'card', pg[0], pg[1], 0.9, 1, 0],
      [kC - 0.55, 'card', pg[0], pg[1], 0.9, 1, 0],
      [kC + 0.75, 'card', pr[0], pr[1], 0.9, 1, 230],      // the card is handed over on «compartir»
      [VO[4][0] + 0.05, 'card', pr[0], pr[1], 0.9, 1, 0],
      [kT + 0.35, 'folder', 540, 760, 1.45, 1, 120],        // … and becomes «tus archivos»
      [VO[5][0] + 0.2, 'folder', 540, 760, 1.45, 1, 0],
      [VO[5][0] + 1.1, 'laptop', 540, 640, 1.25, 1, 0],     // … a computer that opens it
      [VO[6][0] - 0.05, 'laptop', 540, 640, 1.25, 1, 0],
      [VO[6][0] + 0.6, 'laptop', 540, 640, 0.6, 0, 0],
      [(KEY.abre || VO[8][0] + 2.0) - 0.4, 'folder', 300, 520, 0.55, 0, 0],
      [(KEY.abre || VO[8][0] + 2.0), 'folder', 300, 520, 0.55, 1, 0],
      [(KEY.prueba || VO[8][0] + 2.5), 'card', 780, 700, 0.75, 1, 80],
      [(KEY.guarda || VO[8][0] + 3.0), 'folder', 300, 880, 0.55, 1, 80],
      [(KEY.comparte || VO[8][0] + 3.5), 'arrow', 780, 1060, 0.6, 1, 80],
      [VO[9][0] + 0.2, 'arrow', 780, 1060, 0.6, 0, 0],
      [VO[10][0] + 0.3, 'card', 466, 1149, 0.9, 0, 0],
      [VO[10][0] + 1.0, 'card', 466, 1149, 0.9, 1, 0],
      [(KEY.todo || VO[10][0] + 1.4) + 0.3, 'card', 466, 1149, 0.9, 1, 0],
      [(KEY.quiero || VO[10][0] + 2.7) + 0.35, 'card', 614, 1189, 0.9, 1, 170],   // the card passes again, hand to hand, on «quiero que tú puedas»
      [END_V + 0.1, 'card', 614, 1189, 0.9, 1, 0],
      [END_V + 0.35, 'card', 614, 1189, 0.9, 0, 0]
    ];
  }
  function objAt(t) {
    if (t <= OBJ[0][0] || t >= OBJ[OBJ.length - 1][0]) return null;
    var i = 0; while (i < OBJ.length - 2 && t >= OBJ[i + 1][0]) i++;
    var A = OBJ[i], B = OBJ[i + 1], u = RM ? (t >= B[0] - 0.01 ? 1 : 0) : ss(A[0], B[0], t);
    var arc = B[6] * Math.sin(Math.PI * u), sa = SHAPE[A[1]], sb = SHAPE[B[1]];
    var sc = lerp(A[4], B[4], u), cx = lerp(A[2], B[2], u), cy = lerp(A[3], B[3], u) - arc;
    var pts = sa.map(function (p, j) { return [cx + lerp(p[0], sb[j][0], u) * sc, cy + lerp(p[1], sb[j][1], u) * sc]; });
    return { pts: pts, a: lerp(A[5], B[5], u), shape: u < 0.5 ? A[1] : B[1], u: u, cx: cx, cy: cy, sc: sc, pure: u <= 0.001 || u >= 0.999 };
  }
  function drawObj(t) {
    var o = objAt(t); if (!o || o.a <= 0.01) return;
    c.save(); c.globalAlpha *= o.a; c.strokeStyle = CREAM; c.lineWidth = 6; c.lineJoin = 'round'; c.lineCap = 'round';
    var p = draw(ss(OBJ[0][0], OBJ[1][0], t));            // first appearance: the outline is drawn, one line
    c.beginPath(); var n = Math.max(2, Math.floor(o.pts.length * p)); c.moveTo(o.pts[0][0], o.pts[0][1]);
    for (var j = 1; j < n; j++) c.lineTo(o.pts[j][0], o.pts[j][1]); if (p >= 1) c.closePath(); c.stroke();
    // details that belong to the pure shapes
    var d = o.pure ? 1 : Math.abs(o.u - 0.5) * 2, x = o.cx, y = o.cy, s = o.sc;
    if (o.shape === 'card' && p >= 1) {                    // recipe card: a title rule and three lines of «steps»
      c.globalAlpha *= d; c.lineWidth = 4; c.strokeStyle = GOLD;
      c.beginPath(); c.moveTo(x - 70 * s, y - 34 * s); c.lineTo(x + 20 * s, y - 34 * s); c.stroke();
      c.strokeStyle = CREAM; c.lineWidth = 3;
      [[-4, 60], [22, 46], [48, 56]].forEach(function (r) { c.beginPath(); c.arc(x - 72 * s, y + r[0] * s, 4 * s, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - 56 * s, y + r[0] * s); c.lineTo(x + (r[1] - 0) * s, y + r[0] * s); c.stroke(); });
    }
    if (o.shape === 'laptop') {                            // a document open on the screen
      c.globalAlpha *= d; c.lineWidth = 3;
      box(x - 52 * s, y - 88 * s, 104 * s, 140 * s, 8, CREAM, 1, 3);
      for (var r = 0; r < 4; r++) { c.beginPath(); c.moveTo(x - 34 * s, y + (-58 + r * 26) * s); c.lineTo(x + (r === 3 ? 6 : 34) * s, y + (-58 + r * 26) * s); c.stroke(); }
    }
    c.restore();
  }

  // ---- the hands: each ONE continuous line in from the edge of the frame (Picasso); the giver from the left, the receiver from the right ----
  var HAND = [[-300, 104], [-150, 101], [-40, 100], [60, 98], [120, 96], [170, 88], [200, 60], [228, 36], [250, 22], [264, 26], [266, 40], [246, 58], [232, 80],
              [262, 92], [330, 92], [388, 88], [404, 94], [398, 105], [352, 108], [404, 106], [418, 113], [408, 122], [350, 123], [396, 124], [406, 131], [396, 138],
              [340, 139], [376, 142], [384, 148], [372, 154], [300, 157], [200, 161], [100, 159], [0, 155], [-150, 160], [-300, 164]];
  var HANDP = withLen(spline(HAND, 6));
  function handPts(x0, y0, sc, flip) { var p = HANDP.map(function (q) { return [x0 + (flip ? -q[0] : q[0]) * sc, y0 + (q[1] - 110) * sc]; }); return withLen(p); }
  function handsState(t) {
    var e = ss(VO[10][0] - 0.3, VO[10][0] + 1.2, t);          // the two hands come closer for the last line
    return { gx: lerp(150, 190, e), gy: lerp(1215, 1250, e), rx: lerp(930, 890, e), ry: lerp(1262, 1290, e),
             ga: Math.max(1 - ss(VO[4][0] + 0.2, VO[4][0] + 1.0, t), ss(VO[10][0] - 0.3, VO[10][0] + 0.3, t)) * (1 - ss(END_V, END_V + 0.3, t)),
             gp: Math.max(ss(0.5, 2.7, t) * (t < VO[4][0] + 1.2 ? 1 : 0), t > VO[10][0] - 0.4 ? ss(VO[10][0] - 0.4, VO[10][0] + 0.9, t) : 0),
             rp: Math.max(ss(VO[2][0] + 0.1, VO[2][0] + 1.5, t) * (t < VO[4][0] + 1.2 ? 1 : 0), t > VO[10][0] - 0.4 ? ss(VO[10][0] - 0.2, VO[10][0] + 1.1, t) : 0),
             dim: 1 - 0.55 * Math.min(ss(VO[3][0] - 0.2, VO[3][0] + 0.4, t), 1 - ss(VO[4][0] - 0.3, VO[4][0] + 0.2, t)) };
  }
  function drawHands(t) {
    var h = handsState(t); if (h.ga <= 0.01) return;
    c.save(); c.globalAlpha = h.ga * h.dim;
    var tip = stroke(c, handPts(h.gx, h.gy, 0.92, false), h.gp, CREAM, 6); pen(c, tip);
    tip = stroke(c, handPts(h.rx, h.ry, 0.92, true), h.rp, CREAM, 6); pen(c, tip);
    c.restore();
  }

  // ---- small line icons ----
  function lw(w) { c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; }
  function icon(kind, x, y, s, color, a) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.fillStyle = color; lw(4); c.beginPath();
    if (kind === 'play') { c.moveTo(x - s * 0.35, y - s * 0.45); c.lineTo(x + s * 0.45, y); c.lineTo(x - s * 0.35, y + s * 0.45); c.closePath(); }
    else if (kind === 'eye') { c.moveTo(x - s * 0.6, y); c.quadraticCurveTo(x, y - s * 0.6, x + s * 0.6, y); c.quadraticCurveTo(x, y + s * 0.6, x - s * 0.6, y); c.moveTo(x + s * 0.18, y); c.arc(x, y, s * 0.18, 0, 7); }
    else if (kind === 'copy') { rrect(x - s * 0.5, y - s * 0.5, s * 0.62, s * 0.62, 6); c.stroke(); c.beginPath(); rrect(x - s * 0.12, y - s * 0.12, s * 0.62, s * 0.62, 6); }
    else if (kind === 'pencil') { c.moveTo(x - s * 0.45, y + s * 0.45); c.lineTo(x - s * 0.3, y + s * 0.08); c.lineTo(x + s * 0.3, y - s * 0.52); c.lineTo(x + s * 0.52, y - s * 0.3); c.lineTo(x - s * 0.08, y + s * 0.3); c.closePath(); }
    else if (kind === 'share') { c.moveTo(x - s * 0.5, y + s * 0.4); c.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x + s * 0.3, y - s * 0.2); c.moveTo(x + s * 0.1, y - s * 0.45); c.lineTo(x + s * 0.5, y - s * 0.2); c.lineTo(x + s * 0.1, y + s * 0.05); }
    else if (kind === 'letter') { c.rect(x - s * 0.6, y - s * 0.4, s * 1.2, s * 0.8); c.moveTo(x - s * 0.6, y - s * 0.4); c.lineTo(x, y + s * 0.08); c.lineTo(x + s * 0.6, y - s * 0.4); }
    else if (kind === 'photo') { c.rect(x - s * 0.6, y - s * 0.45, s * 1.2, s * 0.9); c.moveTo(x - s * 0.6, y + s * 0.35); c.lineTo(x - s * 0.15, y - s * 0.1); c.lineTo(x + s * 0.15, y + s * 0.15); c.lineTo(x + s * 0.32, y); c.lineTo(x + s * 0.6, y + s * 0.3); c.moveTo(x + s * 0.38, y - s * 0.22); c.arc(x + s * 0.28, y - s * 0.22, s * 0.1, 0, 7); }
    else if (kind === 'book') { c.moveTo(x, y - s * 0.3); c.quadraticCurveTo(x - s * 0.3, y - s * 0.5, x - s * 0.62, y - s * 0.38); c.lineTo(x - s * 0.62, y + s * 0.42); c.quadraticCurveTo(x - s * 0.3, y + s * 0.3, x, y + s * 0.5); c.quadraticCurveTo(x + s * 0.3, y + s * 0.3, x + s * 0.62, y + s * 0.42); c.lineTo(x + s * 0.62, y - s * 0.38); c.quadraticCurveTo(x + s * 0.3, y - s * 0.5, x, y - s * 0.3); c.lineTo(x, y + s * 0.5); }
    else if (kind === 'phone') { rrect(x - s * 0.32, y - s * 0.6, s * 0.64, s * 1.2, 12); c.moveTo(x - s * 0.08, y + s * 0.48); c.lineTo(x + s * 0.08, y + s * 0.48); }
    else if (kind === 'monitor') { c.rect(x - s * 0.62, y - s * 0.5, s * 1.24, s * 0.82); c.moveTo(x, y + s * 0.32); c.lineTo(x, y + s * 0.52); c.moveTo(x - s * 0.3, y + s * 0.56); c.lineTo(x + s * 0.3, y + s * 0.56); }
    else if (kind === 'wifi') { [0.62, 0.42, 0.22].forEach(function (r) { c.moveTo(x + s * r * Math.cos(-Math.PI * 0.78), y + s * 0.3 + s * r * Math.sin(-Math.PI * 0.78)); c.arc(x, y + s * 0.3, s * r, -Math.PI * 0.78, -Math.PI * 0.22); }); c.moveTo(x + s * 0.05, y + s * 0.3); c.arc(x, y + s * 0.3, s * 0.05, 0, 7); }
    else if (kind === 'person') { c.arc(x, y - s * 0.35, s * 0.24, 0, 7); c.moveTo(x - s * 0.5, y + s * 0.55); c.quadraticCurveTo(x - s * 0.5, y, x, y); c.quadraticCurveTo(x + s * 0.5, y, x + s * 0.5, y + s * 0.55); }
    else if (kind === 'spark') { for (var i = 0; i < 4; i++) { var an = i * Math.PI / 4; c.moveTo(x + Math.cos(an) * s * 0.5, y + Math.sin(an) * s * 0.5); c.lineTo(x - Math.cos(an) * s * 0.5, y - Math.sin(an) * s * 0.5); } }
    c.stroke(); c.restore();
  }
  function undoArrow(cx, cy, r, p, color, a, w) {   // ↺ drawn as a path (not in the bundled fonts)
    p = draw(p); if (p <= 0 || a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; lw(w || 8);
    var a0 = -Math.PI * 0.35, a1 = a0 - Math.PI * 1.6 * p; c.beginPath(); c.arc(cx, cy, r, a0, a1, true); c.stroke();
    if (p >= 0.98) { var hx = cx + r * Math.cos(a1), hy = cy + r * Math.sin(a1), dx = Math.sin(a1), dy = -Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);   // head along the direction of travel
      c.beginPath(); c.moveTo(hx - dx * 44 + nx * 30, hy - dy * 44 + ny * 30); c.lineTo(hx, hy); c.lineTo(hx - dx * 44 - nx * 30, hy - dy * 44 - ny * 30); c.stroke(); }
    c.restore();
  }
  function tick2(x, y, s, color, a) { check(x, y, s, color, a); }       // ✓ drawn as a path
  function stamp(cx, y, s, color, a, size) { if (a <= 0) return; size = size || 34; c.save(); c.font = '600 ' + size + 'px ' + MONO; var w = c.measureText(s).width + 44; c.restore();
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.strokeRect(cx - w / 2, y - size - 12, w, size + 30); c.restore(); mono(s, cx, y + 2, size, color, a, 'center'); }
  function chipC(cx, y, s, color, a, size) { if (a <= 0) return; size = size || 34; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 40; c.restore(); box(cx - w / 2, y - size - 8, w, size + 24, (size + 24) / 2, color, a, 3); mono(s, cx, y + 2, size, color, a, 'center'); }
  function traceText(s, x, y, size, color, p, fam) {   // text traced as one outline, then filled
    p = draw(p); if (p <= 0) return; c.save(); c.font = size + 'px ' + (fam || SERIF); c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = color;
    c.setLineDash([size * 14 * p, size * 14]); c.strokeText(s, x, y); c.setLineDash([]); c.globalAlpha *= ss(0.7, 1, p); c.fillStyle = color; c.fillText(s, x, y); c.restore();
  }

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
    buildObj();
  }
  // ---- subtitles: the spoken line, burned in low, gold for the words that matter ----
  function sfade(t, a, b) { return Math.min(ss(a, a + 0.2, t), 1 - ss(b - 0.2, b, t)); }
  function cue(t) {
    CUES.forEach(function (q) {
      if (q[2] !== 'sub') return;
      var a = sfade(t, q[0], q[1]); if (a <= 0) return; var h = tr(q[3]); if (!h) return;
      c.save(); c.globalAlpha = a * 0.55; c.fillStyle = INK; c.fillRect(40, 1492, W - 80, 290); c.restore();
      c.save(); c.globalAlpha = a; c.textBaseline = 'alphabetic'; textBlock(c, h, 540, 1572, 930, 56, CREAM); c.restore();
    });
  }

  // ---- the ink-line æ dude (LutheranInstitute/ae-dude picasso/ae-logo-picasso-draw.mp4): the line appears in the order it was drawn ----
  // assets/ae-draw-final.jpg = the last frame; assets/ae-draw-time.png = for each pixel, the video frame (30 fps) where ink first reached it.
  var rev = null;
  function reveal(f, a) {
    var fin = imgs.drawFinal, tim = imgs.drawTime; if (!fin || !fin.naturalWidth) return;
    c.save(); c.globalAlpha *= a;
    if (f >= 174 || RM) { c.drawImage(fin, 40, 240, 1000, 1520); c.restore(); return; }
    if (rev === null) {
      try {
        var w = fin.naturalWidth, h = fin.naturalHeight, o = document.createElement('canvas'); o.width = w; o.height = h; var x = o.getContext('2d');
        x.drawImage(fin, 0, 0); var F = x.getImageData(0, 0, w, h); x.clearRect(0, 0, w, h); x.drawImage(tim, 0, 0, w, h); var TT = x.getImageData(0, 0, w, h);
        var tm = new Uint8Array(w * h); for (var i = 0; i < tm.length; i++) tm[i] = TT.data[i * 4];
        rev = { o: o, x: x, F: F, tm: tm, out: x.createImageData(w, h), f: -1 };
      } catch (e) { rev = false; }                     // file:// can forbid reading pixels: fall back to a top-down wipe
    }
    if (rev) {
      if (rev.f !== Math.floor(f)) {
        var d = rev.out.data, s = rev.F.data, tm2 = rev.tm, ff = Math.floor(f);
        for (var j = 0, n = tm2.length; j < n; j++) { var q = j * 4; if (tm2[j] <= ff) { d[q] = s[q]; d[q + 1] = s[q + 1]; d[q + 2] = s[q + 2]; } else { d[q] = 242; d[q + 1] = 237; d[q + 2] = 225; } d[q + 3] = 255; }
        rev.x.putImageData(rev.out, 0, 0); rev.f = ff;
      }
      c.drawImage(rev.o, 40, 240, 1000, 1520);
    } else {
      var hh = 1520 * clamp(f / 172, 0, 1); c.beginPath(); c.rect(40, 240, 1000, hh); c.clip(); c.drawImage(fin, 40, 240, 1000, 1520);
    }
    c.restore();
  }

  // ---- scenes ----
  var DRAW = {
    start: function (u, t) {
      serif(X('Todo lo que yo puedo,', 'Everything I can do,'), 540, 470, 78, CREAM, k(0.2, 0.9), false, 'center');
      serif(X('tú puedes', 'you can'), 540, 610, 128, GOLD, k(0.6, 1.3), true, 'center');
      mono(X('OSW · PARA EMPEZAR', 'OSW · TO BEGIN'), 540, 730, 40, CREAM, k(1.0, 1.6), 'center');
      mono(X('para quien recién empieza', 'for anyone just starting'), 540, 800, 30, CREAM, 0.6 * k(1.4, 2.0), 'center');
    },
    osw: function (u, t) {
      traceText('OSW', 540, 500, 230, CREAM, k(0.1, 1.4), MONO);
      mono('= opensourceware', 540, 600, 50, GOLD, kw('open', 0.4), 'center');
      serif(X('obra de código abierto', 'open-source work'), 540, 720, 72, CREAM, kw('obra', 0.4), true, 'center');
      var kr = kw('receta', 0.4);
      mono(X('código  =  la receta', 'code  =  the recipe'), 540, 900, 44, GOLD, kr, 'center');
      mono(X('de la computadora', 'of the computer'), 540, 960, 36, CREAM, 0.8 * kr, 'center');
    },
    recipe: function (u, t) {
      var V = [['play', 'usar', X('USAR', 'USE')], ['eye', 'leer', X('LEER', 'READ')], ['copy', 'copiar', X('COPIAR', 'COPY')], ['pencil', 'cambiar', X('CAMBIAR', 'CHANGE')], ['share', 'compartir', X('COMPARTIR', 'SHARE')]];
      mono(X('una receta a la vista', 'a recipe in plain sight'), 540, 300, 40, GOLD, k(0.1, 0.6), 'center');
      V.forEach(function (v, i) {
        var y = 420 + i * 122, a = kw(v[1], 0.3), hot = KEY[v[1]] != null && t < (V[i + 1] ? KEY[V[i + 1][1]] : KEY[v[1]] + 1.0) ? 1 : 0;
        icon(v[0], 330, y - 20, 70, hot ? GOLD : CREAM, a);
        serif(v[2], 420, y, 66, hot ? GOLD : CREAM, a, false, 'left');
      });
    },
    history: function (u, t) {
      serif(X('No lo inventamos nosotros', 'We didn’t invent it'), 540, 330, 62, CREAM, k(0.1, 0.6), true, 'center');
      serif(X('más de 40 años compartiendo', 'more than 40 years of sharing'), 540, 420, 56, GOLD, kw('40', 0.5), false, 'center');
      var R = [['1983', 'GNU', X('software libre', 'free software')], ['1998', '«open source»', X('la palabra', 'the word')], ['2002', 'opensourceware.net', X('ya existía', 'already existed')]];
      var p = draw(k(0.4, 2.6));
      c.save(); c.globalAlpha *= k(0.3, 0.6); c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.moveTo(170, 560); c.lineTo(170, 560 + 440 * p); c.stroke(); c.restore();
      R.forEach(function (r, i) {
        var y = 600 + i * 160, a = k(0.6 + i * 0.6, 1.0 + i * 0.6);
        node(170, y - 16, 14, GOLD, a);
        serif(r[0], 220, y, 64, GOLD, a, false, 'left'); mono(r[1], 400, y - 6, 38, CREAM, a, 'left'); mono(r[2], 400, y + 42, 30, CREAM, 0.7 * a, 'left');
      });
      mono(X('fuentes: gnu.org · opensource.org · web.archive.org', 'sources: gnu.org · opensource.org · web.archive.org'), 540, 1052, 24, CREAM, 0.6 * k(1.6, 2.2), 'center');
    },
    files: function (u, t) {
      var I = [['letter', 'carta', X('una carta', 'a letter'), 300], ['photo', 'foto', X('una foto', 'a photo'), 540], ['book', 'clase', X('una clase', 'a lesson'), 780]];
      I.forEach(function (it) { var a = kw(it[1], 0.35), y = lerp(760, 430, RM ? 1 : kw(it[1], 0.5)); icon(it[0], it[3], y, 96, CREAM, a); mono(it[2], it[3], y + 100, 32, CREAM, a, 'center'); });
      mono(X('tus archivos', 'your files'), 540, 800, 38, GOLD, kw('archivos', 0.4), 'center');
      stamp(540, 1060, X('ES TUYO', 'IT’S YOURS'), GOLD, kw('tuyo', 0.35), 46);
    },
    anywhere: function (u, t) {
      var kc = kw('computadora', 0.45);
      icon('monitor', 180, 700, 170, CREAM, kc); icon('phone', 910, 700, 160, CREAM, kc);
      chipC(540, 360, X('formato abierto = reglas públicas', 'open format = public rules'), GOLD, kw('formatos', 0.4), 32);
      var ki = kw('internet', 0.4);
      icon('wifi', 440, 1020, 150, CREAM, ki);
      c.save(); c.globalAlpha *= ki; c.strokeStyle = RED; lw(7); c.beginPath(); c.moveTo(370, 1110); c.lineTo(510, 950); c.stroke(); c.restore();
      serif(X('sin internet', 'offline'), 560, 1060, 58, CREAM, ki, true, 'left'); tick2(870, 1040, 56, GREEN, kw('internet', 0.4, 0.3));
      mono(X('casi cualquier computadora', 'almost any computer'), 540, 880, 32, CREAM, 0.75 * kc, 'center');
    },
    agents: function (u, t) {
      // two voices as one line: wætz (cream) and Asimov (gold)
      var p = draw(k(0.1, 1.6));
      [[CREAM, 0], [GOLD, 1.7]].forEach(function (v, j) {
        c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = v[0]; c.lineWidth = 4; c.beginPath();
        for (var i = 0; i <= 80 * p; i++) { var x = 120 + i * 10.5, env = Math.sin(Math.PI * i / 80), yy = 470 + (j ? 18 : -18) + env * 46 * Math.sin(i * 0.55 + v[1] + (RM ? 0 : t * 5)); i ? c.lineTo(x, yy) : c.moveTo(x, yy); }
        c.stroke(); c.restore();
      });
      mono('wætz · Asimov', 540, 600, 30, CREAM, 0.7 * k(0.5, 1.0), 'center');
      mono(X('«como esta voz»', '«like this voice»'), 540, 380, 34, GOLD, kw('voz', 0.4), 'center');
      var A = [['buscan', X('BUSCAN', 'SEARCH')], ['explican', X('EXPLICAN', 'EXPLAIN')], ['proponen', X('PROPONEN', 'SUGGEST')]];
      A.forEach(function (x, i) { var a = kw(x[0], 0.3), cx = 220 + i * 320; chipC(cx, 770, x[1], CREAM, a, 34);
        c.save(); c.globalAlpha *= a * 0.7; c.strokeStyle = CREAM; lw(3); c.beginPath(); c.moveTo(cx, 812); c.lineTo(lerp(cx, 540, 0.75), 1000); c.stroke(); c.restore(); });
      icon('person', 540, 1100, 150, GOLD, k(0.6, 1.1)); mono(X('tú', 'you'), 540, 1235, 38, GOLD, k(0.8, 1.2), 'center');
    },
    decide: function (u, t) {
      icon('person', 540, 560, 170, GOLD, k(0.0, 0.4));
      var b = draw(k(0.3, 1.0)); box(380, 700, 320, 240, 30, CREAM, b, 6);
      tick2(450, 830, 180, GOLD, kw('tuya', 0.4));
      serif(X('la última palabra es tuya', 'the last word is yours'), 540, 1060, 54, CREAM, kw('tuya', 0.4), true, 'center');
      mono(X('la evidencia informa', 'evidence informs'), 540, 1160, 38, CREAM, kw('evidencia', 0.4), 'center');
      mono(X('la persona decide', 'the person decides'), 540, 1222, 44, GOLD, kw('persona', 0.4), 'center');
      mono(X('EVIDENCIA ≠ AUTORIDAD', 'EVIDENCE ≠ AUTHORITY'), 540, 1330, 30, CREAM, 0.7 * kw('persona', 0.4, 0.3), 'center');
    },
    steps: function (u, t) {
      var N = [[300, 520, 'abre', X('ABRE', 'OPEN')], [780, 700, 'prueba', X('PRUEBA', 'TRY')], [300, 880, 'guarda', X('GUARDA', 'SAVE')], [780, 1060, 'comparte', X('COMPARTE', 'SHARE')]];
      mono(X('tu primer paso puede ser pequeño', 'your first step can be small'), 540, 330, 36, GOLD, k(0.1, 0.6), 'center');
      var path = withLen(spline([[300, 520], [560, 580], [780, 700], [540, 800], [300, 880], [560, 960], [780, 1060]], 14));
      var last = KEY.comparte || (S0 + 4), first = KEY.abre || (S0 + 2), p = ss(first, last, t);
      c.save(); c.globalAlpha *= 0.55; stroke(c, path, p, CREAM, 3); c.restore();
      N.forEach(function (n, i) { var a = Math.max(0.28 * k(0.2 + i * 0.2, 0.6 + i * 0.2), kw(n[2], 0.3)); node(n[0], n[1], 92, i === 3 ? GOLD : CREAM, a * 0.5);
        serif(n[3], n[0] < 540 ? n[0] + 130 : n[0] - 130, n[1] + 22, 64, i === 3 ? GOLD : CREAM, a, false, n[0] < 540 ? 'left' : 'right'); });
    },
    undo: function (u, t) {
      undoArrow(540, 700, 230, k(0.2, 1.6), GOLD, k(0.1, 0.4), 9);
      var kc = kw('copia', 0.4);
      box(470, 600, 130, 170, 10, CREAM, kc, 4); box(492, 622, 130, 170, 10, CREAM, kc, 4);
      serif(X('no pasa nada', 'that’s okay'), 540, 420, 58, CREAM, k(0.3, 0.8), true, 'center');
      mono(X('COPIA GUARDADA', 'SAVED COPY'), 540, 1010, 38, CREAM, kc, 'center');
      serif(X('siempre puedes volver atrás', 'you can always go back'), 540, 1110, 56, GOLD, kw('atrás', 0.4), false, 'center');
    },
    close: function (u, t) {
      // climax (Wagner m. 83, fff, lands on this line): rays from where the hands meet
      var hit = VO[10][0], r = RM ? 0 : ss(hit - 0.3, hit + 0.5, t) * (1 - 0.6 * ss(hit + 0.5, hit + 3.5, t));
      if (r > 0) { c.save(); c.globalAlpha *= 0.28 * r; c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath();
        for (var i = 0; i < 36; i++) { var an = i / 36 * Math.PI * 2; c.moveTo(545 + Math.cos(an) * 120, 1170 + Math.sin(an) * 120); c.lineTo(545 + Math.cos(an) * (260 + 380 * r), 1170 + Math.sin(an) * (260 + 380 * r)); } c.stroke(); c.restore(); }
      mono(X('como dice Yæl Méndez:', 'as Yæl Méndez says:'), 540, 330, 38, CREAM, kw('dice', 0.4), 'center');
      serif(X('«Todo lo que yo puedo hacer,', '«Everything I can do,'), 540, 460, 66, CREAM, kw('todo', 0.5), false, 'center');
      serif(X('quiero que tú puedas.»', 'I want you to be able to do.»'), 540, 580, lang === 'en' ? 62 : 86, GOLD, kw('quiero', 0.5), true, 'center');
      mono('#opensourceware', 540, 720, 52, GOLD, kw('quiero', 0.5, 0.25), 'center');
    },
    aedude: function (u, t) {   // æ dude: the real ink line (ae-dude picasso) traced in drawing order, then the neon with its hum
      var pa = 1 - ss(F1 - 0.15, F1 + 0.35, t);
      c.save(); c.globalAlpha *= pa; c.fillStyle = PAPER; c.fillRect(0, 0, W, 240); c.fillRect(0, 1760, W, H - 1760); c.fillRect(0, 240, 40, 1520); c.fillRect(1040, 240, 40, 1520); c.restore();   // paper around the drawing (the drawing carries its own paper)
      if (pa > 0) reveal(lerp(3, 176, clamp((t - S0 - 0.1) / (F1 - S0 - 0.35), 0, 1)), pa);
      var na = ss(F1 - 0.15, F1 + 0.35, t), img = imgs.neon;
      var fl = RM ? 1 : (t < F1 + 0.8 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.3) : 1);
      if (na > 0 && img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= na * fl; c.drawImage(img, 0, 0, W, H); c.restore(); }
      mono('æ dude', 540, 1800, 30, BLUE, na * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#opensourceware'): L:// emblem, separate from æ dude
      var a = k(0.0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#opensourceware', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  function frame(t) {
    t = clamp(t, 0, T); T_now = t;
    c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.textAlign = 'left';
    bg(t);
    var fin = t >= F0;
    if (!fin) { drawHands(t); drawObj(t); }
    SCENES.forEach(function (s, i) {
      var a = fade(t, s[0], s[1]);
      if (a <= 0) return;
      c.globalAlpha = a; S0 = s[0]; T_now = t; SI = i;
      DRAW[s[2]](a, t);
      chapter(lang === 'en' ? s[4] : s[3], a);
    });
    c.globalAlpha = 1;
    if (!fin) cue(t);
  }

  // ---- score: Yæl Méndez's «Tristán · Orbit» (Wagner, Tristan und Isolde Prelude WWV 90, public domain; VSCO 2 CE samples CC0),
  //      cut to picture (score.py) into ONE self-hosted file assets/score.m4a aligned to t = 0, played in sync with t like the voices. No synthesis in the page.
  // ---- pictures: the æ dude ink line (final frame + drawing-order map), the neon, the Biblia del Oso card ----
  var IMGS = [['drawFinal', 'ae-draw-final.jpg'], ['drawTime', 'ae-draw-time.png'], ['neon', 'ae-dude-neon.jpg'], ['oso', 'oso-card.jpg']];
  // ---- player ----
  var t = 0, playing = false, last = 0, ac = null, bus = null, soundOn = false, live = null;
  var params = new URLSearchParams(location.search), EXPORT = params.has('export');
  var voice = null, music = null;  // wætz + Asimov (assets/voz.m4a) and the score (assets/score.m4a), both aligned to t = 0
  // Sync (player fix 2027-01-01): while sound plays, the VOICE element is the master clock and t follows it
  // (fallback: score, then rAF). Media are seeked only on play / pause-resume / sound toggle, never per frame;
  // the score is nudged to the voice only when they drift > 0.25 s, and the master is never seeked.
  // (iOS Safari: rAF and media clocks drift and seeks are slow and audible, so the old "seek when |drift| > 0.12 s"
  // loop seeked constantly → choppy sound.)
  var DRIFT = 0.25, lastFix = 0, hold = 0;
  function stopSound() { [voice, music].forEach(function (m) { if (m) m.pause(); }); }
  function seekTo(m, x) { try { if (Math.abs(m.currentTime - x) > 0.04) m.currentTime = x; } catch (e) {} }
  function startSound() { stopSound(); if (!soundOn || !playing) return; hold = 0; [voice, music].forEach(function (m) { if (!m) return; seekTo(m, Math.min(t, T - 0.05)); var p = m.play(); if (p && p.catch) p.catch(function () {}); }); }
  function isOn(m) { return m && !m.paused && !m.ended; }
  function master() { return !soundOn ? null : isOn(voice) ? voice : isOn(music) ? music : null; }
  function resync(now) {          // score follows the voice, rarely
    if (!soundOn || !playing || !isOn(voice) || !isOn(music) || voice.seeking || music.seeking || now - lastFix < 1000) return;
    if (Math.abs(music.currentTime - voice.currentTime) > DRIFT) { lastFix = now; try { music.currentTime = voice.currentTime; } catch (e) {} }
  }
  function tick(now) {
    if (playing) {
      var dt = Math.min(Math.max((now - last) / 1000, 0), 0.25), m = master();
      if (m && (m.seeking || m.readyState < 3) && hold < 1.5) hold += dt;        // media loading/seeking: picture waits (≤ 1.5 s)
      else if (m && !m.seeking && m.readyState >= 2) {
        var mt = m.currentTime, pr = t + dt;                                     // follow the media clock, smoothed
        t = Math.abs(mt - pr) > 0.05 ? mt : pr + (mt - pr) * 0.2; hold = 0;
      } else t += dt;
      if (t >= T) { t = T; playing = false; stopSound(); ui(); }
    }
    last = now; frame(t); syncLive(); resync(now); if (bar) bar.style.setProperty('--p', (t / T).toFixed(4));
    if (!EXPORT) requestAnimationFrame(tick);
  }
  var rmStill = false;           // reduced motion: no autoplay; the page rests on the title frame (t = 3 s) until the viewer presses play
  function play() { if (t >= T || rmStill) { t = 0; rmStill = false; } playing = true; last = performance.now(); startSound(); ui(); }
  function pause() { playing = false; stopSound(); ui(); }
  var liveEl, bar, btn = {}, curCue = '';
  function syncLive() {           // accessible mirror of the cues (screen readers), not drawn twice
    var s = CUES.filter(function (q) { return t >= q[0] && t < q[1] && tr(q[3]); }).map(function (q) { return plain(tr(q[3])); }).join(' · ');
    if (s !== curCue && liveEl) { liveEl.textContent = s; curCue = s; }
  }
  function ui() {
    if (!btn.play) return;
    btn.play.textContent = playing ? '❚❚' : '▶'; btn.play.setAttribute('aria-label', playing ? U('pause') : U('play'));
    btn.sound.textContent = soundOn ? U('son') : U('soff');
    btn.l1.setAttribute('aria-pressed', lang === PRIMARY); btn.l2.setAttribute('aria-pressed', lang === ALTL);
  }
  function fit() {
    var st = document.getElementById('stage');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = st.clientWidth, h = w * 16 / 9;
    if (EXPORT) { w = W; h = H; dpr = 1; }
    st.style.setProperty('--u', (w / 100) + 'px');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); scale = cv.width / W; frame(t);
  }
  // ---- viewer recording: MediaRecorder on the canvas (+ score), MP4 if supported else WebM ----
  var rec = null;
  function record() {
    if (rec) { rec.stop(); return; }
    if (!window.MediaRecorder || !cv.captureStream) { note(U('norec')); return; }
    var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    var mime = types.filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0] || '';
    var stream = cv.captureStream(30);
    if (!ac) initAudio();
    var dest = ac.createMediaStreamDestination(); stream.addTrack(dest.stream.getAudioTracks()[0]);
    var chunks = []; rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
      srcs.forEach(function (x) { try { x.disconnect(dest); } catch (e) {} });
      var type = rec.mimeType || mime || 'video/webm', ext = /mp4/.test(type) ? 'mp4' : 'webm';
      var url = URL.createObjectURL(new Blob(chunks, { type: type })), a = document.getElementById('dl');
      a.href = url; a.download = SLUG + '.' + ext; a.textContent = U('dlrec') + ext + ')'; a.hidden = false;
      rec = null; btn.rec.textContent = U('rec');
    };
    if (ac.resume) ac.resume(); t = 0; rec.start(1000); srcs.forEach(function (x) { x.connect(dest); }); soundOn = true; play(); btn.rec.textContent = U('stop');
    setTimeout(function () { if (rec) rec.stop(); }, T * 1000 + 400);
  }
  var srcs = [];
  // WebAudio only for record(): the <audio> elements are routed through the graph lazily when a recording starts,
  // so normal playback (iOS especially) uses the plain media elements.
  function initAudio() { var A = window.AudioContext || window.webkitAudioContext; ac = new A(); bus = ac.createGain(); bus.connect(ac.destination);
    if (location.protocol !== 'file:') [voice, music].forEach(function (m) { if (!m) return; try { var x = ac.createMediaElementSource(m); x.connect(ac.destination); srcs.push(x); } catch (e) {} }); }
  function note(s) { var n = document.getElementById('note'); n.textContent = s; n.hidden = false; }
  // ---- "{ } fuente": the page carries its own source ----
  function source() {
    var pane = document.getElementById('src'), pre = document.getElementById('srctext');
    if (!pane.hidden) { pane.hidden = true; return; }
    pane.hidden = false; pre.textContent = '…';
    var files = ['index.html', 'film.js', 'film.css'];
    Promise.all(files.map(function (f) { return fetch(f).then(function (r) { return r.text(); }); })).then(function (txt) {
      pre.textContent = txt.map(function (s, i) { return '/* ===== ' + files[i] + ' ===== */\n' + s; }).join('\n\n');
    }, function () { pre.textContent = U('srcfail'); });
  }

  function boot() {
    RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || params.has('rm');
    cv = document.getElementById('cv'); c = cv && cv.getContext && cv.getContext('2d');
    if (!c) return;                 // no canvas: the Basic mode text stays visible
    lang = params.get('lang') === ALTL ? ALTL : PRIMARY;
    build();
    document.documentElement.classList.add('live');
    if (EXPORT) document.documentElement.classList.add('export');
    IMGS.forEach(function (n) { imgs[n[0]] = new Image(); imgs[n[0]].src = 'assets/' + n[1]; });
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; music = new Audio('assets/score.m4a'); music.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'l1', 'l2', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all(IMGS.map(function (n) { var im = imgs[n[0]]; return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
    window.OSW = { T: T, W: W, H: H, SCENES: SCENES, CUES: CUES, ALT: ALT, LANG: PRIMARY, ALT_LANG: ALTL, VO: VO, frame: function (x) { t = x; frame(x); }, setLang: function (l) { lang = l; frame(t); }, KEY: KEY, ready: Promise.all([fontsReady, imgReady]) };
    fit();
    if (EXPORT) { window.OSW.ready.then(function () { fit(); window.OSW.isReady = true; }); return; }
    window.OSW.ready.then(fit);
    document.getElementById('stage').addEventListener('click', function () { playing ? pause() : play(); });
    btn.play.addEventListener('click', function () { playing ? pause() : play(); });
    btn.sound.addEventListener('click', function () { soundOn = !soundOn; if (ac && ac.resume) ac.resume(); soundOn ? startSound() : stopSound(); ui(); });
    btn.l1.addEventListener('click', function () { lang = PRIMARY; document.documentElement.lang = HTMLLANG[PRIMARY]; ui(); frame(t); });
    btn.l2.addEventListener('click', function () { lang = ALTL; document.documentElement.lang = HTMLLANG[ALTL]; ui(); frame(t); });
    btn.src.addEventListener('click', source);
    btn.rec.addEventListener('click', record);
    btn.basic.addEventListener('click', function () { pause(); document.documentElement.classList.toggle('live'); });
    document.addEventListener('keydown', function (e) { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); playing ? pause() : play(); } });
    ui();
    if (!RM) play(); else { t = 3.0; rmStill = true; }   // sound stays off until the viewer taps ♪
    requestAnimationFrame(function (n) { last = n; tick(n); });
    if ('serviceWorker' in navigator && location.protocol === 'https:' && /\/molt-photos\//.test(location.pathname)) {
      var root = new URL('../../', location.href); navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname }).catch(function () {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
