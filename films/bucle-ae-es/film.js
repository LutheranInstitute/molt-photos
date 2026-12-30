// EL BUCLE æ · Muchos agentes. Un principal. — live HTML film · æ://motion_pictures/bucle-ae-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Text source: THE æ LOOP, LutheranInstitute/mendez-lab LOOPS.md (Yæl Méndez, 2026-12-30, commit aa233c6), told in Spanish.
// Case: ORIGIN stage 2 Río Grande (2026-12-29): copy + patch + tests → Yael's «Yes» → push (æl.net c6ea74e, flight fc7cba4) → verified live.
// Poster beat: Yael's own OSW gold poster «THE æ LOOP» (assets/ae-loop.jpg). Glyphs: Noto Color Emoji (SIL OFL 1.1) pre-rendered to assets/glyphs.png.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), rendered on CPU into assets/voz.m4a.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'bucle-ae-es';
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

  // ---- cue table [start, end, position, html] (Spanish, voseo): the spoken lines, burned in as subtitles ----
  var CUES = [
    [0.3, 3.51, "sub", "El bucle æ. <b>Muchos agentes. Un principal.</b>"],
    [3.49, 6.94, "sub", "Los agentes mejoran algo que es tuyo, <b>sin tomar nunca el control.</b>"],
    [6.92, 11.27, "sub", "Llegar: leer el estado real. <b>El acceso no es autoridad.</b>"],
    [11.25, 14.69, "sub", "Intención: lo que quieres, y una prueba que se pueda medir."],
    [14.67, 20.29, "sub", "Plan: el cambio más pequeño, que se pueda deshacer. Mudar: hacerlo <b>en una copia.</b>"],
    [20.27, 25.08, "sub", "Preservar la atribución. Juzgar: si no mejora, <b>se revierte.</b>"],
    [25.06, 31.4, "sub", "Autorizar: antes de algo importante, se detiene hasta <b>tu sí</b>, solo para esa acción y esa versión."],
    [31.38, 36.72, "sub", "Testigo: un recibo atado a esa versión exacta. Volver: <b>tú decides.</b>"],
    [36.7, 41.34, "sub", "Así pasó: la etapa Río Grande de ORIGIN se parchó en una copia y se probó."],
    [41.32, 47.36, "sub", "Esperó el «Yes» de Yael. Se publicó, se verificó en vivo, y <b>los commits quedaron como recibo.</b>"],
    [47.34, 52.44, "sub", "Cinco vueltas como máximo. El contexto se propaga; <b>la autoridad no.</b>"],
    [52.42, 54.55, "sub", "<b>Evidencia no es autoridad.</b>"],
    [55.0, 56.75, "vtt", "Human://sourceware · æ:/// · #OpenSourceWare"]
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    "El bucle æ. <b>Muchos agentes. Un principal.</b>": "The æ loop. <b>Many agents. One principal.</b>",
    "Los agentes mejoran algo que es tuyo, <b>sin tomar nunca el control.</b>": "Agents improve something you own, <b>without ever taking control of it.</b>",
    "Llegar: leer el estado real. <b>El acceso no es autoridad.</b>": "Arrive: read the actual state. <b>Access is not authority.</b>",
    "Intención: lo que quieres, y una prueba que se pueda medir.": "Intent: what you want, and a check that can be measured.",
    "Plan: el cambio más pequeño, que se pueda deshacer. Mudar: hacerlo <b>en una copia.</b>": "Plan: the smallest change, one that can be undone. Molt: make it <b>in a copy.</b>",
    "Preservar la atribución. Juzgar: si no mejora, <b>se revierte.</b>": "Preserve attribution. Judge: if it isn't better, <b>it is reverted.</b>",
    "Autorizar: antes de algo importante, se detiene hasta <b>tu sí</b>, solo para esa acción y esa versión.": "Authorize: before anything consequential, it stops until <b>your yes</b>, only for that action and that version.",
    "Testigo: un recibo atado a esa versión exacta. Volver: <b>tú decides.</b>": "Witness: a receipt bound to that exact version. Return: <b>you decide.</b>",
    "Así pasó: la etapa Río Grande de ORIGIN se parchó en una copia y se probó.": "Here's how it went: ORIGIN's Río Grande stage was patched in a copy and tested.",
    "Esperó el «Yes» de Yael. Se publicó, se verificó en vivo, y <b>los commits quedaron como recibo.</b>": "It waited for Yael's «Yes». It was published, verified live, and <b>the commits became the receipt.</b>",
    "Cinco vueltas como máximo. El contexto se propaga; <b>la autoridad no.</b>": "Five passes at most. Context propagates; <b>authority does not.</b>",
    "<b>Evidencia no es autoridad.</b>": "<b>Evidence is not authority.</b>"
  };
  var lang = 'es';
  function tr(h) { return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, h) ? EN[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 3.6, 'title', '', ''],
    [3.45, 7.1, 'promise', '00 / LA PROMESA', '00 / THE PROMISE'],
    [6.95, 36.75, 'loop', '', ''],
    [36.6, 47.4, 'rio', '02 / EL CASO · 29 DIC 2026', '02 / THE CASE · 29 DEC 2026'],
    [47.25, 52.5, 'control', '03 / CONTROL E INVARIANTES', '03 / CONTROL AND INVARIANTS'],
    [52.35, 55.1, 'poster', '', ''],
    [54.95, 56.8, 'close', '', ''],
    [56.65, 58.6, 'aedude', '', ''],
    [58.45, 61.0, 'card', '', '']
  ];
  // the nine stations of THE æ LOOP (LOOPS.md), with the moment each one lights up (from the voice track)
  // [glyph (sprite index, or text), ES, EN, t, prime]
  var ST = [
    [0, 'LLEGAR', 'ARRIVE', 7.0], [1, 'INTENCIÓN', 'INTENT', 11.3], ['>_', 'PLAN', 'PLAN', 14.75],
    [2, 'MUDAR', 'MOLT', 18.1], [3, 'PRESERVAR', 'PRESERVE', 20.3], [4, 'JUZGAR', 'JUDGE', 22.1],
    [5, 'AUTORIZAR', 'AUTHORIZE', 25.2], [6, 'TESTIGO', 'WITNESS', 31.45], [1, 'VOLVER', 'RETURN', 34.85, 1]
  ];
  var RC = [540, 700], RR = 300;      // the loop ring
  function stA(i) { return -Math.PI / 2 + i * Math.PI * 2 / 9; }
  function stP(i) { return [RC[0] + RR * Math.cos(stA(i)), RC[1] + RR * Math.sin(stA(i))]; }

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // title: one gold loop, drawn as a single continuous line (a slightly open ellipse with a return hook)
    G.loop = withLen(spline(Array.from({ length: 15 }, function (_, i) { var a = -Math.PI * 0.42 + i * Math.PI * 2.02 / 14; return [540 + 470 * Math.cos(a), 770 + 300 * Math.sin(a)]; }), 10));
    G.ring = withLen(Array.from({ length: 181 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 180; return [RC[0] + RR * Math.cos(a), RC[1] + RR * Math.sin(a)]; }));
    // "lo tuyo": a house in one line
    G.house = withLen([[400, 1010], [400, 840], [540, 720], [680, 840], [680, 1010], [400, 1010], [400, 840], [680, 840]]);
    // the principal: head and shoulders in one line, holding a key
    G.person = withLen(spline([[380, 1500], [420, 1400], [500, 1370], [510, 1335], [490, 1300], [500, 1250], [540, 1232], [580, 1250], [590, 1300], [570, 1335], [580, 1370], [660, 1400], [700, 1500]], 12));
    G.seal = withLen(Array.from({ length: 241 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 240; var r = 150 + 9 * Math.sin(a * 11); return [540 + r * Math.cos(a), 760 + r * Math.sin(a)]; }));
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
  }

  function sfade(t, a, b) { return Math.min(ss(a, a + 0.2, t), 1 - ss(b - 0.2, b, t)); }   // subtitle fades (0.2 s)
  function cue(t) {
    CUES.forEach(function (q) {
      if (q[2] !== 'sub') return;
      var a = sfade(t, q[0], q[1]); if (a <= 0) return;
      var h = tr(q[3]); if (!h) return;
      c.save(); c.globalAlpha = a; c.textBaseline = 'alphabetic';
      textBlock(c, h, 540, 1668, 920, 46, CREAM);
      c.restore();
    });
  }
  // ---- glyphs: emoji pre-rendered from Noto Color Emoji (OFL) into one sprite; drawn, never typed ----
  function emo(i, x, y, s, a) {
    if (a <= 0) return;
    if (typeof i === 'string') { mono(i, x, y + s * 0.3, s * 0.78, GOLD, a, 'center'); return; }
    var im = imgs.gl;
    if (im && im.complete && im.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(im, i * 136, 0, 136, 136, x - s / 2, y - s / 2, s, s); c.restore(); }
    else node(x, y, s * 0.3, GOLD, a);
  }
  function cross(x, y, s, color, a) { c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s / 2, y - s / 2); c.lineTo(x + s / 2, y + s / 2); c.moveTo(x + s / 2, y - s / 2); c.lineTo(x - s / 2, y + s / 2); c.stroke(); c.restore(); }
  function back(x, y, r, color, a) {   // ↺ drawn as a path (no font has it here)
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.arc(x, y, r, -Math.PI * 0.35, Math.PI * 1.35); c.stroke();
    var a1 = Math.PI * 1.35, e = [x + r * Math.cos(a1), y + r * Math.sin(a1)], d = [-Math.sin(a1), Math.cos(a1)], n = [Math.cos(a1), Math.sin(a1)], k = r * 0.55;
    c.beginPath(); c.moveTo(e[0] - d[0] * k + n[0] * k * 0.6, e[1] - d[1] * k + n[1] * k * 0.6); c.lineTo(e[0] + d[0] * 2, e[1] + d[1] * 2); c.lineTo(e[0] - d[0] * k - n[0] * k * 0.6, e[1] - d[1] * k - n[1] * k * 0.6); c.stroke(); c.restore();
  }
  function lock(x, y, s, color, a) {   // a padlock in line
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(3, s * 0.07); c.lineCap = 'round';
    rrect(x - s * 0.42, y - s * 0.05, s * 0.84, s * 0.62, s * 0.08); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.05, s * 0.27, Math.PI, 0); c.stroke();
    c.beginPath(); c.arc(x, y + s * 0.2, s * 0.07, 0, 7); c.moveTo(x, y + s * 0.26); c.lineTo(x, y + s * 0.4); c.stroke(); c.restore();
  }
  function holdRing(x, y, r, p, a) {   // the v| hold: a ring that fills while the human holds
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.lineCap = 'round';
    c.strokeStyle = CREAM; c.globalAlpha *= 0.3; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore();
    if (p > 0) { c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw(p)); c.stroke(); c.restore(); }
  }
  function pager(x, y, w, h, l1, l2, a) {   // the PÆGR, in line, with a green LCD
    if (a <= 0) return;
    box(x, y, w, h, 26, CREAM, a, 3.5);
    c.save(); c.globalAlpha *= a * 0.16; c.fillStyle = GREEN; rrect(x + 30, y + 46, w - 60, h * 0.5, 10); c.fill(); c.restore();
    box(x + 30, y + 46, w - 60, h * 0.5, 10, GREEN, a, 2.5);
    mono('PÆGR', x + w / 2, y + 32, 20, CREAM, a * 0.7, 'center');
    mono(l1, x + w / 2, y + 46 + h * 0.22, 30, GREEN, a, 'center');
    if (l2) mono(l2, x + w / 2, y + 46 + h * 0.4, 20, GREEN, a * 0.85, 'center');
    [0, 1, 2].forEach(function (i) { box(x + w / 2 - 95 + i * 70, y + h - 54, 50, 28, 14, CREAM, a * 0.7, 2); });
  }
  function fileBox(x, y, w, h, name, sub, color, a) {
    if (a <= 0) return;
    box(x, y, w, h, 14, color, a, 3);
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w - 40, y); c.lineTo(x + w, y + 40); c.stroke(); c.restore();
    mono(name, x + 22, y + 46, 25, color, a);
    if (sub) mono(sub, x + 22, y + h - 22, 20, CREAM, a * 0.7);
  }
  function chip(x, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); box(x, y - size - 4, w, size + 20, (size + 20) / 2, color, a, 2); mono(s, x + 14, y + 2, size, color, a); return w; }

  var DRAW = {
    title: function (u, t) {
      var tip = stroke(c, G.loop, ss(0.1, 2.4, t), GOLD, 5); pen(c, tip);
      var a = ss(0.4, 1.0, t);
      c.save(); c.font = '128px ' + SERIF; var w1 = c.measureText('EL BUCLE ').width, w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2;
      serif('EL BUCLE ', x0, 735, 128, CREAM, a); serif('æ', x0 + w1, 735, 128, GOLD, a);
      serif(L('Many agents. One principal.', 'Muchos agentes. Un principal.'), 540, 830, 58, CREAM, ss(1.0, 1.6, t), true, 'center');
      var gl = [0, 1, '>_', 2, 3, 4, 5, 6, 1];
      gl.forEach(function (g, i) { var x = 140 + i * 100; emo(g, x, 1190, 62, ss(1.3 + i * 0.12, 1.6 + i * 0.12, t)); });
      serif('′', 950, 1190, 56, GOLD, ss(2.4, 2.7, t)); back(1000, 1190, 22, GOLD, ss(2.5, 2.8, t));
      mono('HUMAN://ROOT · æ://motion_pictures', 540, 1320, 26, CREAM, 0.55 * ss(1.6, 2.2, t), 'center');
    },
    promise: function (u, t) {
      mono(L('many agents · one principal', 'muchos agentes · un principal'), 540, 330, 32, GOLD, ss(3.6, 4.1, t), 'center');
      var tip = stroke(c, G.house, ss(3.6, 4.8, t), CREAM, 4); pen(c, tip);
      mono(L('yours', 'lo tuyo'), 540, 950, 34, CREAM, ss(4.4, 4.9, t), 'center');
      // the boundary agents never cross
      c.save(); c.globalAlpha *= 0.45 * ss(4.4, 5.0, t); c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); c.arc(540, 870, 230, 0, 7); c.stroke(); c.restore();
      for (var i = 0; i < 8; i++) {
        var ang = i * Math.PI / 4 + (RM ? 0 : t * 0.25), r = 330 + 18 * Math.sin(t * 1.7 + i), x = 540 + r * Math.cos(ang), y = 870 + r * 0.92 * Math.sin(ang);
        var b = ss(4.0 + i * 0.12, 4.4 + i * 0.12, t);
        node(x, y, 16, GOLD, b); c.save(); c.globalAlpha *= b; c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.restore();
        // each agent reaches in only as far as the boundary
        var bx = 540 + 236 * Math.cos(ang), by = 870 + 236 * Math.sin(ang);
        c.save(); c.globalAlpha *= 0.35 * b; c.strokeStyle = GOLD; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke(); c.restore();
      }
      tip = stroke(c, G.person, ss(4.9, 6.2, t), CREAM, 4); pen(c, tip);
      lock(720, 1420, 60, GOLD, ss(5.8, 6.3, t));
      mono(L('principal · HUMAN://ROOT · keeps control', 'principal · HUMAN://ROOT · conserva el control'), 540, 1560, 26, CREAM, 0.8 * ss(5.9, 6.4, t), 'center');
    },
    loop: function (u, t) {
      var k = 0, i; for (i = 0; i < 9; i++) if (t >= ST[i][3]) k = i;
      // where the gold pen is on the ring: it travels to each station as it lights up
      var pr = 0; for (i = 1; i < 9; i++) pr += ss(ST[i][3] - 0.55, ST[i][3], t);
      pr += ss(35.7, 36.45, t);                                   // VOLVER: the line closes the loop ↺
      var a = ss(6.95, 7.4, t);
      c.save(); c.globalAlpha *= a * 0.25; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(RC[0], RC[1], RR, 0, 7); c.stroke(); c.restore();
      var tip = stroke(c, G.ring, pr / 9, GOLD, 6); pen(c, tip || (pr >= 9 ? null : stP(0)));
      // chapter: EL BUCLE · n/9
      chapter((lang === 'en' ? '01 / THE LOOP · ' : '01 / EL BUCLE · ') + (k + 1) + '/9', u);
      mono(L('pass 1 of max 5', 'vuelta 1 de máx. 5'), 996, 150, 24, CREAM, 0.6 * a, 'right');
      // centre: æ and the principal
      serif('æ', RC[0], RC[1] + 40, 150, CREAM, a * 0.9, false, 'center');
      mono('HUMAN://ROOT', RC[0], RC[1] + 100, 22, GOLD, a * 0.8, 'center');
      for (i = 0; i < 9; i++) {
        var p = stP(i), on = i === k, done = i < k || t > 36.3, lit = ss(ST[i][3] - 0.2, ST[i][3] + 0.2, t);
        var r = on ? 56 : 44;
        c.save(); c.globalAlpha *= a; c.fillStyle = INK; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.restore();
        node(p[0], p[1], r, on || done ? GOLD : CREAM, a * (on ? 1 : done ? 0.75 : 0.35));
        emo(ST[i][0], p[0], p[1], on ? 64 : 48, a * (on ? 1 : 0.45 + 0.4 * lit));
        if (ST[i][4]) serif('′', p[0] + 34, p[1] - 14, 44, GOLD, a * (on ? 1 : 0.6));
      }
      // the panel: the station's name and what it means
      var s = ST[k], pa = ss(s[3] - 0.15, s[3] + 0.35, t) * (k < 8 ? 1 - ss(ST[k + 1][3] - 0.3, ST[k + 1][3] - 0.05, t) : 1);
      emo(s[0], 170, 1140, 92, pa); if (s[4]) serif('′', 222, 1122, 64, GOLD, pa);
      serif(lang === 'en' ? s[2] : s[1], 250, 1172, 96, CREAM, pa);
      var y0 = 1250;
      if (k === 0) {        // LLEGAR
        mono(L('revision · live state · last receipt · unknowns', 'revisión · estado en vivo · último recibo · dudas'), 120, y0, 25, CREAM, pa * 0.85);
        var x = 120; ['æ0 ' + L('public', 'público'), 'æ1 ' + L('published', 'publicado'), 'æ2 ' + L('operator', 'operador'), 'æ3 ' + L('custody', 'custodia')].forEach(function (q, j) { x += chip(x, y0 + 80, q, j < 2 ? GOLD : CREAM, pa * ss(7.6 + j * 0.25, 7.9 + j * 0.25, t), 24) + 14; });
        serif(L('Access ≠ authority.', 'Acceso ≠ autoridad.'), 120, y0 + 190, 60, GOLD, pa * ss(9.5, 9.9, t), true);
      } else if (k === 1) { // INTENCIÓN
        mono(L('one measurable check · baseline · invariants', 'una prueba medible · línea base · invariantes'), 120, y0, 25, CREAM, pa * 0.85);
        box(120, y0 + 50, 840, 40, 8, CREAM, pa * 0.5, 2);
        c.save(); c.globalAlpha *= pa * 0.5; c.fillStyle = CREAM; c.fillRect(124, y0 + 54, 380, 32); c.restore();
        mono(L('baseline', 'base'), 124, y0 + 130, 22, CREAM, pa * 0.7);
        c.save(); c.globalAlpha *= pa; c.strokeStyle = GOLD; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(720, y0 + 36); c.lineTo(720, y0 + 104); c.stroke(); c.restore();
        mono(L('check', 'prueba'), 720, y0 + 130, 22, GOLD, pa, 'center');
        serif(L('What you want, measured.', 'Lo que quieres, medido.'), 120, y0 + 210, 54, GOLD, pa * ss(12.6, 13.0, t), true);
      } else if (k === 2) { // PLAN
        mono(L('smallest change · predicted effect · rollback', 'cambio mínimo · efecto previsto · rollback'), 120, y0, 25, CREAM, pa * 0.85);
        chip(120, y0 + 90, L('− 1 line', '− 1 línea'), CREAM, pa, 28); chip(330, y0 + 90, L('+ 1 line', '+ 1 línea'), GOLD, pa, 28);
        back(640, y0 + 74, 26, GOLD, pa * ss(16.9, 17.3, t)); mono(L('reversible', 'reversible'), 682, y0 + 84, 26, GOLD, pa * ss(16.9, 17.3, t));
      } else if (k === 3) { // MUDAR
        var m = ss(18.35, 19.05, t);
        fileBox(120, y0 - 10, 360, 190, 'original', L('untouched', 'intacto'), CREAM, pa); lock(430, y0 + 50, 40, CREAM, pa * 0.8);
        c.save(); c.globalAlpha *= pa * m; c.strokeStyle = GOLD; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(500, y0 + 85); c.lineTo(580, y0 + 85); c.lineTo(566, y0 + 72); c.moveTo(580, y0 + 85); c.lineTo(566, y0 + 98); c.stroke(); c.restore();
        fileBox(600, y0 - 10, 360, 190, L('copy', 'copia'), L('the change goes here', 'aquí va el cambio'), GOLD, pa * m);
      } else if (k === 4) { // PRESERVAR
        var x2 = 120; [L('provenance', 'procedencia'), L('context', 'contexto'), L('licenses', 'licencias'), L('attribution', 'atribución')].forEach(function (q, j) { x2 += chip(x2, y0 + 10, q, j === 3 ? GOLD : CREAM, pa * ss(20.45 + j * 0.2, 20.75 + j * 0.2, t), 24) + 14; });
        textBlock(c, L('A fork inherits <b>knowledge</b>, not authority.', 'Un fork hereda el <b>conocimiento</b>, no la autoridad.'), 120, y0 + 130, 860, 44, CREAM, 'left');
      } else if (k === 5) { // JUZGAR
        mono(L('repeat the check', 'repetir la prueba'), 120, y0, 25, CREAM, pa * 0.85);
        var g1 = ss(22.55, 23.25, t);
        mono(L('baseline', 'base'), 120, y0 + 70, 24, CREAM, pa * 0.7); box(330, y0 + 44, 620, 34, 8, CREAM, pa * 0.45, 2);
        c.save(); c.globalAlpha *= pa * 0.45; c.fillStyle = CREAM; c.fillRect(334, y0 + 48, 300, 26); c.restore();
        mono(L('candidate', 'candidata'), 120, y0 + 130, 24, GOLD, pa); box(330, y0 + 104, 620, 34, 8, GOLD, pa, 2);
        c.save(); c.globalAlpha *= pa * 0.8; c.fillStyle = GOLD; c.fillRect(334, y0 + 108, (300 + 140 * g1), 26); c.restore();
        check(120, y0 + 214, 40, GOLD, pa * ss(23.25, 23.55, t)); mono(L('better → keep', 'mejora → se queda'), 180, y0 + 222, 26, GOLD, pa * ss(23.25, 23.55, t));
        cross(560, y0 + 206, 30, RED, pa * ss(23.95, 24.25, t)); mono(L('if not → revert, say why', 'si no → revertir y anotar'), 600, y0 + 222, 26, CREAM, pa * ss(23.95, 24.25, t));
      } else if (k === 6) { // AUTORIZAR: the seal waits for the human
        var hp = ss(26.90, 28.50, t), yes = ss(28.40, 28.70, t);
        // wax seal in line, beside the panel
        c.save(); c.translate(780, 1340); c.scale(0.62, 0.62); c.translate(-540, -760);
        var sp = stroke(c, G.seal, ss(25.20, 26.10, t), GOLD, 5); pen(c, sp); lock(540, 750, 120, GOLD, pa); c.restore();
        holdRing(780, 1340, 128, hp, pa);
        mono(L('waiting for', 'esperando a'), 120, y0 + 10, 25, CREAM, pa * (1 - yes) * 0.85);
        mono('HUMAN://ROOT', 120, y0 + 50, 30, GOLD, pa * (1 - yes));
        mono(L('candidate · scope · evidence', 'candidata · alcance · evidencia'), 120, y0 + 110, 22, CREAM, pa * 0.7);
        serif(L('Yes.', 'Sí.'), 120, y0 + 220, 90, GOLD, pa * yes, true);
        mono(L('this action · this version', 'esta acción · esta versión'), 120, y0 + 270, 24, GOLD, pa * ss(29.30, 29.80, t));
      } else if (k === 7) { // TESTIGO
        pager(560, y0 - 40, 400, 250, L('RECEIPT', 'RECIBO'), L('exact version', 'versión exacta'), pa);
        var R = L(['intent', 'baseline', 'prediction', 'action', 'evidence', 'result', 'authorization', 'stop reason'], ['intención', 'base', 'predicción', 'acción', 'evidencia', 'resultado', 'autorización', 'motivo de parada']);
        R.forEach(function (q, j) { mono('· ' + q, 120, y0 - 4 + j * 32, 23, CREAM, pa * 0.8 * ss(31.78 + j * 0.15, 32.08 + j * 0.15, t)); });
      } else {              // VOLVER
        mono(L('verified state · uncertainties · one next step', 'estado verificado · dudas · un siguiente paso'), 120, y0, 25, CREAM, pa * 0.85);
        serif(L('You decide the next intent.', 'Tú decides la siguiente intención.'), 120, y0 + 100, 54, GOLD, pa * ss(35.70, 36.10, t), true);
        back(940, y0 + 82, 30, GOLD, pa * ss(35.90, 36.30, t));
      }
    },
    rio: function (u, t) {
      mono('ORIGIN · ' + L('stage 2 · Río Grande → Gulf', 'etapa 2 · Río Grande → Golfo'), 84, 230, 28, CREAM, ss(36.8, 37.3, t));
      // 1. MOLT: the live file stays; the patch goes into a copy
      var a1 = ss(37.1, 37.6, t), a2 = ss(38.3, 38.8, t);
      emo(2, 120, 380, 54, a1);
      fileBox(170, 320, 360, 120, 'flight.html', L('live · untouched', 'en vivo · intacto'), CREAM, a1);
      mono('patch.py →', 548, 390, 21, GOLD, a2);
      fileBox(690, 320, 310, 120, 'rio/flight.html', L('copy', 'copia'), GOLD, a2);
      // 2. JUDGE: the tests
      var a3 = ss(39.6, 40.0, t), a4 = ss(40.4, 40.8, t);
      emo(4, 120, 570, 54, a3);
      check(180, 582, 34, GOLD, a3); mono('t.py', 230, 582, 30, CREAM, a3);
      check(400, 582, 34, GOLD, a4); mono('t2.py', 450, 582, 30, CREAM, a4); mono(L('tests clean', 'pruebas limpias'), 620, 582, 24, GOLD, a4);
      // 3. AUTHORIZE: it waits for Yael
      var a5 = ss(41.3, 41.7, t), hp = ss(41.5, 41.95, t), yes = ss(41.9, 42.2, t);
      emo(5, 120, 760, 54, a5);
      holdRing(232, 760, 40, hp, a5); lock(232, 754, 34, GOLD, a5);
      mono(L('waiting for Yael', 'esperando a Yael'), 300, 772, 30, CREAM, a5 * (1 - yes));
      serif('«Yes»', 300, 784, 70, GOLD, yes, true); mono('— Yael · HUMAN://ROOT', 480, 776, 24, GOLD, yes);
      // 4. PUBLISH + WITNESS: live, verified; the commits are the receipt
      var a6 = ss(43.2, 43.6, t), a7 = ss(44.3, 44.8, t), a8 = ss(45.6, 46.0, t);
      mono(L('push →', 'publicar →'), 84, 900, 26, GOLD, a6);
      var im = imgs.rio; var px = 110, py = 950, pw = 315, ph = 560;
      if (a7 > 0) {
        c.save(); c.globalAlpha *= a7; c.fillStyle = INK; rrect(px - 12, py - 12, pw + 24, ph + 24, 34); c.fill(); c.restore();
        box(px - 12, py - 12, pw + 24, ph + 24, 34, CREAM, a7, 3);
        if (im && im.complete && im.naturalWidth) { c.save(); c.globalAlpha *= a7; rrect(px, py, pw, ph, 24); c.clip(); c.drawImage(im, px, py, pw, ph); c.restore(); }
        mono(L('live · capture', 'en vivo · captura'), px + pw / 2, py + ph + 44, 20, CREAM, a7 * 0.6, 'center');
      }
      check(500, 1000, 34, GOLD, a7); mono(L('verified live', 'verificado en vivo'), 550, 1000, 30, GOLD, a7);
      emo(6, 528, 1110, 54, a8); mono(L('receipt', 'recibo'), 575, 1122, 30, CREAM, a8);
      mono('æl.net', 500, 1210, 26, CREAM, a8 * 0.8); mono('c6ea74e', 500, 1256, 42, GOLD, a8);
      mono('origin/flight', 500, 1330, 26, CREAM, a8 * 0.8 * ss(45.9, 46.3, t)); mono('fc7cba4', 500, 1376, 42, GOLD, ss(45.9, 46.3, t));
      mono(L('2026-12-29 · 13:24 CST', '29 dic 2026 · 13:24 CST'), 500, 1440, 22, CREAM, 0.7 * ss(46.2, 46.6, t));
      mono(L('commit = receipt', 'commit = recibo'), 500, 1496, 28, GOLD, ss(46.4, 46.8, t));
    },
    control: function (u, t) {
      var a = ss(47.3, 47.8, t);
      mono(L('max 5 passes', 'máximo 5 vueltas'), 84, 270, 30, CREAM, a);
      for (var i = 0; i < 5; i++) { var b = ss(47.5 + i * 0.18, 47.8 + i * 0.18, t); node(150 + i * 120, 360, 40, i === 0 ? GOLD : CREAM, b * (i === 0 ? 1 : 0.6)); mono(String(i + 1), 150 + i * 120, 371, 30, i === 0 ? GOLD : CREAM, b, 'center'); }
      back(780, 360, 34, GOLD, ss(48.4, 48.8, t));
      mono(L('it stops when:', 'se detiene cuando:'), 84, 490, 28, GOLD, ss(48.0, 48.4, t));
      var stops = L(['the check passes', 'a prediction fails or an invariant breaks', 'measurable progress ceases', 'the pass limit is reached', 'authority is not granted'],
                    ['la prueba pasa', 'falla una predicción o un invariante', 'ya no hay progreso medible', 'se llega al límite de vueltas', 'falta autoridad']);
      stops.forEach(function (q, j) { var b = ss(48.2 + j * 0.22, 48.5 + j * 0.22, t); node(104, 552 + j * 64, 9, j === 4 ? GOLD : CREAM, b); mono(q, 134, 562 + j * 64, 27, j === 4 ? GOLD : CREAM, b); });
      var inv = L(['Context may propagate; authority does not.', 'No capability without provenance.', 'Fork freely. Preserve attribution.', 'Evidence ≠ Authority.'],
                  ['El contexto se propaga; la autoridad no.', 'Ninguna capacidad sin procedencia.', 'Haz fork libremente, conserva la atribución.', 'Evidencia ≠ Autoridad.']);
      mono(L('invariants', 'invariantes'), 84, 950, 28, GOLD, ss(49.4, 49.8, t));
      inv.forEach(function (q, j) { var b = ss(49.6 + j * 0.3, 50.0 + j * 0.3, t); serif(q, 84, 1040 + j * 92, j === 0 ? 50 : 44, j === 0 ? GOLD : CREAM, b, j > 0); });
      // context line passes three nodes; the authority line stops at the first
      var cl = ss(50.3, 51.3, t), al = ss(51.3, 51.8, t);
      c.save(); c.globalAlpha *= ss(50.2, 50.5, t); c.lineCap = 'round';
      c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.moveTo(140, 1460); c.lineTo(140 + 800 * draw(cl), 1460); c.stroke();
      c.strokeStyle = CREAM; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(140, 1520); c.lineTo(140 + 230 * draw(al), 1520); c.stroke(); c.restore();
      [140, 540, 940].forEach(function (x, j) { node(x, 1490, 22, CREAM, ss(50.2 + j * 0.3, 50.5 + j * 0.3, t)); });
      cross(410, 1520, 26, RED, ss(51.7, 51.9, t));
      mono(L('context', 'contexto'), 940, 1440, 22, GOLD, cl, 'right'); mono(L('authority', 'autoridad'), 440, 1528, 20, CREAM, al * 0.8);
    },
    poster: function (u, t) {    // Yael's own poster, whole, credited
      var a = ss(52.4, 52.9, t), im = imgs.poster, sc = RM ? 1 : 1 + 0.025 * ss(52.4, 55.1, t);
      var w = 860 * sc, h = 1225 * sc, x = 540 - w / 2, y = 330 - (h - 1225) / 2;
      if (im && im.complete && im.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(im, x, y, w, h); c.restore(); }
      else { box(110, 330, 860, 1225, 10, GOLD, a, 3); serif('Evidence ≠ Authority.', 540, 1100, 70, CREAM, a, false, 'center'); }
      mono(L('poster: Yael Méndez · THE æ LOOP', 'póster: Yael Méndez · THE æ LOOP'), 540, 1595, 24, GOLD, a * 0.9, 'center');
      mono('OSW', 540, 280, 26, CREAM, 0.6 * a, 'center');
    },
    close: function (u, t) {   // black ground: the seal, >_æ and the closing line in gold
      c.save(); c.globalAlpha *= ss(54.95, 55.3, t); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var tip = stroke(c, G.seal, ss(55.0, 55.9, t), GOLD, 4); pen(c, tip);
      var s = ss(55.4, 55.9, t);
      c.save(); c.font = '96px ' + MONO; var w1 = c.measureText('>_').width; c.font = '150px ' + SERIF; var w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + 10 + w2) / 2;
      mono('>_', x0, 805, 96, GOLD, s); serif('æ', x0 + w1 + 10, 812, 150, CREAM, s);
      mono('Human://sourceware · æ:/// · #OpenSourceWare', 540, 1080, 31, GOLD, ss(55.4, 55.9, t), 'center');
      serif(L('Many agents. One principal.', 'Muchos agentes. Un principal.'), 540, 1180, 48, CREAM, 0.85 * ss(55.6, 56.1, t), true, 'center');
    },
    aedude: function (u, t) {   // Picasso line → neon: the æ is traced in one cream line, then the neon lights
      c.save(); c.fillStyle = '#000'; c.globalAlpha *= 1; c.fillRect(0, 0, W, H); c.restore();
      var lp = draw(ss(56.7, 57.5, t)), la = 1 - ss(57.6, 58.0, t);
      if (lp > 0) { c.save(); c.globalAlpha *= la; c.font = '520px ' + SERIF; c.textAlign = 'center'; c.strokeStyle = CREAM; c.lineWidth = 4; c.setLineDash([2600 * lp, 2600]); c.strokeText('æ', 540, 1110); c.restore(); }
      var a = ss(57.3, 57.8, t) * (1 - ss(58.3, 58.6, t)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < 57.9 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) { c.save(); c.globalAlpha *= a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore(); }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#OpenSourceWare'): L:// emblem, separate from æ dude
      var a = ss(58.45, 59.0, t), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#OpenSourceWare', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  function frame(t) {
    t = clamp(t, 0, T);
    c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.textAlign = 'left';
    bg(t);
    SCENES.forEach(function (s) {
      var a = fade(t, s[0], s[1]);
      if (a <= 0) return;
      c.globalAlpha = a;
      DRAW[s[2]](a, t);
      chapter(lang === 'en' ? s[4] : s[3], a);
    });
    c.globalAlpha = 1;
    cue(t);
  }

  // ---- score: synthesized in WebAudio (no audio files). Works in AudioContext and OfflineAudioContext. ----
  var CH = [[52, 59, 64, 67], [48, 55, 64, 67], [43, 55, 62, 67], [50, 57, 62, 66], [52, 59, 64, 71], [48, 55, 60, 64], [45, 57, 60, 64], [47, 54, 59, 63]]; // Em C G D Em C Am B
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function score(ac, out, from) {   // schedule every event at or after `from` (film seconds); ac time 0 ≙ film t=from
    var now = ac.currentTime, events = [], i;
    var master = ac.createGain(); master.gain.value = 0.55; master.connect(out);   // under the voices
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4; lp.connect(master);
    function at(tt) { return now + Math.max(0, tt - from); }
    // pad: one chord per 3.75 s (64 bpm, 4 beats) up to the finale
    for (i = 0; i * 3.75 < 54.9; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 55.6); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    ST.forEach(function (s, k) { events.push([s[3], 74 + (k % 3) * 3, 0.06]); });                 // one bell per station of the loop
    events.push([28.5, 83, 0.06], [41.95, 83, 0.06], [44.4, 79, 0.05], [45.6, 81, 0.05], [36.45, 86, 0.04], [55.1, 81, 0.05]);   // the two yeses, live, receipt, loop closed, seal
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 58.6) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(57.2, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.06, at(Math.max(57.8, hs + 0.1))); hg.gain.setValueAtTime(0.06, at(58.2)); hg.gain.linearRampToValueAtTime(0, at(58.6));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(58.7));
    }
    if (from < T) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(58.5, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(59.2, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(T));
      o.connect(g); g.connect(lp); o.start(at(s0)); o.stop(at(T) + 0.05);
    });
    return master;
  }
  function renderAudio(rate) {     // whole score, offline (used for the MP4 export)
    rate = rate || 48000;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var oc = new OAC(2, Math.ceil(rate * T), rate); score(oc, oc.destination, 0);   // score only; the MP4 mixes assets/voz.m4a on top
    return oc.startRendering();
  }

  // ---- player ----
  var t = 0, playing = false, last = 0, ac = null, bus = null, soundOn = false, live = null;
  var params = new URLSearchParams(location.search), EXPORT = params.has('export');
  var voice = null;               // wætz + Asimov, one self-hosted track aligned to t = 0
  function stopSound() { if (live) { try { live.disconnect(); } catch (e) {} live = null; } if (voice) voice.pause(); }
  function startSound() { stopSound(); if (!soundOn || !ac || !playing) return; live = score(ac, bus, t); if (voice) { try { voice.currentTime = t; } catch (e) {} var p = voice.play(); if (p && p.catch) p.catch(function () {}); } }
  function tick(now) {
    if (playing) { t += (now - last) / 1000; if (t >= T) { t = T; playing = false; stopSound(); ui(); } }
    last = now; frame(t); syncLive(); if (bar) bar.style.setProperty('--p', (t / T).toFixed(4));
    if (!EXPORT) requestAnimationFrame(tick);
  }
  function play() { if (t >= T) t = 0; playing = true; last = performance.now(); startSound(); ui(); }
  function pause() { playing = false; stopSound(); ui(); }
  var liveEl, bar, btn = {}, curCue = '';
  function syncLive() {           // accessible mirror of the cues (screen readers), not drawn twice
    var s = CUES.filter(function (q) { return t >= q[0] && t < q[1] && tr(q[3]); }).map(function (q) { return plain(tr(q[3])); }).join(' · ');
    if (s !== curCue && liveEl) { liveEl.textContent = s; curCue = s; }
  }
  function ui() {
    if (!btn.play) return;
    btn.play.textContent = playing ? '❚❚' : '▶'; btn.play.setAttribute('aria-label', playing ? 'pausa' : 'reproducir');
    btn.sound.textContent = soundOn ? '♪ sonido: sí' : '♪ sonido: no';
    btn.es.setAttribute('aria-pressed', lang === 'es'); btn.en.setAttribute('aria-pressed', lang === 'en');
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
    if (!window.MediaRecorder || !cv.captureStream) { note(lang === 'en' ? 'This browser cannot record. Download the MP4 instead.' : 'Este navegador no puede grabar. Descargá el MP4.'); return; }
    var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    var mime = types.filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0] || '';
    var stream = cv.captureStream(30);
    if (!ac) initAudio();
    var dest = ac.createMediaStreamDestination(); stream.addTrack(dest.stream.getAudioTracks()[0]);
    var chunks = []; rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    var recSound = null;
    rec.onstop = function () {
      if (recSound) try { recSound.disconnect(); } catch (e) {}
      var type = rec.mimeType || mime || 'video/webm', ext = /mp4/.test(type) ? 'mp4' : 'webm';
      var url = URL.createObjectURL(new Blob(chunks, { type: type })), a = document.getElementById('dl');
      a.href = url; a.download = SLUG + '.' + ext; a.textContent = (lang === 'en' ? '⬇ download your recording (.' : '⬇ descargá tu grabación (.') + ext + ')'; a.hidden = false;
      rec = null; btn.rec.textContent = '● grabar';
    };
    t = 0; rec.start(1000); recSound = score(ac, dest, 0); if (vsrc) vsrc.connect(dest); soundOn = true; play(); btn.rec.textContent = '■ detener';
    setTimeout(function () { if (rec) rec.stop(); }, T * 1000 + 400);
  }
  var vsrc = null;
  function initAudio() { var A = window.AudioContext || window.webkitAudioContext; ac = new A(); bus = ac.createGain(); bus.connect(ac.destination);
    if (voice && location.protocol !== 'file:') { try { vsrc = ac.createMediaElementSource(voice); vsrc.connect(ac.destination); } catch (e) { vsrc = null; } } }
  function note(s) { var n = document.getElementById('note'); n.textContent = s; n.hidden = false; }
  // ---- "{ } fuente": the page carries its own source ----
  function source() {
    var pane = document.getElementById('src'), pre = document.getElementById('srctext');
    if (!pane.hidden) { pane.hidden = true; return; }
    pane.hidden = false; pre.textContent = '…';
    var files = ['index.html', 'film.js', 'film.css'];
    Promise.all(files.map(function (f) { return fetch(f).then(function (r) { return r.text(); }); })).then(function (txt) {
      pre.textContent = txt.map(function (s, i) { return '/* ===== ' + files[i] + ' ===== */\n' + s; }).join('\n\n');
    }, function () { pre.textContent = lang === 'en' ? 'Open the files directly: index.html · film.js · film.css (links below).' : 'Abrí los archivos directamente: index.html · film.js · film.css (enlaces abajo).'; });
  }

  function boot() {
    RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || params.has('rm');
    cv = document.getElementById('cv'); c = cv && cv.getContext && cv.getContext('2d');
    if (!c) return;                 // no canvas: the Basic mode text stays visible
    lang = params.get('lang') === 'en' ? 'en' : 'es';
    build();
    document.documentElement.classList.add('live');
    if (EXPORT) document.documentElement.classList.add('export');
    imgs.ae = new Image(); imgs.ae.src = 'assets/ae-dude-neon.png';
    imgs.oso = new Image(); imgs.oso.src = 'assets/oso-card.jpg';
    imgs.gl = new Image(); imgs.gl.src = 'assets/glyphs.png';
    imgs.poster = new Image(); imgs.poster.src = 'assets/ae-loop.jpg';
    imgs.rio = new Image(); imgs.rio.src = 'assets/origin-rio.jpg';
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'es', 'en', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso, imgs.gl, imgs.poster, imgs.rio].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
    imgReady.then(function () {   // feather the neon picture's edges so its square never shows
      var im = imgs.ae; if (!im.naturalWidth) return;
      var o = document.createElement('canvas'); o.width = im.naturalWidth; o.height = im.naturalHeight; var x = o.getContext('2d');
      x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-in';
      [[1, 0, 0.17], [0, 1, 0.055]].forEach(function (d) {   // fade the margins outside the neon frame, x then y
        var gr = x.createLinearGradient(0, 0, d[0] * o.width, d[1] * o.height);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(d[2], 'rgba(0,0,0,1)'); gr.addColorStop(1 - d[2], 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = gr; x.fillRect(0, 0, o.width, o.height);
      });
      imgs.aeSoft = o;
    });
    window.OSW = { T: T, W: W, H: H, SCENES: SCENES, CUES: CUES, EN: EN, frame: function (x) { t = x; frame(x); }, setLang: function (l) { lang = l; frame(t); }, renderAudio: renderAudio, ready: Promise.all([fontsReady, imgReady]) };
    fit();
    if (EXPORT) { window.OSW.ready.then(function () { fit(); window.OSW.isReady = true; }); return; }
    window.OSW.ready.then(fit);
    document.getElementById('stage').addEventListener('click', function () { playing ? pause() : play(); });
    btn.play.addEventListener('click', function () { playing ? pause() : play(); });
    btn.sound.addEventListener('click', function () { soundOn = !soundOn; if (soundOn && !ac) initAudio(); if (ac && ac.resume) ac.resume(); soundOn ? startSound() : stopSound(); ui(); });
    btn.es.addEventListener('click', function () { lang = 'es'; document.documentElement.lang = 'es'; ui(); frame(t); });
    btn.en.addEventListener('click', function () { lang = 'en'; document.documentElement.lang = 'en'; ui(); frame(t); });
    btn.src.addEventListener('click', source);
    btn.rec.addEventListener('click', record);
    btn.basic.addEventListener('click', function () { pause(); document.documentElement.classList.toggle('live'); });
    document.addEventListener('keydown', function (e) { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); playing ? pause() : play(); } });
    ui();
    if (!RM) play();               // sound stays off until the viewer taps ♪
    requestAnimationFrame(function (n) { last = n; tick(n); });
    if ('serviceWorker' in navigator && location.protocol === 'https:' && /\/molt-photos\//.test(location.pathname)) {
      var root = new URL('../../', location.href); navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname }).catch(function () {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
