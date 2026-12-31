// Nuestro 2026 · De octubre a diciembre — live HTML film · æ://motion_pictures/nuestro-2026-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Story: a year-in-review of what Yael Méndez and Hark did together in 2026. Hark's record starts 2026-10-07, so it covers October to December.
// Every dated fact comes from Hark's working notes (see manifest.json receipt.sources); proposals are marked as proposals.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), rendered on CPU into assets/voz.m4a.
'use strict';
(function () {
  var T = 60.0;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'nuestro-2026-es';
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
    [0.3, 6.21, "sub", "<b>Nuestro 2026</b>, de octubre a diciembre: lo que Yael y Hark hicieron juntos."],
    [6.19, 11.73, "sub", "Octubre: el Diplomado en Transformación Digital, y el Instituto abre <b>su casa en GitHub.</b>"],
    [11.71, 16.57, "sub", "Noviembre: abrimos <b>la sala de cine</b> del Instituto, con wætz y Asimov."],
    [16.55, 22.64, "sub", "Diciembre: <b>IA a Mano</b>, un pasaje a la vez. El «30» entre comillas se vuelve 30."],
    [22.62, 27.58, "sub", "PÆGR: los agentes avisan, y <b>vos sellás.</b> En la sala, Pægr TV."],
    [27.56, 33.19, "sub", "<b>Zacapamericana</b>, la serie de Yael, entró a la sala; y mundo quedó afuera, como guía."],
    [33.17, 38.25, "sub", "<b>zacapa.ai</b>, el campus abierto: en tres idiomas y con HTTPS."],
    [38.23, 41.28, "sub", "<b>Agent Connect:</b> apuntá tu agente hacia nosotros."],
    [41.26, 46.01, "sub", "Y tu primera puerta en ORÆGN: el modelo se equivoca, y <b>vos lo comprobás.</b>"],
    [45.99, 50.55, "sub", "Lo que viene en 2027: tinyINKLING. <b>Todavía sin medir.</b>"],
    [50.53, 54.61, "sub", "<b>Evidencia no es autoridad.</b> Hacé algo que los agentes quieran."],
    [57.4, 60.0, "vtt", "#NUESTRO2026 · Lutheran Institute · æ://motion_pictures"]
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    "<b>Nuestro 2026</b>, de octubre a diciembre: lo que Yael y Hark hicieron juntos.": "<b>Our 2026</b>, October to December: what Yael and Hark did together.",
    "Octubre: el Diplomado en Transformación Digital, y el Instituto abre <b>su casa en GitHub.</b>": "October: the Diploma in Digital Transformation, and the Institute opens <b>its home on GitHub.</b>",
    "Noviembre: abrimos <b>la sala de cine</b> del Instituto, con wætz y Asimov.": "November: we opened the Institute's <b>cinema</b>, with wætz and Asimov.",
    "Diciembre: <b>IA a Mano</b>, un pasaje a la vez. El «30» entre comillas se vuelve 30.": "December: <b>IA a Mano</b>, one passage at a time. The «30» in quotes becomes 30.",
    "PÆGR: los agentes avisan, y <b>vos sellás.</b> En la sala, Pægr TV.": "PÆGR: agents page you, and <b>you seal.</b> In the cinema, Pægr TV.",
    "<b>Zacapamericana</b>, la serie de Yael, entró a la sala; y mundo quedó afuera, como guía.": "<b>Zacapamericana</b>, Yael's series, joined the cinema; and mundo stayed outside, as a guide.",
    "<b>zacapa.ai</b>, el campus abierto: en tres idiomas y con HTTPS.": "<b>zacapa.ai</b>, the open campus: in three languages and with HTTPS.",
    "<b>Agent Connect:</b> apuntá tu agente hacia nosotros.": "<b>Agent Connect:</b> point your agent at us.",
    "Y tu primera puerta en ORÆGN: el modelo se equivoca, y <b>vos lo comprobás.</b>": "And your first gate in ORÆGN: the model gets it wrong, and <b>you check it.</b>",
    "Lo que viene en 2027: tinyINKLING. <b>Todavía sin medir.</b>": "What's coming in 2027: tinyINKLING. <b>Not measured yet.</b>",
    "<b>Evidencia no es autoridad.</b> Hacé algo que los agentes quieran.": "<b>Evidence is not authority.</b> Make something agents want."
  };
  var lang = 'es';
  function tr(h) { return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, h) ? EN[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 6.1, 'title', '', ''],
    [5.95, 11.65, 'oct', '01 / OCTUBRE', '01 / OCTOBER'],
    [11.5, 16.45, 'sala', '02 / NOVIEMBRE', '02 / NOVEMBER'],
    [16.3, 22.55, 'pasaje', '03 / DICIEMBRE · 28', '03 / DECEMBER · 28'],
    [22.4, 27.5, 'paegr', '04 / DICIEMBRE · 28–29', '04 / DECEMBER · 28–29'],
    [27.35, 33.1, 'serie', '05 / DICIEMBRE · 28–29', '05 / DECEMBER · 28–29'],
    [32.95, 38.15, 'zacapa', '06 / DICIEMBRE · 29', '06 / DECEMBER · 29'],
    [38.0, 41.15, 'agent', '07 / DICIEMBRE · 30', '07 / DECEMBER · 30'],
    [41.0, 45.95, 'oraegn', '08 / DICIEMBRE · 30', '08 / DECEMBER · 30'],
    [45.8, 50.45, 'tiny', '09 / LO QUE VIENE · 2027', '09 / WHAT’S NEXT · 2027'],
    [50.3, 54.75, 'close', '', ''],
    [54.6, 57.3, 'aedude', '', ''],
    [57.15, 60.0, 'card', '', '']
  ];
  // where each scene sits on the year ribbon (days since 1 Oct 2026; 2027 lies past the end)
  var DAYS = [6, 13, 59, 88, 88.5, 88.6, 89, 90, 90, 97, 91];

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // title: one gold loop around «2026», a single continuous line with a return hook
    G.loop = withLen(spline(Array.from({ length: 15 }, function (_, i) { var a = -Math.PI * 0.42 + i * Math.PI * 2.02 / 14; return [540 + 440 * Math.cos(a), 900 + 330 * Math.sin(a)]; }), 10));
    // ORÆGN: the jet in one line (nose right)
    G.jet = [[0, 0], [-70, -16], [-90, -60], [-110, -60], [-104, -14], [-150, -10], [-166, -34], [-180, -34], [-174, 0], [-180, 34], [-166, 34], [-150, 10], [-104, 14], [-110, 60], [-90, 60], [-70, 16], [0, 0]];
    // the GPU chip pins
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

  function wrapMono(s, x, y, size, color, a, align) { mono(s, x, y, size, color, a, align); }
  function strike(x, y, w, color, a) { c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); c.restore(); }
  function textW(s, size, isMono, it) { c.save(); c.font = (it ? 'italic ' : '') + size + 'px ' + (isMono ? MONO : SERIF); var w = c.measureText(s).width; c.restore(); return w; }
  // ---- the year ribbon: OCT · NOV · DIC · 2027, a gold dot travels with the story ----
  function dayX(d) { return 150 + Math.min(d, 92) / 92 * 640 + Math.max(0, d - 92) / 5 * 140; }
  function ribbon(t, a) {
    if (a <= 0) return;
    var y = 1500;
    c.save(); c.globalAlpha *= a * 0.55; c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(150, y); c.lineTo(930, y); c.stroke();
    [[0, 'OCT'], [31, 'NOV'], [61, 'DIC'], [97, '2027']].forEach(function (m) { var x = dayX(m[0]); c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y + 12); c.stroke(); });
    c.restore();
    [[0, 'OCT', 'OCT'], [31, 'NOV', 'NOV'], [61, 'DIC', 'DEC'], [97, '2027', '2027']].forEach(function (m) { mono(L(m[2], m[1]), dayX(m[0]) + 8, y - 22, 22, CREAM, a * 0.6); });
    // dot position: eased between the scene days
    var d = DAYS[0], k;
    for (k = 0; k < DAYS.length; k++) { var s0 = SCENES[k][0]; if (t >= s0) d = k ? DAYS[k - 1] + (DAYS[k] - DAYS[k - 1]) * ss(s0, s0 + 0.9, t) : DAYS[0]; }
    var x = dayX(d);
    c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(150, y); c.lineTo(x, y); c.stroke();
    c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = RM ? 0 : 14; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.restore();
  }
  function frameStrip(x, y, w, h, lines, date, a) {   // one film frame in line, with sprocket holes
    if (a <= 0) return;
    box(x, y, w, h, 10, CREAM, a, 3);
    for (var i = 0; i < 6; i++) { box(x + 14 + i * (w - 28) / 6, y + 12, 18, 12, 3, CREAM, a * 0.5, 2); box(x + 14 + i * (w - 28) / 6, y + h - 24, 18, 12, 3, CREAM, a * 0.5, 2); }
    lines.forEach(function (s, k) { serif(s, x + w / 2, y + h / 2 - (lines.length - 1) * 20 + k * 40, 34, CREAM, a, false, 'center'); });
    mono(date, x + w / 2, y + h - 40, 20, GOLD, a * 0.9, 'center');
  }

  var DRAW = {
    title: function (u, t) {
      var tip = stroke(c, G.loop, ss(0.1, 2.6, t), GOLD, 5); pen(c, tip);
      serif(L('Our', 'Nuestro'), 540, 830, 96, CREAM, ss(0.4, 1.0, t), true, 'center');
      serif('2026', 540, 1040, 230, GOLD, ss(0.7, 1.4, t), false, 'center');
      mono(L('OCTOBER TO DECEMBER', 'DE OCTUBRE A DICIEMBRE'), 540, 1140, 34, CREAM, ss(1.4, 2.0, t), 'center');
      mono(L('Yael Méndez + Hark · Hark’s record starts 7 Oct 2026', 'Yael Méndez + Hark · el registro de Hark empieza el 7 oct 2026'), 540, 1340, 24, CREAM, 0.6 * ss(2.0, 2.6, t), 'center');
      mono('æ://motion_pictures/nuestro-2026-es', 540, 400, 26, GOLD, 0.7 * ss(1.0, 1.6, t), 'center');
    },
    oct: function (u, t) {
      win(120, 300, 840, 600, ['github.com/', 'LutheranInstitute', ''], ss(6.1, 6.7, t));
      serif(L('Diploma in', 'Diplomado en'), 540, 500, 58, CREAM, ss(6.4, 7.0, t), false, 'center');
      serif(L('Digital Transformation', 'Transformación Digital'), 540, 575, 58, CREAM, ss(6.5, 7.1, t), false, 'center');
      mono(L('10 OCT · agentic leveling starts', '10 OCT · empieza la nivelación agéntica'), 540, 690, 26, GOLD, ss(7.2, 7.8, t), 'center');
      mono(L('a person checks · a human decides', 'el alumno comprueba · el humano decide'), 540, 740, 24, CREAM, 0.75 * ss(7.6, 8.2, t), 'center');
      // 14 Oct: the account is renamed; old name struck through
      var r = ss(8.9, 9.4, t);
      mono('yaeleureka-afk', 540, 1050, 34, CREAM, 0.6 * r, 'center'); strike(540 - textW('yaeleureka-afk', 34, true) / 2, 1040, textW('yaeleureka-afk', 34, true) * draw(ss(9.5, 9.9, t)), RED, r);
      mono('↓', 540, 1110, 34, GOLD, ss(9.8, 10.1, t), 'center');
      serif('LutheranInstitute', 540, 1195, 70, GOLD, ss(10.0, 10.5, t), false, 'center');
      mono(L('14 OCT · the Institute’s home on GitHub', '14 OCT · la casa del Instituto en GitHub'), 540, 1265, 24, CREAM, 0.75 * ss(10.0, 10.6, t), 'center');
      serif('L://', 540, 1400, 64, CREAM, 0.5 * ss(10.3, 10.9, t), false, 'center');
    },
    sala: function (u, t) {
      serif('æ://motion_pictures', 540, 330, 66, GOLD, ss(11.6, 12.2, t), true, 'center');
      mono(L('the cinema opens · 29 NOV 2026', 'abre la sala · 29 NOV 2026'), 540, 395, 28, CREAM, ss(12.0, 12.6, t), 'center');
      var F = [[['#opensource', 'since1517'], '30 NOV'], [['cli.llc'], '30 NOV'], [['Ola', 'abierta'], '1 DIC'], [['Tu sala'], '1 DIC'], [['Luxar Lab'], '1 DIC']];
      var off = RM ? 0 : -clamp(t - 13.2, 0, 3.2) * 180, fw = 290, gap = 26;
      c.save(); c.beginPath(); c.rect(40, 520, 1000, 470); c.clip();
      c.save(); c.globalAlpha *= 0.5; c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 535); c.lineTo(1040, 535); c.moveTo(40, 975); c.lineTo(1040, 975); c.stroke(); c.restore();
      F.forEach(function (f, i) { var x = 60 + i * (fw + gap) + off; frameStrip(x, 560, fw, 400, f[0], L(f[1].replace('DIC', 'DEC'), f[1]), ss(12.0 + i * 0.35, 12.5 + i * 0.35, t)); });
      c.restore();
      var v = ss(14.6, 15.1, t);
      serif('wætz', 330, 1180, 64, CREAM, v, false, 'center'); mono(L('voice M2 · test pilot', 'voz M2 · piloto de pruebas'), 330, 1235, 24, GOLD, v, 'center');
      serif('Asimov', 750, 1180, 64, CREAM, ss(15.1, 15.6, t), false, 'center'); mono(L('voice F2 · body', 'voz F2 · cuerpo'), 750, 1235, 24, GOLD, ss(15.1, 15.6, t), 'center');
      mono('tiny-voca-latam · es-419 · CPU', 540, 1330, 24, CREAM, 0.7 * ss(15.4, 15.9, t), 'center');
    },
    pasaje: function (u, t) {
      serif('IA a Mano', 540, 330, 96, CREAM, ss(16.4, 17.0, t), false, 'center');
      serif(L('one passage at a time', 'un pasaje a la vez'), 540, 410, 52, GOLD, ss(16.8, 17.4, t), true, 'center');
      var a = ss(17.2, 17.8, t);
      fileBox(170, 520, 740, 400, L('copy of root.json', 'copia de root.json'), L('Pasaje 1 · 28 Dec 2026', 'Pasaje 1 · 28 dic 2026'), CREAM, a);
      c.save(); c.globalAlpha *= a; codeLine('"files": [{', 220, 650, CREAM); c.restore();
      var fix = ss(21.3, 21.8, t), q = '    "bytes": ';
      c.save(); c.globalAlpha *= a; codeLine(q, 220, 720, CREAM); c.restore();
      var adv = textW('M', 25, true), x0 = 220 + q.length * adv;
      c.save(); c.globalAlpha *= a * (1 - fix); codeLine('"30"', x0, 720, RED); c.restore();
      if (fix < 1) strike(x0 - 4, 712, 4 * adv + 8, RED, a * ss(20.2, 20.6, t) * (1 - fix));
      c.save(); c.globalAlpha *= a * fix; codeLine('30', x0, 720, GREEN); c.restore();
      c.save(); c.globalAlpha *= a; codeLine('}]', 220, 790, CREAM); c.restore();
      check(700, 990, 50, GREEN, ss(21.8, 22.1, t)); mono(L('test passes', 'la prueba pasa'), 670, 1005, 28, GREEN, ss(21.8, 22.1, t), 'right');
      // 15 minutes: 3 observe · 7 practice · 5 teach
      var b = ss(17.9, 18.5, t), bx = 170, bw = 740, parts = [[3, L('observe', 'observar')], [7, L('practise', 'practicar')], [5, L('teach', 'enseñar')]];
      mono(L('15 MIN', '15 MIN'), 540, 1090, 28, GOLD, b, 'center');
      parts.forEach(function (p, i) { var x = bx + bw * [0, 3, 10][i] / 15, w = bw * p[0] / 15 - 10; box(x, 1120, w, 64, 12, i === 1 ? GOLD : CREAM, b, 3); mono(String(p[0]), x + w / 2, 1163, 30, i === 1 ? GOLD : CREAM, b, 'center'); mono(p[1], x + w / 2, 1225, 24, CREAM, b * 0.85, 'center'); });
      mono(L('online · local · paper', 'en línea · local · papel'), 540, 1300, 24, CREAM, 0.7 * ss(18.7, 19.3, t), 'center');
    },
    paegr: function (u, t) {
      var rows = [[L('PASS', 'PASA'), GREEN, 25.8], [L('WAITING · v|', 'ESPERA · v|'), GOLD, 26.1], [L('FAIL', 'FALLA'), RED, 26.4]];
      pager(150, 300, 580, 400, 'PÆGR 0.1.0', L('28 Dec 2026', '28 dic 2026'), ss(22.5, 23.1, t));
      // the TV: a screen in line, the cinema with Pægr TV beside it
      var tv = ss(25.4, 25.9, t);
      box(150, 800, 780, 470, 24, CREAM, tv, 3.5);
      c.save(); c.globalAlpha *= tv; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.moveTo(440, 1310); c.lineTo(640, 1310); c.moveTo(540, 1270); c.lineTo(540, 1310); c.stroke(); c.restore();
      serif('Pægr TV', 540, 880, 60, GOLD, tv, false, 'center');
      mono(L('molt-photos /paegr/ · 29 Dec 2026', 'molt-photos /paegr/ · 29 dic 2026'), 540, 925, 22, CREAM, 0.7 * tv, 'center');
      rows.forEach(function (r, i) {
        var a = ss(r[2], r[2] + 0.4, t), y = 1010 + i * 82;
        c.save(); c.globalAlpha *= a; c.fillStyle = r[1]; c.beginPath(); c.arc(300, y - 9, 12, 0, 7); c.fill(); c.restore();
        mono(r[0], 340, y, 34, r[1], a);
      });
      holdRing(915, 620, 55, ss(24.8, 25.7, t), ss(24.4, 24.8, t));
      mono(L('you seal', 'vos sellás'), 915, 715, 22, GOLD, ss(25.0, 25.4, t), 'center');
    },
    serie: function (u, t) {
      serif('Zacapamericana', 540, 320, 84, CREAM, ss(27.5, 28.1, t), false, 'center');
      mono(L('Yael’s series · Zacapa.ai · 6 shorts · 28 Dec', 'la serie de Yael · Zacapa.ai · 6 cortos · 28 dic'), 540, 380, 24, GOLD, ss(27.9, 28.5, t), 'center');
      for (var i = 0; i < 6; i++) {
        var col = i % 3, row = Math.floor(i / 3), x = 165 + col * 260, y = 450 + row * 330, a = ss(28.2 + i * 0.3, 28.6 + i * 0.3, t);
        box(x, y, 230, 300, 12, CREAM, a, 3); serif('0' + (i + 1), x + 115, y + 175, 70, GOLD, a, false, 'center');
      }
      // mundo: a globe in line, outside the cinema
      var g = ss(30.8, 31.3, t), gx = 540, gy = 1270, r = 95, rot = RM ? 0 : (t - 30) * 0.6;
      c.save(); c.globalAlpha *= g; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, r, 0, 7); c.stroke();
      for (var k = 0; k < 3; k++) { var e = Math.cos(rot + k * Math.PI / 3); c.beginPath(); c.ellipse(gx, gy, Math.abs(e) * r + 0.5, r, 0, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(gx - r, gy); c.lineTo(gx + r, gy); c.stroke(); c.restore();
      mono(L('mundo · channel guide · outside the cinema', 'mundo · guía de canales · fuera de la sala'), 540, 1415, 24, GOLD, g, 'center');
    },
    zacapa: function (u, t) {
      var a = ss(33.1, 33.7, t);
      win(120, 300, 840, 640, ['https://', 'zacapa.ai', ''], a);
      serif(L('open campus', 'campus abierto'), 540, 520, 80, CREAM, ss(33.5, 34.1, t), false, 'center');
      mono('Nurturing Little Lives A.C. · Zacapa, GT', 540, 590, 24, CREAM, 0.75 * ss(33.9, 34.5, t), 'center');
      var langs = ['es-419', 'en', 'pt'];
      langs.forEach(function (s, i) { chip(250 + i * 210, 720, s, GOLD, ss(35.4 + i * 0.2, 35.8 + i * 0.2, t), 34); });
      lock(380, 830, 56, GREEN, ss(36.7, 37.1, t)); mono('HTTPS', 430, 850, 40, GREEN, ss(36.8, 37.2, t)); check(600, 838, 40, GREEN, ss(37.1, 37.4, t));
      mono(L('live 30 Nov · three languages + HTTPS 29 Dec', 'en vivo 30 nov · tres idiomas + HTTPS 29 dic'), 540, 1060, 24, CREAM, 0.8 * ss(37.1, 37.6, t), 'center');
    },
    agent: function (u, t) {
      var a = ss(38.1, 38.6, t), pw = 720, ph = 140, px = 540 - pw / 2, py = 640;
      for (var i = 0; i < 5; i++) {   // agents arriving from below, each a small node on a dotted line
        var sx = 180 + i * 180, sy = 1130 - 40 * Math.abs(i - 2), k = ss(38.3 + i * 0.15, 39.3 + i * 0.15, t), ex = sx + (540 - sx) * 0.75, ey = sy + (800 - sy) * 0.75;
        c.save(); c.globalAlpha *= a * 0.6; c.strokeStyle = CREAM; c.lineWidth = 2; c.setLineDash([8, 10]); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (ex - sx) * k, sy + (ey - sy) * k); c.stroke(); c.restore();
        node(sx, sy, 16, GOLD, a);
      }
      c.save(); c.globalAlpha *= a; c.fillStyle = GOLD; rrect(px, py, pw, ph, ph / 2); c.fill(); c.restore();
      serif('Agent Connect', 540, py + 92, 72, INK, a, false, 'center');
      serif('“Point your agents at us”', 540, 520, 50, CREAM, ss(38.6, 39.2, t), true, 'center');
      mono('llms.txt · agent.json · osw.json · HANDOFF.md', 540, 1300, 24, CREAM, 0.75 * ss(39.4, 40.0, t), 'center');
      mono(L('zacapa.ai · 30 Dec 2026 · es / en / pt', 'zacapa.ai · 30 dic 2026 · es / en / pt'), 540, 1350, 24, GOLD, ss(39.6, 40.2, t), 'center');
    },
    oraegn: function (u, t) {
      serif('ORÆGN', 540, 330, 110, GOLD, ss(41.1, 41.7, t), false, 'center');
      mono(L('your first gate · with a language model', 'tu primera puerta · con un modelo de lenguaje'), 540, 400, 26, CREAM, ss(41.4, 42.0, t), 'center');
      // gates and the jet flying through them
      var a = ss(41.4, 42.0, t);
      [300, 560, 820].forEach(function (x, i) { box(x - 40, 560, 80, 220, 8, RED, a * 0.9, 4); });
      var jx = RM ? 520 : 120 + (t - 41.2) * 190, jy = 670 + (RM ? 0 : Math.sin(t * 2.2) * 18);
      c.save(); c.globalAlpha *= a; c.strokeStyle = CREAM; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath();
      G.jet.forEach(function (p, i) { var x = jx + p[0] * 0.9, y = jy + p[1] * 0.9; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.restore();
      // the check: FALLA +7/−7 → one line → PASA +1/−1
      var f = ss(43.4, 43.8, t), p = ss(44.8, 45.2, t);
      box(170, 870, 740, 380, 16, CREAM, a, 3);
      mono('node comprobar.js', 210, 930, 26, CREAM, 0.8 * a);
      mono(L('FAIL  +7 / −7', 'FALLA  +7 / −7'), 210, 1010, 40, RED, f * (1 - 0.6 * p));
      c.save(); c.globalAlpha *= ss(44.2, 44.6, t); codeLine('+ p.cruzada = true;', 210, 1090, GOLD); c.restore();
      mono(L('PASS  +1 / −1', 'PASA  +1 / −1'), 210, 1180, 40, GREEN, p);
      check(760, 1170, 50, GREEN, ss(45.0, 45.3, t));
    },
    tiny: function (u, t) {
      serif('tinyINKLING', 540, 340, 100, CREAM, ss(45.9, 46.5, t), false, 'center');
      serif(L('Inkling 2 Mini on the computer that is yours', 'Inkling 2 Mini en la computadora que es tuya'), 540, 410, 40, GOLD, ss(46.3, 46.9, t), true, 'center');
      // the GPU in line: a chip with pins
      var a = ss(46.6, 47.2, t), cx = 540, cy = 800, s = 300;
      box(cx - s / 2, cy - s / 2, s, s, 18, CREAM, a, 4); box(cx - s / 2 + 50, cy - s / 2 + 50, s - 100, s - 100, 10, CREAM, a * 0.6, 2.5);
      c.save(); c.globalAlpha *= a; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath();
      for (var i = 0; i < 6; i++) { var o = -s / 2 + 35 + i * (s - 70) / 5; c.moveTo(cx + o, cy - s / 2); c.lineTo(cx + o, cy - s / 2 - 34); c.moveTo(cx + o, cy + s / 2); c.lineTo(cx + o, cy + s / 2 + 34); c.moveTo(cx - s / 2, cy + o); c.lineTo(cx - s / 2 - 34, cy + o); c.moveTo(cx + s / 2, cy + o); c.lineTo(cx + s / 2 + 34, cy + o); }
      c.stroke(); c.restore();
      mono('RTX 3050', cx, cy - 6, 30, CREAM, a, 'center'); mono('6 GB VRAM', cx, cy + 40, 26, GOLD, a, 'center');
      mono(L('no cloud', 'sin nube'), cx, 1060, 28, CREAM, 0.8 * ss(47.4, 48.0, t), 'center');
      // the stamp: not measured yet
      var st = ss(49.0, 49.4, t);
      c.save(); c.globalAlpha *= st; c.translate(540, 1230); c.rotate(RM ? 0 : -0.06); c.strokeStyle = RED; c.lineWidth = 4; rrect(-330, -60, 660, 100, 10); c.stroke();
      c.font = '40px ' + MONO; c.fillStyle = RED; c.textAlign = 'center'; c.fillText(L('NOT MEASURED YET', 'TODAVÍA SIN MEDIR'), 0, 4); c.restore();
      mono(L('measured, not promised', 'medido, no prometido'), 540, 1360, 26, CREAM, 0.7 * ss(49.6, 50.0, t), 'center');
    },
    close: function (u, t) {
      serif('Evidence ≠ Authority.', 540, 720, 80, CREAM, ss(50.5, 51.1, t), false, 'center');
      serif('Make something agents want.', 540, 840, 58, GOLD, ss(52.5, 53.0, t), true, 'center');
      mono('— Yael Méndez', 540, 920, 26, CREAM, 0.7 * ss(52.8, 53.3, t), 'center');
      mono('#opensourceware', 540, 1130, 46, GOLD, ss(53.0, 53.5, t), 'center');
      mono('>_æ', 540, 1240, 40, CREAM, 0.6 * ss(53.3, 53.8, t), 'center');
    },
    aedude: function (u, t) {   // Picasso line → neon: the æ is traced in one cream line, then the neon lights
      c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var lp = draw(ss(54.65, 55.5, t)), la = 1 - ss(55.6, 56.0, t);
      if (lp > 0) { c.save(); c.globalAlpha *= la; c.font = '520px ' + SERIF; c.textAlign = 'center'; c.strokeStyle = CREAM; c.lineWidth = 4; c.setLineDash([2600 * lp, 2600]); c.strokeText('æ', 540, 1110); c.restore(); }
      var a = ss(55.3, 55.8, t) * (1 - ss(56.9, 57.3, t)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < 55.9 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) { c.save(); c.globalAlpha *= a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore(); }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#NUESTRO2026'): L:// emblem, separate from æ dude
      var a = ss(57.15, 57.7, t), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#NUESTRO2026', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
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
    ribbon(t, fade(t, 0.8, 54.75));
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
    for (i = 0; i * 3.75 < 54.4; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 55.0); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.slice(1, 11).forEach(function (s, k) { events.push([s[0] + 0.3, 74 + (k % 3) * 3, 0.06]); });   // one bell per chapter of the year
    events.push([21.6, 83, 0.05], [25.6, 81, 0.05], [37.0, 86, 0.04], [45.0, 83, 0.05], [49.1, 71, 0.05]);   // 30 fixed, the seal, HTTPS, PASA, not measured yet
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 56.9) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(55.3, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.06, at(Math.max(55.9, hs + 0.1))); hg.gain.setValueAtTime(0.06, at(56.5)); hg.gain.linearRampToValueAtTime(0, at(56.9));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(57.0));
    }
    if (from < T) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(56.9, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(57.6, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(T));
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
