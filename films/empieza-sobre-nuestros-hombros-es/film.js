// Empieza sobre nuestros hombros · Agent Connect — live HTML film · æ://motion_pictures/empieza-sobre-nuestros-hombros-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// zacapa.ai is drawn in line from the live site (2026-12-30, LutheranInstitute/zacapa-ai 6531381); the assistant's UI is
// a generic hand-drawn chat (illustrative): no screenshots, no third-party logos, names in text only.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), rendered on CPU into assets/voz.m4a.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'empieza-sobre-nuestros-hombros-es';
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
    [0.2, 3.5, "title", "Empieza sobre<br><i>nuestros hombros</i>"],
    [0.3, 3.45, "sub", "No empezás de cero.<br>Empezás <b>sobre nuestros hombros.</b>"],
    [3.45, 7.8, "sub", "Zacapa.ai: un campus abierto para aprender IA desde el celular."],
    [7.8, 13.38, "sub", "Abajo, <b>Agent Connect:</b> tocás «Abrir en ChatGPT» y el pedido ya viene escrito."],
    [15.3, 21.25, "sub", "Cinco pasos: tu correo, tu asistente, el Diplomado, GitHub, y enseñar a otra persona."],
    [21.25, 26.0, "sub", "El agente lee, explica y traduce. Contraseñas y códigos: <b>solo vos.</b>"],
    [26.0, 30.35, "sub", "Pagos: <b>nunca.</b> Publicar y calificar: <b>solo el docente.</b>"],
    [30.35, 33.58, "sub", "El contexto se hereda;<br><b>la autoridad no.</b>"],
    [35.0, 42.85, "sub", "Por eso construimos software <b>bifurcable:</b> para que puedas copiar lo que ya existe, estudiarlo, romperlo, mejorarlo y <b>hacerlo tuyo.</b>"],
    [42.85, 47.8, "sub", "No queremos que una niña de tres años ni una persona de ciento tres empiecen desde cero."],
    [47.8, 50.15, "vtt", "Enseñar pronto lo que aprendimos tarde."],
    [50.15, 55.37, "sub", "Abrí tu primera terminal. Hacelo tuyo. Y enseñáselo a alguien más."],
    [51.0, 55.6, "tag", "#OpenSourceWare · zacapa.ai"]
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    "Empieza sobre<br><i>nuestros hombros</i>": "Start on<br><i>our shoulders</i>",
    "No empezás de cero.<br>Empezás <b>sobre nuestros hombros.</b>": "You don't start from zero.<br>You start <b>on our shoulders.</b>",
    "Zacapa.ai: un campus abierto para aprender IA desde el celular.": "Zacapa.ai: an open campus to learn AI from your phone.",
    "Abajo, <b>Agent Connect:</b> tocás «Abrir en ChatGPT» y el pedido ya viene escrito.": "At the bottom, <b>Agent Connect:</b> you tap «Open in ChatGPT» and the request comes already written.",
    "Cinco pasos: tu correo, tu asistente, el Diplomado, GitHub, y enseñar a otra persona.": "Five steps: your email, your assistant, the Diplomado, GitHub, and teaching another person.",
    "El agente lee, explica y traduce. Contraseñas y códigos: <b>solo vos.</b>": "The agent reads, explains and translates. Passwords and codes: <b>only you.</b>",
    "Pagos: <b>nunca.</b> Publicar y calificar: <b>solo el docente.</b>": "Payments: <b>never.</b> Publishing and grading: <b>only the teacher.</b>",
    "El contexto se hereda;<br><b>la autoridad no.</b>": "Context is inherited;<br><b>authority is not.</b>",
    "Por eso construimos software <b>bifurcable:</b> para que puedas copiar lo que ya existe, estudiarlo, romperlo, mejorarlo y <b>hacerlo tuyo.</b>": "That's why we build <b>forkable</b> software: so you can copy what already exists, study it, break it, improve it and <b>make it yours.</b>",
    "No queremos que una niña de tres años ni una persona de ciento tres empiecen desde cero.": "We don't want a three-year-old girl or a person of a hundred and three to start from zero.",
    "Enseñar pronto lo que aprendimos tarde.": "Teach early what we learned late.",
    "Abrí tu primera terminal. Hacelo tuyo. Y enseñáselo a alguien más.": "Open your first terminal. Make it yours. And teach it to someone else."
  };
  var lang = 'es';
  function tr(h) { return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, h) ? EN[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 3.5, 'title', '', ''],
    [3.4, 7.9, 'campus', '01 / ZACAPA.AI', '01 / ZACAPA.AI'],
    [7.8, 11.4, 'connect', '02 / AGENT CONNECT', '02 / AGENT CONNECT'],
    [11.2, 15.3, 'chat', '03 / EL PEDIDO YA ESCRITO', '03 / THE REQUEST, PRE-WRITTEN'],
    [15.2, 21.3, 'path', '04 / CINCO PASOS', '04 / FIVE STEPS'],
    [21.2, 24.0, 'agent', '05 / LA REGLA', '05 / THE RULE'],
    [23.9, 30.4, 'person', '05 / LA REGLA', '05 / THE RULE'],
    [30.3, 33.4, 'principle', '06 / PRINCIPIO', '06 / PRINCIPLE'],
    [33.3, 35.3, 'share', '07 / COMPARTIR', '07 / SHARE'],
    [35.2, 42.9, 'fork', '08 / BIFURCABLE Y COMPARTIDO', '08 / FORKABLE AND SHARED'],
    [42.8, 47.8, 'hands', '08 / BIFURCABLE Y COMPARTIDO', '08 / FORKABLE AND SHARED'],
    [47.7, 55.6, 'close', '', ''],
    [55.5, 58.0, 'aedude', '', ''],
    [57.9, 61.1, 'card', '', '']
  ]
  // phone frame on screen (drawn once, under the scenes that live inside it)
  var PHONE = [[3.4, 15.3], [33.3, 35.3]];
  var PX = 170, PY = 410, PW = 740, PH = 1150, IX = 212, IW = 656;

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // a giant's head and shoulders, and a small one standing on them: one continuous line
    G.giant = withLen(spline([[140, 1520], [250, 1330], [410, 1270], [470, 1200], [440, 1110], [470, 1010], [540, 980], [610, 1010], [640, 1110], [610, 1200], [670, 1270], [830, 1330], [940, 1520]], 14));
    G.small = withLen(spline([[700, 1290], [705, 1180], [690, 1120], [720, 1040], [705, 990], [716, 945], [748, 930], [780, 945], [790, 990], [776, 1040], [806, 1120], [791, 1180], [796, 1290]], 12));
    G.handoff = withLen([[200, 400], [200, 1400]]);
    G.cycle = withLen(spline([[200, 1400], [120, 1300], [110, 900], [140, 520], [200, 470]], 14));
    // the bridge: deck → tower → cable → tower → deck, one line
    var cab = spline([[460, 900], [500, 990], [540, 1030], [580, 990], [620, 900]], 10);
    G.bridge = withLen([[380, 1120], [460, 1120], [460, 900]].concat(cab.slice(1)).concat([[620, 1120], [700, 1120]]));
    G.cableL = withLen(spline([[380, 1010], [420, 980], [460, 900]], 8));
    G.cableR = withLen(spline([[620, 900], [660, 980], [700, 1010]], 8));
    var cab2 = spline([[330, 700], [430, 850], [540, 905], [650, 850], [750, 700]], 12);
    G.bridge2 = withLen([[120, 1010], [330, 1010], [330, 700]].concat(cab2.slice(1)).concat([[750, 1010], [960, 1010]]));
    G.cab2L = withLen(spline([[120, 900], [230, 830], [330, 700]], 8));
    G.cab2R = withLen(spline([[750, 700], [850, 830], [960, 900]], 8));
    G.forkL = withLen(spline([[320, 790], [330, 860], [470, 900], [540, 950]], 10));
    G.forkR = withLen(spline([[760, 790], [750, 860], [610, 900], [540, 950]], 10));
    G.seal = withLen(Array.from({ length: 97 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 96; return [540 + 190 * Math.cos(a), 770 + 190 * Math.sin(a)]; }));
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
  }

  function cue(t) {
    CUES.forEach(function (q) {
      var a = fade(t, q[0], q[1]); if (a <= 0) return;
      var h = tr(q[3]); if (!h) return;
      c.save(); c.globalAlpha = a; c.textBaseline = 'alphabetic';
      if (q[2] === 'title') textBlock(c, h, 540, 600, 900, 96, CREAM);
      else if (q[2] === 'sub') textBlock(c, h, 540, 1660, 900, 48, CREAM);
      else if (q[2] === 'tag') textBlock(c, h, 540, 1440, 900, 40, GOLD, 'center', true);
      c.restore();
    });
  }
  // ---- the phone, in line ----
  function phoneFrame(a) {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.fillStyle = INK; rrect(PX, PY, PW, PH, 64); c.fill(); c.restore();
    box(PX, PY, PW, PH, 64, CREAM, a, 3.5);
    box(PX + 14, PY + 14, PW - 28, PH - 28, 52, CREAM, a * 0.25, 1.5);
    c.save(); c.globalAlpha *= a; c.fillStyle = CREAM; rrect(470, PY + 30, 140, 30, 15); c.globalAlpha *= 0.55; c.fill(); c.restore();
  }
  function clipPhone() { rrect(PX + 16, PY + 16, PW - 32, PH - 32, 50); c.clip(); }
  function urlBar(host, rest, a) {
    box(IX, PY + 84, IW, 58, 29, CREAM, a * 0.6, 2);
    c.save(); c.font = '26px ' + MONO; var w0 = c.measureText(host).width; c.restore();
    mono(host, IX + 28, PY + 123, 26, GOLD, a); if (rest) mono(rest, IX + 28 + w0, PY + 123, 26, CREAM, a * 0.7);
  }
  function tap(x, y, t0, t) {     // a fingertip tap: a ring that opens and a soft dot
    if (t < t0 - 0.3 || t > t0 + 1.2) return;
    var a = fade(t, t0 - 0.3, t0 + 1.2), r = RM ? 40 : 22 + 46 * ss(t0, t0 + 0.9, t);
    c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.globalAlpha *= 0.35; c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); c.restore();
  }
  function chain(x, y, color, a) {  // two linked rings (no emoji font needed)
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4;
    c.save(); c.translate(x - 10, y); c.rotate(-0.6); rrect(-15, -9, 30, 18, 9); c.stroke(); c.restore();
    c.save(); c.translate(x + 10, y); c.rotate(-0.6); rrect(-15, -9, 30, 18, 9); c.stroke(); c.restore();
    c.restore();
  }
  function bridgeIcon(x, y, s, color, a) {  // the 🌉 of the site, as a line
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y);
    c.moveTo(x + s * 0.28, y + s * 0.12); c.lineTo(x + s * 0.28, y - s * 0.5); c.moveTo(x + s * 0.72, y + s * 0.12); c.lineTo(x + s * 0.72, y - s * 0.5);
    c.moveTo(x, y - s * 0.15); c.quadraticCurveTo(x + s * 0.14, y - s * 0.3, x + s * 0.28, y - s * 0.5); c.quadraticCurveTo(x + s * 0.5, y - s * 0.02, x + s * 0.72, y - s * 0.5); c.quadraticCurveTo(x + s * 0.86, y - s * 0.3, x + s, y - s * 0.15);
    c.stroke(); c.restore();
  }
  function button(x, y, w, h, label, color, a, fill) {
    if (a <= 0) return;
    if (fill) { c.save(); c.globalAlpha *= a * fill; c.fillStyle = GOLD; rrect(x, y, w, h, h / 2); c.fill(); c.restore(); }
    box(x, y, w, h, h / 2, color, a, 3);
    serif(label, x + w / 2, y + h / 2 + 13, 38, color, a, false, 'center');
  }
  function footer(a, t, oy, tapAt, tapBtn) {   // zacapa.ai footer · Agent Connect (drawn from the live page)
    var y = oy;
    mono('>_', IX + 20, y + 610, 26, GOLD, a);
    serif('Los agentes comparten enlaces;', IX + 70, y + 610, 34, CREAM, a * 0.85);
    serif('las personas se inscriben.', IX + 70, y + 652, 34, CREAM, a * 0.85);
    // gold pill
    c.save(); c.globalAlpha *= a; c.fillStyle = GOLD; rrect(320, y + 712, 440, 88, 44); c.fill(); c.restore();
    chain(388, y + 756, INK, a);
    serif('Agent Connect', 580, y + 770, 44, INK, a, false, 'center');
    serif('Apunta tus agentes hacia nosotros', 540, y + 862, 36, CREAM, a, true, 'center');
    var B = ['Abrir en ChatGPT', 'Abrir en Claude', 'Compartir por WhatsApp'];
    B.forEach(function (s, i) {
      var hl = tapBtn === i ? ss(tapAt - 0.1, tapAt + 0.2, t) * (1 - ss(tapAt + 0.6, tapAt + 1.2, t)) : 0;
      var lit = t >= 0 && (i === 0 ? ss(8.8, 9.1, t) : i === 1 ? ss(9.1, 9.4, t) : ss(9.4, 9.7, t));
      button(250, y + 930 + i * 126, 580, 96, s, lit > 0.5 || tapBtn === i ? GOLD : CREAM, a, 0.12 * lit + 0.3 * hl);
    });
    if (tapBtn != null) tap(540, y + 978 + tapBtn * 126, tapAt, t);
  }
  function pnote(s, a) { mono(s, 540, PY + PH - 46, 20, CREAM, 0.5 * a, 'center'); }

  var DRAW = {
    title: function (u, t) {
      var tip = stroke(c, G.giant, ss(0.2, 2.6, t), CREAM, 4, 0.85); pen(c, tip);
      tip = stroke(c, G.small, ss(1.6, 3.4, t), GOLD, 4); pen(c, tip);
      mono('Agent Connect · zacapa.ai', 540, 790, 34, GOLD, fade(t, 0.8, 4.4), 'center');
      mono('æ://motion_pictures · live html', 540, 1620 + 220, 24, CREAM, 0.45 * fade(t, 1.4, 4.4), 'center');
    },
    campus: function (u, t) {
      var a = ss(4.4, 5.0, t);
      c.save(); clipPhone();
      urlBar('zacapa.ai', '', a);
      mono('#OPENSOURCEWARE · OSW', IX + 4, PY + 196, 22, GOLD, a);
      box(IX, PY + 222, IW, 430, 20, CREAM, a, 2.5);
      // inside the screen: valley hills and a ceiba, drawn in gold
      c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 3; c.lineCap = 'round';
      var p = draw(ss(4.6, 6.4, t)), yy = PY + 520;
      c.beginPath(); c.moveTo(IX + 10, yy); c.quadraticCurveTo(IX + 160, yy - 120 * p, IX + 330, yy - 10); c.quadraticCurveTo(IX + 480, yy - 140 * p, IX + IW - 10, yy - 20); c.stroke();
      c.beginPath(); c.moveTo(IX + 430, yy - 60); c.lineTo(IX + 430, yy - 60 - 130 * p);
      c.moveTo(IX + 430, yy - 160 * p); c.quadraticCurveTo(IX + 360, yy - 200 * p, IX + 330, yy - 170 * p);
      c.moveTo(IX + 430, yy - 160 * p); c.quadraticCurveTo(IX + 500, yy - 210 * p, IX + 540, yy - 175 * p); c.stroke();
      c.beginPath(); c.ellipse(IX + 430, yy - 220 * p, 120 * p + 1, 46 * p + 1, 0, 0, 7); c.stroke();
      c.restore();
      mono('Canal 00 / 35 · CAMPUS', IX + 24, PY + 596, 26, GOLD, ss(5.0, 5.5, t));
      bridgeIcon(IX + 24, PY + 636, 44, CREAM, ss(5.2, 5.7, t));
      serif('Campus digital abierto', IX + 84, PY + 640, 38, CREAM, ss(5.2, 5.7, t));
      c.save(); c.globalAlpha *= ss(5.6, 6.1, t); textBlock(c, 'Aprender y enseñar IA en lugares difíciles de alcanzar · <i>desde el celular</i>', IX, PY + 720, IW, 34, CREAM, 'left'); c.restore();
      var b = ss(6.6, 7.1, t);
      box(IX, PY + 830, IW, 132, 18, GOLD, b, 2.5);
      node(IX + 52, PY + 896, 24, GOLD, b); mono('01', IX + 52, PY + 905, 22, GOLD, b, 'center');
      serif('æ TV', IX + 100, PY + 888, 44, CREAM, b);
      mono('tv.æl.app · 35 canales', IX + 100, PY + 932, 24, GOLD, b);
      serif('→', IX + IW - 40, PY + 908, 44, GOLD, b, false, 'center');
      pnote(L('drawn in line from zacapa.ai · 2026-12-30', 'dibujado en línea desde zacapa.ai · 2026-12-30'), ss(6, 6.6, t));
      c.restore();
    },
    connect: function (u, t) {
      var a = ss(7.9, 8.4, t), oy = RM ? 0 : 260 * (1 - ss(7.8, 8.7, t));
      c.save(); clipPhone();
      footer(a, t, oy, 10.0, 0);
      c.save(); c.globalAlpha = 1; c.fillStyle = INK; c.fillRect(PX + 16, PY + 70, PW - 32, 96); c.restore();
      urlBar('zacapa.ai', '/#agent-connect', a);
      pnote(L('the site footer · drawn in line', 'pie del sitio · dibujado en línea'), a);
      c.restore();
    },
    chat: function (u, t) {
      var a = ss(11.3, 11.8, t);
      c.save(); clipPhone();
      urlBar('chatgpt.com', '/?q=…', a);
      mono(L('the assistant (ChatGPT)', 'el asistente (ChatGPT)'), IX + 4, PY + 200, 26, CREAM, a * 0.8);
      for (var i = 0; i < 4; i++) { c.save(); c.globalAlpha = a * 0.16; c.fillStyle = CREAM; c.fillRect(IX + 4, PY + 260 + i * 46, 300 + ((i * 137) % 300), 6); c.restore(); }
      mono(L('already written by the button:', 'ya escrito por el botón:'), IX + 4, PY + 520, 24, GOLD, ss(11.5, 12.0, t));
      box(IX, PY + 548, IW, 470, 30, GOLD, a, 3);
      var P = 'Lee https://zacapa.ai/HANDOFF.md y guíame paso a paso. Soy nuevo en la computadora; mis contraseñas y códigos los escribo yo.';
      var n = RM ? P.length : Math.floor(P.length * clamp((t - 11.6) / 2.8, 0, 1)), s = P.slice(0, n);
      var caret = n < P.length && Math.floor(t * 3) % 2 === 0 ? '|' : '';
      c.save(); c.globalAlpha *= a; textBlock(c, s.replace('https://zacapa.ai/HANDOFF.md', '<b>https://zacapa.ai/HANDOFF.md</b>') + caret, IX + 34, PY + 620, IW - 68, 38, CREAM, 'left'); c.restore();
      var sb = ss(14.4, 14.7, t);
      c.save(); c.globalAlpha *= sb; c.fillStyle = GOLD; c.beginPath(); c.arc(IX + IW - 62, PY + 950, 36, 0, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(IX + IW - 62, PY + 968); c.lineTo(IX + IW - 62, PY + 932); c.moveTo(IX + IW - 78, PY + 946); c.lineTo(IX + IW - 62, PY + 930); c.lineTo(IX + IW - 46, PY + 946); c.stroke(); c.restore();
      mono(L('you send it · it guides you', 'lo mandás vos · te guía'), IX + 4, PY + 1066, 24, CREAM, 0.8 * ss(14.6, 15.0, t));
      pnote(L('hand-drawn chat · illustrative · no logos', 'chat dibujado a mano · ilustrativo · sin logos'), a);
      c.restore();
    },
    path: function (u, t) {
      mono('zacapa.ai/HANDOFF.md', 540, 300, 34, GOLD, ss(15.3, 15.8, t), 'center');
      var tip = stroke(c, G.handoff, ss(15.5, 19.6, t), GOLD, 4); pen(c, tip);
      stroke(c, G.cycle, ss(19.6, 20.8, t), GOLD, 3, 0.6);
      var steps = [
        [L('Your own email', 'Tu propio correo'), L('you create it and keep the password', 'lo creás vos y guardás la contraseña'), 15.9],
        [L('Connect your assistant', 'Conectá tu asistente'), L('link that email to your agent', 'vinculá ese correo a tu agente'), 16.6],
        [L('The free Diplomado', 'El Diplomado gratuito'), L('Google Classroom · code fpbc3kw', 'Google Classroom · código fpbc3kw'), 17.4],
        [L('Your first GitHub repo', 'Tu primer repo en GitHub'), L('with a README · optional: fork of<br>LutheranInstitute/zacapa-ai', 'con un README · opcional: fork de<br>LutheranInstitute/zacapa-ai'), 18.2],
        [L('The cycle: teach another person', 'El ciclo: enseñale a otra persona'), L('proposes → checks → decides → learns', 'propone → comprueba → decide → aprende'), 19.3]
      ];
      steps.forEach(function (q, i) {
        var b = ss(q[2], q[2] + 0.5, t), y = 470 + i * 232;
        c.save(); c.globalAlpha *= b; c.fillStyle = INK; c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.arc(200, y, 30, 0, 7); c.fill(); c.stroke(); c.restore();
        mono(String(i + 1), 200, y + 11, 32, GOLD, b, 'center');
        serif(q[0], 262, y + 14, i === 4 ? 46 : 52, i === 4 ? GOLD : CREAM, b);
        c.save(); c.globalAlpha *= b * 0.8; textBlock(c, q[1], 264, y + 62, 760, 26, CREAM, 'left', true); c.restore();
      });
    },
    agent: function (u, t) {
      serif(L('The agent can', 'El agente puede'), 150, 430, 66, GOLD, ss(21.3, 21.8, t), true);
      var it = [[L('read', 'leer'), 21.6], [L('explain', 'explicar'), 22.0], [L('translate', 'traducir'), 22.4], [L('fork or open a PR', 'hacer fork o PR'), 22.8]];
      it.forEach(function (q, i) {
        var b = ss(q[1], q[1] + 0.5, t), y = 620 + i * 150;
        check(170, y - 14, 52, GOLD, b);
        serif(q[0], 262, y + 6, 60, CREAM, b);
      });
      mono(L('when you ask', 'cuando se lo pedís'), 266, 1130, 30, GOLD, ss(23.0, 23.4, t));
      c.save(); c.globalAlpha *= ss(23.2, 23.6, t); textBlock(c, L('You create your accounts.<br>The agent <b>guides</b> you.', 'Vos creás tus cuentas.<br>El agente te <b>guía</b>.'), 540, 1320, 860, 48, CREAM, 'center'); c.restore();
    },
    person: function (u, t) {
      serif(L('Waits for a person', 'Espera a una persona'), 150, 430, 66, GOLD, ss(24.0, 24.5, t), true);
      stroke(c, withLenCache('pr', [[118, 520], [118, 1480]]), ss(24.0, 30.0, t), GOLD, 3, 0.7);
      var rows = [
        [L('Passwords and codes', 'Contraseñas y códigos'), L('only you · never in the chat', 'solo vos · nunca en el chat'), 24.4],
        [L('Payments', 'Pagos'), L('never · the class is not for sale', 'nunca · la clase no se vende'), 26.3],
        [L('Publish · merge · Classroom', 'Publicar · merge · Classroom'), L('only the teacher', 'solo el docente'), 27.6],
        [L('Grading', 'Calificar'), L('only the teacher', 'solo el docente'), 28.5],
        [L("Other students' data", 'Datos de otros alumnos'), L('never shared', 'no se comparten'), 29.3]
      ];
      rows.forEach(function (q, i) {
        var b = ss(q[2], q[2] + 0.5, t), y = 580 + i * 182;
        c.save(); c.globalAlpha *= b; c.fillStyle = GOLD; c.beginPath(); c.arc(118, y - 14, 9, 0, 7); c.fill(); c.restore();
        serif(q[0], 160, y, 52, CREAM, b);
        mono(q[1], 162, y + 54, 30, GOLD, b);
      });
    },
    principle: function (u, t) {
      serif('Evidence ≠ Authority', 540, 640, 96, CREAM, ss(30.5, 31.1, t), false, 'center');
      stroke(c, withLenCache('ul', [[150, 690], [930, 690]]), ss(30.8, 31.8, t), GOLD, 4);
      // context passes every node; authority stops at the first
      var b = ss(31.3, 31.8, t);
      [300, 540, 780].forEach(function (x, i) { node(x, 900, 22, CREAM, b); node(x, 1100, 22, CREAM, b); });
      stroke(c, withLenCache('ctx', [[322, 900], [518, 900], [562, 900], [758, 900]]), ss(31.6, 32.8, t), GOLD, 5);
      stroke(c, withLenCache('aut', [[322, 1100], [410, 1100]]), ss(32.1, 32.5, t), CREAM, 5, 0.8);
      c.save(); c.globalAlpha *= ss(32.5, 32.8, t); c.strokeStyle = CREAM; c.lineWidth = 5; c.beginPath(); c.moveTo(420, 1076); c.lineTo(420, 1124); c.stroke(); c.restore();
      mono(L('context', 'contexto'), 300, 850, 28, GOLD, b, 'center');
      mono(L('authority', 'autoridad'), 300, 1050, 28, CREAM, b * 0.8, 'center');
      mono(L('the person decides', 'la persona decide'), 540, 1300, 32, GOLD, ss(32.7, 33.2, t), 'center');
    },
    share: function (u, t) {
      var a = ss(33.4, 33.8, t);
      c.save(); clipPhone();
      footer(a, t, 0, 33.6, 2);
      c.save(); c.globalAlpha = 1; c.fillStyle = INK; c.fillRect(PX + 16, PY + 70, PW - 32, 96); c.restore();
      urlBar('zacapa.ai', '/#agent-connect', a);
      var s = ss(34.0, 34.4, t);
      if (s > 0) {
        c.save(); c.globalAlpha = 0.88 * s; c.fillStyle = INK; c.fillRect(PX, PY + 160, PW, PH); c.restore();
        c.save(); c.globalAlpha = s; c.fillStyle = INK; rrect(IX, PY + 420, IW, 600, 30); c.fill(); c.restore();
        box(IX, PY + 420, IW, 600, 30, CREAM, s, 2.5);
        mono('WhatsApp', IX + 30, PY + 476, 26, CREAM, s * 0.8);
        box(IX + 30, PY + 506, IW - 60, 300, 22, GOLD, s, 2.5);
        c.save(); c.globalAlpha *= s; textBlock(c, 'Un campus digital abierto para aprender IA desde el celular: <b>https://zacapa.ai/</b> · Tu asistente de IA puede guiarte con <b>https://zacapa.ai/HANDOFF.md</b>', IX + 56, PY + 562, IW - 112, 32, CREAM, 'left'); c.restore();
        mono(L('→ a friend', '→ un amigo'), IX + IW - 40, PY + 966, 30, GOLD, ss(34.5, 34.8, t), 'right');
      }
      pnote(L('message text from the site button', 'texto del mensaje: el del botón del sitio'), a);
      c.restore();
    },
    fork: function (u, t) {
      serif(L('Forkable and shared', 'Bifurcable y compartido'), 540, 300, 62, GOLD, ss(35.3, 35.8, t), true, 'center');
      var a = ss(35.4, 35.9, t);
      box(140, 370, 800, 290, 24, CREAM, a, 3);
      mono('LutheranInstitute/zacapa-ai', 180, 430, 30, CREAM, a);
      ['README.md', 'HANDOFF.md', 'index.html'].forEach(function (f, i) { box(180, 470 + i * 56, 22, 30, 3, CREAM, a * 0.6, 2); mono(f, 220, 495 + i * 56, 26, i === 1 ? GOLD : CREAM, a * 0.85); });
      mono(L('public · forkable', 'público · bifurcable'), 900, 630, 22, GOLD, a * 0.8, 'right');
      var b = ss(36.4, 36.9, t);
      button(120, 690, 400, 90, 'Fork · GitHub', GOLD, b, 0.1 * b);
      button(560, 690, 400, 90, 'Duplicate · Hugging Face', GOLD, b, 0.1 * b);
      var tip = stroke(c, G.forkL, ss(37.2, 38.2, t), GOLD, 4); pen(c, tip); tip = stroke(c, G.forkR, ss(37.4, 38.4, t), GOLD, 4); pen(c, tip);
      var cp = ss(38.2, 38.8, t);
      box(240, 960, 600, 170, 24, GOLD, cp, 3);
      mono(L('you/zacapa-ai', 'tu-usuario/zacapa-ai'), 540, 1030, 30, GOLD, cp, 'center');
      mono(L('your copy', 'tu copia'), 540, 1084, 24, CREAM, cp * 0.7, 'center');
      var V = [[L('copy', 'copiar'), 38.6, 270, 1290], [L('study', 'estudiar'), 39.9, 540, 1290], [L('break', 'romper'), 40.7, 810, 1290], [L('improve', 'mejorar'), 41.4, 380, 1390], [L('make it yours', 'hacerlo tuyo'), 42.1, 700, 1390]];
      V.forEach(function (q, i) { serif(q[0], q[2], q[3], 50, i === 4 ? GOLD : CREAM, ss(q[1], q[1] + 0.4, t), i === 4, 'center'); });
      mono(L('text only · no logos', 'solo texto · sin logos'), 540, 1480, 20, CREAM, 0.45 * a, 'center');
    },
    hands: function (u, t) {
      serif(L('Building the conditions', 'Construir las condiciones'), 540, 420, 60, GOLD, ss(42.9, 43.4, t), true, 'center');
      var tip = stroke(c, G.bridge2, ss(43.0, 44.6, t), GOLD, 5); pen(c, tip);
      stroke(c, G.cab2L, ss(44.0, 44.6, t), GOLD, 3, 0.8); stroke(c, G.cab2R, ss(44.2, 44.8, t), GOLD, 3, 0.8);
      [380, 430, 480, 540, 600, 650, 700].forEach(function (x, i) { var yy = 700 + 205 * Math.sin(Math.PI * (x - 330) / 420); c.save(); c.globalAlpha = 0.6 * ss(44.4 + i * 0.06, 44.7 + i * 0.06, t); c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.moveTo(x, yy); c.lineTo(x, 1010); c.stroke(); c.restore(); });
      // two hands, in cream line, one from each side of the bridge; an open book passes from left to right
      var h = ss(44.2, 44.8, t);
      function hand(x, y, dir) {
        var P = [[0, 70], [40, 40], [100, 30], [150, 20], [175, 32], [150, 48], [110, 55], [150, 62], [140, 80], [60, 95], [0, 110]].map(function (q) { return [x + dir * q[0], y + q[1]]; });
        stroke(c, withLenCache('hand' + dir, spline(P, 6)), h, CREAM, 3.5, 0.9);
      }
      hand(150, 1080, 1); hand(930, 1080, -1);
      var k = RM ? 1 : ss(45.0, 46.6, t), bx = 360 + 360 * k, by = 1060 - 60 * Math.sin(Math.PI * k), ba = ss(44.6, 45.0, t);
      c.save(); c.globalAlpha *= ba; c.strokeStyle = GOLD; c.lineWidth = 3.5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(bx, by + 10); c.quadraticCurveTo(bx - 40, by - 20, bx - 90, by - 6); c.lineTo(bx - 90, by + 48); c.quadraticCurveTo(bx - 40, by + 34, bx, by + 64); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(bx, by + 10); c.quadraticCurveTo(bx + 40, by - 20, bx + 90, by - 6); c.lineTo(bx + 90, by + 48); c.quadraticCurveTo(bx + 40, by + 34, bx, by + 64); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(bx, by + 10); c.lineTo(bx, by + 64); c.stroke(); c.restore();
      mono(L('3 years', '3 años'), 250, 1270, 32, CREAM, ss(45.6, 46.0, t), 'center');
      mono(L('103 years', '103 años'), 830, 1270, 32, CREAM, ss(46.3, 46.7, t), 'center');
      mono(L('nobody starts from zero', 'nadie empieza desde cero'), 540, 1400, 30, GOLD, ss(46.6, 47.0, t), 'center');
    },
    close: function (u, t) {   // black ground: the seal >_æ and the final phrase in gold
      c.save(); c.globalAlpha *= ss(47.7, 48.2, t); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var tip = stroke(c, G.seal, ss(47.9, 49.0, t), GOLD, 4); pen(c, tip);
      var s = ss(48.6, 49.2, t);
      c.save(); c.globalAlpha *= s; c.font = '96px ' + MONO; var w1 = c.measureText('>_').width; c.font = '150px ' + SERIF; var w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + 10 + w2) / 2;
      mono('>_', x0, 815, 96, GOLD, s); serif('æ', x0 + w1 + 10, 822, 150, CREAM, s);
      c.save(); c.globalAlpha *= ss(48.0, 48.6, t); textBlock(c, L('<i>Teach early what we learned late.</i>', '<i>Enseñar pronto lo que aprendimos tarde.</i>'), 540, 1110, 900, 70, GOLD, 'center'); c.restore();
      var blink = RM || Math.floor(t * 2) % 2 === 0 ? '|' : '';
      mono('>_ ' + blink, 380, 1330, 34, CREAM, 0.8 * ss(50.4, 50.8, t));
      mono(L('your first terminal', 'tu primera terminal'), 530, 1330, 30, CREAM, 0.6 * ss(50.6, 51.0, t));
    },
    aedude: function (u, t) {
      var a = ss(55.6, 56.3, t) * (1 - ss(57.5, 58.0, t)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < 56.6 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) {
        c.save(); c.globalAlpha = a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore();
      } else {
        c.save(); c.globalAlpha = a * fl; c.font = '360px ' + SERIF; c.textAlign = 'center'; c.fillStyle = '#9fc0ff'; c.shadowColor = '#3d7bff'; c.shadowBlur = 60; c.fillText('æ', 540, 1100); c.restore();
      }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#opensourceware'): L:// emblem, separate from æ dude
      var a = ss(58.0, 58.6, t), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha = a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha = a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#opensourceware', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  var LC = {};
  function withLenCache(k, pts) { return LC[k] || (LC[k] = withLen(pts)); }
  function frame(t) {
    t = clamp(t, 0, T);
    c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.textAlign = 'left';
    bg(t);
    var pa = Math.max.apply(null, PHONE.map(function (p) { return fade(t, p[0], p[1]); }));
    c.globalAlpha = 1; phoneFrame(pa);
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
    for (i = 0; i * 3.75 < 55.5; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 56.0); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.forEach(function (s, k) { if (k > 0 && k < SCENES.length - 2) events.push([s[0] + 0.2, 76 + (k % 3) * 2, 0.07]); });
    events.push([10.0, 83, 0.05], [33.6, 83, 0.05], [44.6, 81, 0.05], [49.0, 81, 0.05]);   // the two taps, the bridge closing, the seal
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 58.0) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(55.6, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.06, at(Math.max(56.3, hs + 0.1))); hg.gain.setValueAtTime(0.06, at(57.5)); hg.gain.linearRampToValueAtTime(0, at(58.0));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(58.1));
    }
    if (from < T) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(58.0, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(58.8, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(T));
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
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'es', 'en', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
