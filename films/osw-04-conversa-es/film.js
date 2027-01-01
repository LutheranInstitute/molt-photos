// OSW · 04 · Conversá — live HTML film · æ://motion_pictures/osw-04-conversa-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Serie · OSW, episode 04 (duplicá → forkeá → conversá → inspeccioná → enseñá). Agent Connect buttons as on zacapa.ai
// (LutheranInstitute/zacapa-ai commit 6531381; only «Abrir en ChatGPT» tested). The zacapa.ai footer and the chat are drawn
// in line, not screenshots: the chat and the agent's answer are illustrative. Rules quoted from zacapa-ai HANDOFF.md.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), rendered on CPU into assets/voz.m4a.
'use strict';
(function () {
  var T = 60.0;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'osw-04-conversa-es';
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
    [0.3, 3.98, "sub", "OSW, episodio cuatro: <b>conversá.</b>"],
    [3.96, 8.49, "sub", "Ya tenés tu copia del campus. <b>Ahora conversá con un agente sobre ella.</b>"],
    [8.47, 12.68, "sub", "En zacapa.ai, abajo, en <b>Agent Connect</b>, hay tres botones."],
    [12.66, 17.23, "sub", "Solo probamos <b>Abrir en ChatGPT.</b> Claude y WhatsApp, todavía no."],
    [17.21, 22.37, "sub", "El pedido ya viene escrito: que lea <b>HANDOFF.md</b> y te guíe paso a paso."],
    [22.35, 28.29, "sub", "Ahora, tu pregunta: <b>explicame el README de mi copia y proponé un cambio chico.</b>"],
    [28.27, 33.57, "sub", "El agente explica y propone. <b>Su respuesta informa; no autoriza nada.</b>"],
    [33.55, 37.95, "sub", "<b>Vos decidís:</b> hacés el cambio, lo dejás, o preguntás otra vez."],
    [37.93, 43.11, "sub", "Regla de la clase: publicar, hacer merge y calificar <b>son del docente.</b>"],
    [43.09, 48.7, "sub", "Reto de quince minutos: <b>observá, preguntá, decidí y enseñá lo que entendiste.</b>"],
    [48.68, 50.85, "sub", "Lo que sigue: <b>inspeccioná.</b>"],
    [50.83, 53.32, "sub", "El agente propone. <b>Vos decidís.</b>"],
    [56.9, 60.0, "vtt", "#CONVERSA · Lutheran Institute · æ://motion_pictures"]
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    "OSW, episodio cuatro: <b>conversá.</b>": "OSW, episode four: <b>talk.</b>",
    "Ya tenés tu copia del campus. <b>Ahora conversá con un agente sobre ella.</b>": "You already have your copy of the campus. <b>Now talk with an agent about it.</b>",
    "En zacapa.ai, abajo, en <b>Agent Connect</b>, hay tres botones.": "On zacapa.ai, at the bottom, in <b>Agent Connect</b>, there are three buttons.",
    "Solo probamos <b>Abrir en ChatGPT.</b> Claude y WhatsApp, todavía no.": "We only tested <b>Open in ChatGPT.</b> Claude and WhatsApp, not yet.",
    "El pedido ya viene escrito: que lea <b>HANDOFF.md</b> y te guíe paso a paso.": "The request comes already written: read <b>HANDOFF.md</b> and guide you step by step.",
    "Ahora, tu pregunta: <b>explicame el README de mi copia y proponé un cambio chico.</b>": "Now, your question: <b>explain the README of my copy and propose one small change.</b>",
    "El agente explica y propone. <b>Su respuesta informa; no autoriza nada.</b>": "The agent explains and proposes. <b>Its answer informs; it authorizes nothing.</b>",
    "<b>Vos decidís:</b> hacés el cambio, lo dejás, o preguntás otra vez.": "<b>You decide:</b> make the change, leave it, or ask again.",
    "Regla de la clase: publicar, hacer merge y calificar <b>son del docente.</b>": "Class rule: publishing, merging and grading <b>belong to the teacher.</b>",
    "Reto de quince minutos: <b>observá, preguntá, decidí y enseñá lo que entendiste.</b>": "Fifteen-minute challenge: <b>observe, ask, decide and teach what you understood.</b>",
    "Lo que sigue: <b>inspeccioná.</b>": "What comes next: <b>inspect.</b>",
    "El agente propone. <b>Vos decidís.</b>": "The agent proposes. <b>You decide.</b>"
  };
  var lang = 'es';
  function tr(h) { return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, h) ? EN[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }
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
  function fileBox(x, y, w, h, name, sub, color, a) {
    if (a <= 0) return;
    box(x, y, w, h, 14, color, a, 3);
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w - 40, y); c.lineTo(x + w, y + 40); c.stroke(); c.restore();
    mono(name, x + 22, y + 46, 25, color, a);
    if (sub) mono(sub, x + 22, y + h - 22, 20, CREAM, a * 0.7);
  }
  function chip(x, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); box(x, y - size - 4, w, size + 20, (size + 20) / 2, color, a, 2); mono(s, x + 14, y + 2, size, color, a); return w; }


  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 4.0, 'title', '', ''],
    [3.85, 8.45, 'why', '01 / TU COPIA, TU PREGUNTA', '01 / YOUR COPY, YOUR QUESTION'],
    [8.3, 17.1, 'ac', '02 / AGENT CONNECT', '02 / AGENT CONNECT'],
    [16.95, 22.3, 'prompt', '03 / EL PEDIDO YA ESCRITO', '03 / THE REQUEST, ALREADY WRITTEN'],
    [22.15, 28.2, 'ask', '04 / UNA BUENA PREGUNTA', '04 / A GOOD QUESTION'],
    [28.05, 33.5, 'answer', '05 / EL AGENTE INFORMA', '05 / THE AGENT INFORMS'],
    [33.35, 37.9, 'decide', '06 / VOS DECIDÍS', '06 / YOU DECIDE'],
    [37.75, 43.0, 'rule', '07 / REGLA DE LA CLASE', '07 / CLASS RULE'],
    [42.85, 48.6, 'reto', '08 / RETO · 15 MIN', '08 / CHALLENGE · 15 MIN'],
    [48.45, 50.8, 'next', 'LO QUE SIGUE', 'WHAT COMES NEXT'],
    [50.65, 53.45, 'close', '', ''],
    [53.3, 56.6, 'aedude', '', ''],
    [56.45, 60.0, 'card', '', '']
  ];
  var S0 = 0, T_now = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }   // ss() relative to the scene start

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // title: two speech bubbles drawn as one line (you, then the agent)
    G.talk = withLen(spline([[170, 1240], [190, 1080], [330, 1000], [520, 1010], [600, 1110], [560, 1220], [420, 1260], [300, 1250], [240, 1320],
                             [330, 1290], [470, 1300], [560, 1350], [640, 1430], [820, 1440], [920, 1370], [930, 1270], [860, 1210], [720, 1210], [660, 1260]], 10));
    // why: the fork you made (original straight, your copy branching right)
    G.trunkW = withLen([[250, 900], [250, 420]]);
    G.branchW = withLen(spline([[250, 820], [290, 740], [470, 700], [640, 650], [700, 560], [700, 420]], 12));
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
  }

  // ---- little line icons (no font has these here; drawn as paths) ----
  function forkIcon(x, y, s, color, a) {   // ⑂ : two circles above, one below, joined
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.11); c.lineCap = 'round';
    var r = s * 0.14;
    [[-0.3, -0.36], [0.3, -0.36], [0, 0.38]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, r, 0, 7); c.stroke(); });
    c.beginPath(); c.moveTo(x - 0.3 * s, y - 0.36 * s + r); c.lineTo(x - 0.3 * s, y - 0.08 * s); c.quadraticCurveTo(x - 0.3 * s, y + 0.02 * s, x - 0.18 * s, y + 0.02 * s); c.lineTo(x + 0.18 * s, y + 0.02 * s); c.quadraticCurveTo(x + 0.3 * s, y + 0.02 * s, x + 0.3 * s, y - 0.08 * s); c.lineTo(x + 0.3 * s, y - 0.36 * s + r);
    c.moveTo(x, y + 0.02 * s); c.lineTo(x, y + 0.38 * s - r); c.stroke(); c.restore();
  }
  function star(x, y, s, color, a) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.09); c.lineJoin = 'round'; c.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? s * 0.22 : s * 0.5, an = -Math.PI / 2 + i * Math.PI / 5; i ? c.lineTo(x + r * Math.cos(an), y + r * Math.sin(an)) : c.moveTo(x + r * Math.cos(an), y + r * Math.sin(an)); }
    c.closePath(); c.stroke(); c.restore();
  }
  function eye(x, y, s, color, a) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.09);
    c.beginPath(); c.moveTo(x - s * 0.5, y); c.quadraticCurveTo(x, y - s * 0.5, x + s * 0.5, y); c.quadraticCurveTo(x, y + s * 0.5, x - s * 0.5, y); c.stroke();
    c.beginPath(); c.arc(x, y, s * 0.14, 0, 7); c.stroke(); c.restore();
  }
  function pencil(x, y, s, color, a) {   // ✎ at 45°
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(-Math.PI / 4); c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.08); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-s * 0.5, -s * 0.12); c.lineTo(s * 0.3, -s * 0.12); c.lineTo(s * 0.3, s * 0.12); c.lineTo(-s * 0.5, s * 0.12); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(s * 0.3, -s * 0.12); c.lineTo(s * 0.52, 0); c.lineTo(s * 0.3, s * 0.12); c.stroke();
    c.beginPath(); c.moveTo(-s * 0.36, -s * 0.12); c.lineTo(-s * 0.36, s * 0.12); c.stroke(); c.restore();
  }
  function tickmark(x, y, s, color, a) {      // ✓
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(3, s * 0.14); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - s * 0.4, y); c.lineTo(x - s * 0.1, y + s * 0.3); c.lineTo(x + s * 0.45, y - s * 0.35); c.stroke(); c.restore();
  }
  function caret(x, y, s, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(x - s / 2, y - s / 4); c.lineTo(x, y + s / 4); c.lineTo(x + s / 2, y - s / 4); c.stroke(); c.restore(); }
  function tap(x, y, p, a) {             // a finger tap: gold ring that opens once
    if (a <= 0 || p <= 0 || p >= 1) return;
    c.save(); c.globalAlpha *= a * (1 - p); c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 20 + 50 * (RM ? 1 : p), 0, 7); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= a * Math.min(1, (1 - p) * 2); c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.restore();
  }
  function ghBtn(x, y, w, h, label, color, a, filled, icon) {   // a GitHub-ish button in line
    if (a <= 0) return;
    if (filled) { c.save(); c.globalAlpha *= a * 0.18; c.fillStyle = color; rrect(x, y, w, h, 12); c.fill(); c.restore(); }
    box(x, y, w, h, 12, color, a, filled ? 4 : 2.5);
    var ix = 0; if (icon) { icon(x + 34, y + h / 2, 30, color, a); ix = 30; }
    mono(label, x + w / 2 + ix / 2, y + h / 2 + 9, 26, color, a, 'center');
  }
  function field(x, y, w, label, value, a, gold, drop) {      // a form field: label above, value in a box
    if (a <= 0) return;
    mono(label, x, y, 22, CREAM, a * 0.75);
    box(x, y + 16, w, 64, 10, gold ? GOLD : CREAM, a, gold ? 3.5 : 2.5);
    mono(value, x + 20, y + 60, 28, gold ? GOLD : CREAM, a);
    if (drop) caret(x + w - 34, y + 48, 18, gold ? GOLD : CREAM, a);
  }
  function illus(a) { mono(L('ILLUSTRATIVE · a drawing, not a screenshot', 'ILUSTRATIVO · dibujo, no captura'), 996, 236, 20, CREAM, a * 0.55, 'right'); }
  function src(s, a, y) { mono(s, 540, y || 1560, 20, CREAM, a * 0.6, 'center'); }
  function typed(s, p) { var n = RM ? s.length : Math.floor(s.length * clamp(p, 0, 1)); return s.slice(0, n); }
  function person(x, y, s, color, a) {   // head and shoulders in one line
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y - s * 0.55, s * 0.28, 0, 7); c.moveTo(x - s * 0.6, y + s * 0.5); c.quadraticCurveTo(x - s * 0.55, y - s * 0.12, x, y - s * 0.15); c.quadraticCurveTo(x + s * 0.55, y - s * 0.12, x + s * 0.6, y + s * 0.5); c.stroke(); c.restore();
  }
  function bubble(x, y, w, h, color, a, right) {   // a speech bubble in line
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.lineJoin = 'round';
    rrect(x, y, w, h, 30); c.stroke();
    var tx = right ? x + w - 70 : x + 70; c.beginPath(); c.moveTo(tx - 20, y + h - 2); c.lineTo(tx + (right ? 30 : -30), y + h + 44); c.lineTo(tx + 20, y + h - 2); c.stroke(); c.restore();
  }
  // the repo header in line (used by «repo», «fork» and «done»)
  function repoHead(x, y, owner, a, forked) {
    forkIcon(x + 24, y - 12, 34, CREAM, a * 0.8);
    mono(owner + ' / ', x + 56, y, 30, CREAM, a);
    c.save(); c.font = '30px ' + MONO; var w0 = c.measureText(owner + ' / ').width, w1 = c.measureText('zacapa-ai').width; c.restore();
    mono('zacapa-ai', x + 56 + w0, y, 30, GOLD, a);
    chip(x + 76 + w0 + w1, y + 2, L('Public', 'Public'), CREAM, a * 0.8, 20);
    if (forked) mono(L('forked from ', 'forked from ') + 'LutheranInstitute/zacapa-ai', x + 56, y + 40, 22, CREAM, a * forked);
  }
  function agentIcon(x, y, s, color, a) {   // an agent in line: rounded head, two eyes, antenna
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.07); c.lineCap = 'round';
    rrect(x - s * 0.5, y - s * 0.38, s, s * 0.76, s * 0.2); c.stroke();
    c.beginPath(); c.arc(x - s * 0.2, y - s * 0.02, s * 0.08, 0, 7); c.stroke(); c.beginPath(); c.arc(x + s * 0.2, y - s * 0.02, s * 0.08, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(x - s * 0.16, y + s * 0.2); c.lineTo(x + s * 0.16, y + s * 0.2); c.moveTo(x, y - s * 0.38); c.lineTo(x, y - s * 0.56); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.62, s * 0.06, 0, 7); c.stroke(); c.restore();
  }
  function chain(x, y, s, color, a) {      // ⛓ drawn: two linked rings
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.1);
    c.save(); c.translate(x - s * 0.18, y + s * 0.1); c.rotate(-0.7); c.beginPath(); c.ellipse(0, 0, s * 0.3, s * 0.16, 0, 0, 7); c.stroke(); c.restore();
    c.save(); c.translate(x + s * 0.18, y - s * 0.1); c.rotate(-0.7); c.beginPath(); c.ellipse(0, 0, s * 0.3, s * 0.16, 0, 0, 7); c.stroke(); c.restore();
    c.restore();
  }
  function lens(x, y, s, color, a) {       // a magnifier: «inspeccioná»
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(3, s * 0.08); c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, s * 0.36, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x + s * 0.26, y + s * 0.26); c.lineTo(x + s * 0.6, y + s * 0.6); c.stroke(); c.restore();
  }
  function pill(x, y, w, h, label, color, a, filled) {   // an outline pill button, label centred
    if (a <= 0) return;
    if (filled) { c.save(); c.globalAlpha *= a * 0.2; c.fillStyle = color; rrect(x, y, w, h, h / 2); c.fill(); c.restore(); }
    box(x, y, w, h, h / 2, color, a, filled ? 4 : 2.5);
    mono(label, x + w / 2, y + h / 2 + 10, 28, color, a, 'center');
  }
  function say(x, y, w, html, color, a, size, right, lw) {   // a chat bubble that wraps its text; returns its height
    if (a <= 0) return 0; size = size || 28;
    c.save(); c.globalAlpha *= 0; var h = textBlock(c, html, x + 28, y + 50, w - 56, size, color, 'left', true); c.restore();
    var bh = h + 44;
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = lw || 3; rrect(x, y, w, bh, 26); c.stroke();
    var tx = right ? x + w - 60 : x + 60; c.beginPath(); c.moveTo(tx - 16, y + bh); c.lineTo(tx + (right ? 22 : -22), y + bh + 30); c.lineTo(tx + 16, y + bh); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= a; textBlock(c, html, x + 28, y + 50, w - 56, size, color, 'left', true); c.restore();
    return bh;
  }
  function illusX(a, s) { mono(s || L('ILLUSTRATIVE · a drawing, not a screenshot', 'ILUSTRATIVO · dibujo, no captura'), 996, 236, 20, CREAM, a * 0.55, 'right'); }
  var PROMPT_ES = 'Lee https://zacapa.ai/HANDOFF.md y guíame paso a paso. Soy nuevo en la computadora; mis contraseñas y códigos los escribo yo.';
  var PROMPT_EN = 'Read https://zacapa.ai/HANDOFF.md and guide me step by step. I\'m new to computers; I type my own passwords and codes.';
  var ASK_ES = 'Mi copia: github.com/tu-usuario/zacapa-ai. Explicame su README en 3 líneas y proponé un cambio chico. Yo decido.';
  var ASK_EN = 'My copy: github.com/your-username/zacapa-ai. Explain its README in 3 lines and propose one small change. I decide.';
  function chatWin(a, urlTail) { win(70, 250, 940, 1230, ['', 'chatgpt.com', urlTail || ''], a); illusX(a, L('ILLUSTRATIVE · a drawing of a chat, not a screenshot', 'ILUSTRATIVO · dibujo de un chat, no captura')); }
  function promptBubble(y, a, size) { return say(250, y, 720, L(PROMPT_EN, PROMPT_ES).replace('HANDOFF.md', '<b>HANDOFF.md</b>'), GOLD, a, size || 27, true); }
  function askBubble(y, a, p) { var s = L(ASK_EN, ASK_ES); return say(190, y, 780, typed(s, p), GOLD, a, 27, true, 3.5); }

  var DRAW = {
    title: function (u, t) {
      var tip = stroke(c, G.talk, k(0.2, 2.9), CREAM, 5); pen(c, tip);
      dots3(380, 1150, GOLD, k(1.4, 1.8)); agentIcon(800, 1330, 90, GOLD, k(2.4, 2.9));
      mono('OSW · 04', 540, 380, 40, GOLD, k(0.2, 0.7), 'center');
      serif(L('Talk', 'Conversá'), 540, 650, 150, CREAM, k(0.4, 1.0), true, 'center');
      serif(L('with an agent, about your copy', 'con un agente, sobre tu copia'), 540, 750, 52, CREAM, k(0.8, 1.4), false, 'center');
      mono(L('Serie · OSW · step 3 of 5', 'Serie · OSW · paso 3 de 5'), 540, 440, 26, CREAM, 0.7 * k(1.4, 2.0), 'center');
      mono('æ://motion_pictures/osw-04-conversa-es', 540, 300, 22, GOLD, 0.6 * k(0.8, 1.4), 'center');
    },
    why: function (u, t) {
      stroke(c, G.trunkW, k(0.0, 0.8), CREAM, 5);
      var tip = stroke(c, G.branchW, k(0.4, 1.6), GOLD, 5); pen(c, tip);
      node(250, 420, 14, CREAM, k(0.5, 0.9)); node(700, 420, 14, GOLD, k(1.4, 1.8));
      mono('LutheranInstitute/zacapa-ai', 250, 370, 22, CREAM, k(0.5, 1.0), 'center');
      mono(L('your-username/zacapa-ai', 'tu-usuario/zacapa-ai'), 700, 370, 22, GOLD, k(1.4, 1.9), 'center');
      mono(L('episode 03: you forked it', 'episodio 03: la forkeaste'), 700, 960, 22, CREAM, k(1.0, 1.5) * 0.7, 'center');
      // from your copy, a conversation: you ask, the agent answers
      var b = k(2.0, 2.6);
      person(250, 1240, 120, CREAM, b); mono(L('you', 'vos'), 250, 1370, 26, CREAM, b, 'center');
      agentIcon(830, 1200, 120, GOLD, k(2.4, 3.0)); mono(L('an agent', 'un agente'), 830, 1370, 26, GOLD, k(2.4, 3.0), 'center');
      bubble(340, 1050, 300, 110, GOLD, k(2.6, 3.1), true); mono('?', 490, 1122, 56, GOLD, k(2.7, 3.2), 'center');
      bubble(460, 1250, 280, 100, CREAM, k(3.2, 3.7), false); dots3(600, 1300, CREAM, k(3.3, 3.8));
      c.save(); c.globalAlpha *= k(2.8, 3.3) * 0.6; c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(700, 440); c.quadraticCurveTo(760, 800, 830, 1110); c.stroke(); c.restore();
      src(L('the conversation is about YOUR copy', 'la conversación es sobre TU copia'), k(3.0, 3.6), 1500);
    },
    ac: function (u, t) {
      var a = k(0, 0.5);
      win(70, 250, 940, 1230, ['', 'zacapa.ai', L('/en/ · footer', ' · abajo')], a);
      illusX(a, L('ILLUSTRATIVE · a drawing of the real page', 'ILUSTRATIVO · dibujo de la página real'));
      mono(L('>_ Agents share links; people enroll.', '>_ Los agentes comparten enlaces;'), 110, 400, 24, CREAM, k(0.2, 0.7) * 0.7);
      if (lang !== 'en') mono('las personas se inscriben.', 110, 436, 24, CREAM, k(0.2, 0.7) * 0.7);
      // the gold pill: ⛓ Agent Connect
      var p = k(0.5, 1.0);
      c.save(); c.globalAlpha *= p * 0.9; c.fillStyle = GOLD; rrect(110, 480, 420, 86, 43); c.fill(); c.restore();
      c.save(); c.globalAlpha *= p; c.fillStyle = INK; c.beginPath(); c.arc(160, 523, 26, 0, 7); c.fill(); c.restore(); chain(160, 523, 34, GOLD, p);
      c.save(); c.globalAlpha *= p; c.font = 'bold 34px ' + MONO; c.fillStyle = INK; c.fillText('Agent Connect', 204, 535); c.restore();
      serif(L('Point your agents at us', 'Apunta tus agentes hacia nosotros'), 110, 630, 40, CREAM, k(0.8, 1.3), true);
      // the three buttons (real labels, commit 6531381)
      var tested = ss(S0 + 4.5, S0 + 5.0, t), B = [[L('Open in ChatGPT', 'Abrir en ChatGPT'), 700], [L('Open in Claude', 'Abrir en Claude'), 820], [L('Share on WhatsApp', 'Compartir por WhatsApp'), 940]];
      B.forEach(function (b, i) {
        var ba = k(1.6 + i * 0.35, 2.0 + i * 0.35) * (i && tested ? 1 - 0.55 * tested : 1);
        pill(110, b[1], 560, 90, b[0], i ? CREAM : GOLD, ba, !i && t > 14.2);
      });
      if (tested > 0) {
        tickmark(730, 745, 40, GOLD, tested); mono(L('tested', 'probado'), 770, 757, 28, GOLD, tested);
        mono(L('not tested yet', 'sin probar aún'), 700, 877, 26, CREAM, ss(15.1, 15.5, t) * 0.8);
        mono(L('not tested yet', 'sin probar aún'), 700, 997, 26, CREAM, ss(15.4, 15.8, t) * 0.8);
      }
      tap(390, 745, (t - 14.2) / 0.8, a);
      mono(L('each button carries the same request:', 'cada botón lleva el mismo pedido:'), 110, 1120, 24, CREAM, k(2.8, 3.3) * 0.8);
      mono('«…zacapa.ai/HANDOFF.md…»', 110, 1160, 26, GOLD, k(3.0, 3.5));
      mono(L('WhatsApp shares the campus link instead', 'WhatsApp comparte el enlace del campus'), 110, 1220, 22, CREAM, k(3.2, 3.7) * 0.6);
      src('zacapa.ai · Agent Connect · LutheranInstitute/zacapa-ai 6531381', a, 1530);
    },
    prompt: function (u, t) {
      var a = k(0, 0.5);
      chatWin(a, '/?q=…');
      mono(L('the button opens the chat with this already written:', 'el botón abre el chat con esto ya escrito:'), 110, 400, 22, CREAM, k(0.2, 0.7) * 0.75);
      var h = promptBubble(440, k(0.4, 1.0), 29);
      // HANDOFF.md, the file the agent is asked to read
      var f = k(2.6, 3.1);
      fileBox(110, 900, 860, 300, 'HANDOFF.md', 'zacapa.ai/HANDOFF.md · Agent Connect · Handoff', CREAM, f);
      serif(L('«Go with the person, at their pace…', '«Acompaña a la persona, a su ritmo…'), 140, 1010, 38, CREAM, f, true);
      serif(L('One step at a time.»', 'Un paso a la vez.»'), 140, 1060, 38, GOLD, f, true);
      mono(L('your passwords and codes: you type them', 'contraseñas y códigos: los escribís vos'), 140, 1130, 22, CREAM, f * 0.8);
      dots3(120, 1290, CREAM, k(1.4, 1.8) * (0.5 + 0.5 * Math.sin(t * 6)));
      src(L('zacapa-ai i18n.json · ac_prompt (en)', 'zacapa-ai i18n.json · ac_prompt (es)'), a, 1530);
    },
    ask: function (u, t) {
      var a = k(0, 0.5);
      chatWin(a, '');
      // the first request scrolls up, dimmed
      c.save(); rrect(72, 326, 936, 1150, 20); c.clip(); c.globalAlpha *= 0.35; promptBubble(350 - 80 * k(0, 0.6), a, 22); c.restore();
      mono(L('now YOUR question, about YOUR copy:', 'ahora TU pregunta, sobre TU copia:'), 110, 650, 24, GOLD, k(0.3, 0.8));
      askBubble(690, a * ss(S0 + 0.8, S0 + 1.1, t), (t - (S0 + 0.9)) / 4.2);
      var g = k(3.6, 4.2);
      [[L('1 file', '1 archivo'), 160], [L('1 small change', '1 cambio chico'), 440], [L('you decide', 'vos decidís'), 760]].forEach(function (q, i) {
        var b = k(3.6 + i * 0.35, 4.0 + i * 0.35); chip(q[1] - 50, 1200, q[0], i === 2 ? GOLD : CREAM, b, 26);
      });
      mono(L('a good question: small, about your own file', 'una buena pregunta: chica, sobre tu propio archivo'), 540, 1300, 22, CREAM, g * 0.7, 'center');
      src(L('CURRICULUM.md · module 2 · Study: «your assistant translates and explains»', 'CURRICULUM.md · módulo 2 · Estudiar: «Tu asistente traduce y explica»'), a, 1530);
    },
    answer: function (u, t) {
      var a = k(0, 0.5);
      chatWin(a, '');
      c.save(); rrect(72, 326, 936, 1150, 20); c.clip(); c.globalAlpha *= 0.35; say(190, 290, 780, L(ASK_EN, ASK_ES), GOLD, a, 22, true); c.restore();
      agentIcon(130, 560, 60, CREAM, k(0.3, 0.7));
      var ans = L('1 · It is the page of Nurturing Little Lives A.C., in Zacapa.<br>2 · It explains how to enroll in the Diplomado.<br>3 · Code MIT; content CC BY 4.0.<br><b>Proposal: add one line with your name and your city.</b>',
                  '1 · Es la página de Nurturing Little Lives A.C., en Zacapa.<br>2 · Explica cómo inscribirte en el Diplomado.<br>3 · Código MIT; contenido CC BY 4.0.<br><b>Propuesta: agregá una línea con tu nombre y tu ciudad.</b>');
      say(180, 540, 800, ans, CREAM, k(0.4, 1.0), 27, false);
      mono(L('example answer · the agent touched nothing', 'respuesta de ejemplo · el agente no tocó nada'), 540, 1020, 22, CREAM, k(1.2, 1.7) * 0.7, 'center');
      // the stamp: it informs, it does not authorize
      var s = k(2.9, 3.3);
      if (s > 0) {
        c.save(); c.globalAlpha *= s; c.translate(540, 1200); c.rotate(RM ? 0 : -0.06 * (1 - s) - 0.04); c.strokeStyle = GOLD; c.lineWidth = 5; rrect(-380, -70, 760, 140, 14); c.stroke(); c.restore();
        var w1s = L('INFORMS', 'INFORMA'), w2s = L('AUTHORIZES NOTHING', 'NO AUTORIZA'), fz = lang === 'en' ? 36 : 46;
        c.save(); c.font = fz + 'px ' + MONO; var w1 = c.measureText(w1s + '  ·  ').width, w2 = c.measureText(w2s).width; c.restore();
        c.save(); c.translate(540, 1200); c.rotate(-0.04); var x0 = -(w1 + w2) / 2;
        mono(w1s + '  ·', x0, 16, fz, GOLD, s); mono(w2s, x0 + w1, 16, fz, CREAM, ss(S0 + 4.1, S0 + 4.5, t)); c.restore();
      }
      src('HANDOFF.md · «Evidence ≠ Authority. La supervisión informa; la persona decide.»', a, 1530);
    },
    decide: function (u, t) {
      var a = k(0, 0.5);
      serif(L('You decide.', 'Vos decidís.'), 540, 400, 110, GOLD, k(0.1, 0.6), true, 'center');
      person(540, 700, 150, CREAM, k(0.2, 0.7));
      var O = [[L('make the change', 'hacés el cambio'), 34.8, GOLD], [L('leave it', 'lo dejás'), 35.7, CREAM], [L('ask again', 'preguntás otra vez'), 36.5, CREAM]];
      O.forEach(function (o, i) {
        var b = ss(o[1] - 0.2, o[1] + 0.3, t), y = 900 + i * 130;
        box(170, y, 740, 100, 18, o[2], b, i ? 2.5 : 4);
        mono(o[0], 540, y + 62, 34, o[2], b, 'center');
        if (!i) pencil(230, y + 50, 44, GOLD, b);
        if (i === 2) { c.save(); c.globalAlpha *= b; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(240, y + 50, 20, 0.6, 5.6); c.stroke(); c.restore(); }
      });
      var cy = k(1.2, 1.7) * 0.85;
      mono(L('agent proposes → person checks', 'el agente propone → la persona comprueba'), 540, 1340, 24, CREAM, cy, 'center');
      mono(L('→ person decides → community learns', '→ la persona decide → la comunidad aprende'), 540, 1378, 24, GOLD, cy, 'center');
      src(L('HANDOFF.md · «El ciclo» (the cycle)', 'HANDOFF.md · «El ciclo»'), a, 1530);
    },
    rule: function (u, t) {
      var a = k(0, 0.5);
      fileBox(90, 280, 900, 560, 'HANDOFF.md', L('LutheranInstitute/zacapa-ai · Wait for a person', 'LutheranInstitute/zacapa-ai · Espera a una persona'), CREAM, a);
      var q = [['«Publicar, hacer merge,', 'o escribir en el Classroom:', 'solo el docente.»'], ['«Calificar: nadie más', 'que el docente.»']];
      q[0].forEach(function (s, i) { serif(s, 140, 420 + i * 54, 42, i === 2 ? GOLD : CREAM, k(0.4 + i * 0.3, 0.9 + i * 0.3), true); });
      q[1].forEach(function (s, i) { serif(s, 140, 640 + i * 54, 42, i === 1 ? GOLD : CREAM, k(2.6 + i * 0.3, 3.1 + i * 0.3), true); });
      if (lang === 'en') { mono('publishing, merging or writing in the Classroom: only the teacher', 540, 880, 20, CREAM, a * 0.7, 'center'); mono('grading: nobody but the teacher', 540, 910, 20, CREAM, a * 0.7, 'center'); }
      // three roles, side by side
      var R = [[220, L('the teacher', 'el docente'), L('publish · merge · grade', 'publica · merge · califica'), GOLD, 1.6], [540, L('the agent', 'el agente'), L('explains · proposes', 'explica · propone'), CREAM, 2.2], [860, L('you', 'vos'), L('decide on your copy', 'decidís en tu copia'), CREAM, 2.8]];
      R.forEach(function (r) {
        var b = k(r[4], r[4] + 0.5);
        if (r[0] === 540) agentIcon(540, 1110, 120, r[3], b); else person(r[0], 1130, 110, r[3], b);
        mono(r[1], r[0], 1260, 26, r[3], b, 'center'); mono(r[2], r[0], 1300, 19, CREAM, b * 0.75, 'center');
      });
      forkIcon(950, 1080, 36, GOLD, k(3.0, 3.4));
      src(L('HANDOFF.md · «You may do alone»: explain, translate, give examples', 'HANDOFF.md · «Puedes hacer solo»: explicar, traducir, dar ejemplos'), a, 1470); src(L('«Wait for a person»: publish, merge, Classroom, grading', '«Espera a una persona»: publicar, merge, Classroom, calificar'), a, 1505);
    },
    reto: function (u, t) {
      var a = k(0, 0.5);
      serif(L('Challenge', 'Reto'), 540, 330, 90, CREAM, k(0.1, 0.6), true, 'center');
      var p = draw(k(0.4, 4.6));
      c.save(); c.globalAlpha *= a * 0.3; c.strokeStyle = CREAM; c.lineWidth = 6; c.beginPath(); c.arc(540, 600, 170, 0, 7); c.stroke(); c.restore();
      if (p > 0) { c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(540, 600, 170, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.stroke(); c.restore(); }
      serif('15', 540, 640, 130, GOLD, k(0.3, 0.8), false, 'center'); mono('min', 540, 690, 28, CREAM, k(0.3, 0.8), 'center');
      var parts = [[3, L('observe', 'observar'), L('read your README', 'leé tu README')], [7, L('practice', 'practicar'), L('ask · decide', 'preguntá · decidí')], [5, L('teach', 'enseñar'), L('tell someone', 'contáselo a alguien')]];
      var bx = 90, bw = 900, acc = 0;
      parts.forEach(function (q, i) {
        var x = bx + bw * acc / 15, w = bw * q[0] / 15 - 10, b = k(0.9 + i * 0.6, 1.3 + i * 0.6); acc += q[0];
        box(x, 880, w, 70, 12, i === 1 ? GOLD : CREAM, b, 3); mono(String(q[0]), x + w / 2, 926, 32, i === 1 ? GOLD : CREAM, b, 'center');
        mono(q[1], x + w / 2, 1000, 26, i === 1 ? GOLD : CREAM, b, 'center');
        mono(q[2], x + w / 2, 1040, 19, CREAM, b * 0.8, 'center');
      });
      mono(L('1 · zacapa.ai → Agent Connect → Open in ChatGPT', '1 · zacapa.ai → Agent Connect → Abrir en ChatGPT'), 100, 1150, 24, CREAM, k(2.4, 2.8));
      mono(L('2 · Ask: explain 1 file of your copy,', '2 · Pedí: explicá 1 archivo de tu copia'), 100, 1200, 24, CREAM, k(2.8, 3.2));
      mono(L('    and propose 1 small change', '    y proponé 1 cambio chico'), 100, 1236, 24, CREAM, k(2.8, 3.2));
      mono(L('3 · You decide, then teach it to someone', '3 · Decidí vos, y enseñáselo a alguien'), 100, 1286, 24, GOLD, k(3.2, 3.6));
      mono(L('from your phone · no cost', 'desde el celular · sin costo'), 540, 1370, 24, CREAM, k(3.6, 4.0) * 0.8, 'center');
      src(L('zacapa-ai · CURRICULUM.md · module 2 · Study', 'zacapa-ai · CURRICULUM.md · módulo 2 · Estudiar'), a, 1470); src(L('0–3 observe · 3–10 practice · 10–15 teach', '0–3 observar · 3–10 practicar · 10–15 enseñar'), a, 1505);
    },
    next: function (u, t) {
      var a = k(0, 0.4);
      var steps = [['02', L('duplicate', 'duplicá')], ['03', L('fork', 'forkeá')], ['04', L('talk', 'conversá')], ['··', L('inspect', 'inspeccioná')], ['··', L('teach', 'enseñá')]];
      steps.forEach(function (s, i) {
        var y = 430 + i * 74, on = i === 3, done = i < 3;
        mono(s[0], 300, y, 28, on ? GOLD : CREAM, a * (on ? 1 : 0.55));
        mono(s[1], 380, y, 34, on ? GOLD : CREAM, a * (on ? 1 : 0.55));
        if (done) tickmark(720, y - 10, 30, CREAM, a * 0.55);
      });
      lens(540, 1020, 220, GOLD, k(0.3, 0.8));
      serif(L('Inspect.', 'Inspeccioná.'), 540, 1330, 96, CREAM, k(0.5, 1.0), true, 'center');
      mono(L('coming soon', 'próximamente'), 540, 1440, 26, CREAM, k(0.8, 1.2) * 0.7, 'center');
    },
    close: function (u, t) {
      serif(L('The agent proposes.', 'El agente propone.'), 540, 560, 76, CREAM, k(0.2, 0.7), false, 'center');
      serif(L('You decide.', 'Vos decidís.'), 540, 680, 92, GOLD, k(1.3, 1.8), true, 'center');
      var tip = stroke(c, G.talk, RM ? 1 : k(0.0, 2.2), CREAM, 4); if (!RM) pen(c, tip);
      agentIcon(800, 1330, 80, GOLD, k(0.6, 1.0));
      mono('#CONVERSA · #opensourceware', 540, 1500, 30, GOLD, k(1.6, 2.1), 'center');
      mono('Evidence ≠ Authority', 540, 1545, 24, CREAM, 0.6 * k(1.8, 2.3), 'center');
    },
    aedude: function (u, t) {
      c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var lp = draw(k(0.05, 0.9)), la = 1 - k(1.0, 1.4);
      if (lp > 0) { c.save(); c.globalAlpha *= la; c.font = '520px ' + SERIF; c.textAlign = 'center'; c.strokeStyle = CREAM; c.lineWidth = 4; c.setLineDash([2600 * lp, 2600]); c.strokeText('æ', 540, 1110); c.restore(); }
      var a = k(0.7, 1.2) * (1 - k(2.6, 3.1)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < S0 + 1.3 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) { c.save(); c.globalAlpha *= a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore(); }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#CONVERSA'): L:// emblem, separate from æ dude
      var a = k(0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#CONVERSA', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  function frame(t) {
    t = clamp(t, 0, T);
    c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.textAlign = 'left';
    bg(t);
    SCENES.forEach(function (s) {
      var a = fade(t, s[0], s[1]);
      if (a <= 0) return;
      c.globalAlpha = a; S0 = s[0]; T_now = t;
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
    for (i = 0; i * 3.75 < 53.0; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 53.9); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.slice(1, 10).forEach(function (s, k) { events.push([s[0] + 0.3, 74 + (k % 3) * 3, 0.06]); });   // one bell per chapter
    events.push([14.25, 83, 0.05], [17.5, 86, 0.04], [31.3, 81, 0.05], [32.4, 88, 0.04], [34.8, 79, 0.04], [35.7, 81, 0.04], [36.5, 83, 0.04], [49.0, 86, 0.05], [52.3, 88, 0.05]);   // tap ChatGPT, the request, INFORMA, NO AUTORIZA, three choices, the lens, «Vos decidís»
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 56.4) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(54.2, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.06, at(Math.max(54.8, hs + 0.1))); hg.gain.setValueAtTime(0.06, at(56.0)); hg.gain.linearRampToValueAtTime(0, at(56.4));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(56.5));
    }
    if (from < T) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(56.4, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(57.1, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(T));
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
