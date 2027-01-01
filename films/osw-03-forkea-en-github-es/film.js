// OSW · 03 · Forkeá en GitHub — live HTML film · æ://motion_pictures/osw-03-forkea-en-github-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Serie · OSW, episode 03 (duplicá → forkeá → conversá → inspeccioná → enseñá). Practice repo: LutheranInstitute/zacapa-ai
// (public; code MIT, content CC BY 4.0). Steps checked against docs.github.com (Fork a repository; Editing files).
// The GitHub UI is drawn in line, not screenshots: forms are illustrative. Class rule quoted from zacapa-ai HANDOFF.md.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), rendered on CPU into assets/voz.m4a.
'use strict';
(function () {
  var T = 60.0;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'osw-03-forkea-en-github-es';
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
    [0.3, 4.27, "sub", "OSW, episodio tres: <b>forkeá en GitHub.</b>"],
    [4.25, 9.19, "sub", "Un fork es <b>tu propia copia</b> de un repositorio. Cambiás lo tuyo sin tocar el original."],
    [9.17, 13.79, "sub", "Practicamos con el campus de la clase: <b>zacapa-ai</b>, público y libre."],
    [13.77, 15.78, "sub", "Arriba a la derecha, tocá <b>Fork.</b>"],
    [15.76, 21.09, "sub", "Dueño: tu cuenta. El nombre queda igual. Tocá <b>Create fork.</b>"],
    [21.07, 26.47, "sub", "Listo: <b>tu-usuario/zacapa-ai</b> existe, y dice de dónde viene."],
    [26.45, 29.77, "sub", "Abrí el README, tocá el lápiz y <b>cambiá una línea.</b>"],
    [29.75, 34.06, "sub", "<b>Commit changes</b>, con un mensaje claro. El cambio queda en tu copia."],
    [34.04, 39.89, "sub", "Regla de la clase: publicar en el Classroom, hacer merge y calificar <b>son del docente.</b>"],
    [39.87, 44.63, "sub", "Reto de quince minutos: <b>forkeá, cambiá una línea y mirá tu copia.</b>"],
    [44.61, 47.56, "sub", "Próximo episodio: cuatro, <b>conversá.</b>"],
    [47.54, 53.11, "sub", "En 2026 construimos el puente. <b>En 2027 queremos ver a otros cruzarlo.</b>"],
    [56.9, 60.0, "vtt", "#FORKEA · Lutheran Institute · æ://motion_pictures"]
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    "OSW, episodio tres: <b>forkeá en GitHub.</b>": "OSW, episode three: <b>fork on GitHub.</b>",
    "Un fork es <b>tu propia copia</b> de un repositorio. Cambiás lo tuyo sin tocar el original.": "A fork is <b>your own copy</b> of a repository. You change yours without touching the original.",
    "Practicamos con el campus de la clase: <b>zacapa-ai</b>, público y libre.": "We practice with the class campus: <b>zacapa-ai</b>, public and free.",
    "Arriba a la derecha, tocá <b>Fork.</b>": "Top right, tap <b>Fork.</b>",
    "Dueño: tu cuenta. El nombre queda igual. Tocá <b>Create fork.</b>": "Owner: your account. The name stays the same. Tap <b>Create fork.</b>",
    "Listo: <b>tu-usuario/zacapa-ai</b> existe, y dice de dónde viene.": "Done: <b>your-username/zacapa-ai</b> exists, and it says where it came from.",
    "Abrí el README, tocá el lápiz y <b>cambiá una línea.</b>": "Open the README, tap the pencil and <b>change one line.</b>",
    "<b>Commit changes</b>, con un mensaje claro. El cambio queda en tu copia.": "<b>Commit changes</b>, with a clear message. The change stays in your copy.",
    "Regla de la clase: publicar en el Classroom, hacer merge y calificar <b>son del docente.</b>": "Class rule: publishing to the Classroom, merging and grading <b>belong to the teacher.</b>",
    "Reto de quince minutos: <b>forkeá, cambiá una línea y mirá tu copia.</b>": "Fifteen-minute challenge: <b>fork, change one line and look at your copy.</b>",
    "Próximo episodio: cuatro, <b>conversá.</b>": "Next episode: four, <b>talk.</b>",
    "En 2026 construimos el puente. <b>En 2027 queremos ver a otros cruzarlo.</b>": "In 2026 we built the bridge. <b>In 2027 we want to see others cross it.</b>"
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
    [0, 4.3, 'title', '', ''],
    [4.15, 9.2, 'what', '01 / QUÉ ES UN FORK', '01 / WHAT A FORK IS'],
    [9.05, 13.8, 'repo', '02 / EL CAMPUS DE LA CLASE', '02 / THE CLASS CAMPUS'],
    [13.65, 21.1, 'fork', '03 / FORK → CREATE FORK', '03 / FORK → CREATE FORK'],
    [20.95, 26.5, 'done', '04 / TU COPIA', '04 / YOUR COPY'],
    [26.35, 34.05, 'edit', '05 / UNA LÍNEA', '05 / ONE LINE'],
    [33.9, 39.9, 'rule', '06 / REGLA DE LA CLASE', '06 / CLASS RULE'],
    [39.75, 44.65, 'reto', '07 / RETO · 15 MIN', '07 / CHALLENGE · 15 MIN'],
    [44.5, 47.6, 'next', 'PRÓXIMO · 04', 'NEXT · 04'],
    [47.45, 53.6, 'close', '', ''],
    [53.45, 56.7, 'aedude', '', ''],
    [56.55, 60.0, 'card', '', '']
  ];
  var S0 = 0, T_now = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }   // ss() relative to the scene start

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // the fork in one line: a trunk that splits, the branch curving away (title)
    G.trunkT = withLen([[540, 1480], [540, 860]]);
    G.branchT = withLen(spline([[540, 1330], [560, 1240], [700, 1170], [800, 1080], [830, 980], [830, 860]], 12));
    // the graph for «tu copia» (original straight, copy branching right)
    G.trunkD = withLen([[260, 1440], [260, 1010]]);
    G.branchD = withLen(spline([[260, 1380], [300, 1290], [520, 1240], [760, 1180], [820, 1090], [820, 1010]], 12));
    // what: same trunk/branch, smaller, in the upper half
    G.trunkW = withLen([[300, 1420], [300, 560]]);
    G.branchW = withLen(spline([[300, 1240], [340, 1140], [560, 1060], [740, 980], [790, 860], [790, 560]], 12));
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
  var FILES = ['.github/', 'assets/', 'doors/', 'AGENTS.md', 'CURRICULUM.md', 'HANDOFF.md', 'LICENSE', 'README.md', 'index.html', 'llms.txt'];

  var DRAW = {
    title: function (u, t) {
      var tip = stroke(c, G.trunkT, k(0.1, 1.6), CREAM, 5); pen(c, tip);
      var tip2 = stroke(c, G.branchT, k(1.2, 2.8), GOLD, 5); pen(c, tip2);
      node(540, 860, 16, CREAM, k(1.4, 1.8)); node(830, 860, 16, GOLD, k(2.6, 3.0));
      mono('OSW · 03', 540, 380, 40, GOLD, k(0.2, 0.7), 'center');
      serif(L('Fork', 'Forkeá'), 540, 640, 150, CREAM, k(0.4, 1.0), true, 'center');
      serif(L('on GitHub', 'en GitHub'), 540, 750, 84, CREAM, k(0.8, 1.4), false, 'center');
      mono(L('Serie · OSW · step 2 of 5', 'Serie · OSW · paso 2 de 5'), 540, 440, 26, CREAM, 0.7 * k(1.4, 2.0), 'center');
      mono('æ://motion_pictures/osw-03-forkea-en-github-es', 540, 300, 22, GOLD, 0.6 * k(0.8, 1.4), 'center');
    },
    what: function (u, t) {
      stroke(c, G.trunkW, k(0.0, 1.0), CREAM, 5);
      var tip = stroke(c, G.branchW, k(0.7, 2.2), GOLD, 5); pen(c, tip);
      node(300, 560, 16, CREAM, k(0.6, 1.0)); node(790, 560, 16, GOLD, k(2.0, 2.4));
      mono(L('the original', 'el original'), 300, 500, 28, CREAM, k(0.4, 0.9), 'center');
      mono(L('your copy', 'tu copia'), 790, 500, 28, GOLD, k(1.9, 2.4), 'center');
      // the original stays as it is; the change lives on your branch
      var b = k(2.8, 3.4);
      box(560, 660, 180, 90, 14, GOLD, b, 3); mono(L('change', 'cambio'), 650, 716, 26, GOLD, b, 'center'); c.save(); c.globalAlpha *= b; c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(740, 705); c.lineTo(782, 705); c.stroke(); c.restore();
      tickmark(345, 860, 40, CREAM, k(3.6, 4.0)); mono(L('untouched', 'sin tocar'), 380, 875, 26, CREAM, k(3.6, 4.0));
      src(L('docs.github.com · About forks: propose changes', 'docs.github.com · un fork: proponer cambios'), k(1.0, 1.6), 1500);
      src(L('without affecting the upstream repository', 'sin afectar el repositorio original'), k(1.0, 1.6), 1530);
    },
    repo: function (u, t) {
      var a = k(0, 0.5);
      win(70, 250, 940, 1200, ['github.com/', 'LutheranInstitute/zacapa-ai', ''], a);
      repoHead(110, 400, 'LutheranInstitute', k(0.3, 0.8));
      FILES.forEach(function (f, i) { var y = 520 + i * 62; c.save(); c.globalAlpha *= a * 0.35; c.strokeStyle = CREAM; c.lineWidth = 1.5; c.beginPath(); c.moveTo(110, y + 22); c.lineTo(970, y + 22); c.stroke(); c.restore();
        mono(f, 130, y, 26, f === 'HANDOFF.md' || f === 'LICENSE' ? GOLD : CREAM, k(0.5 + i * 0.08, 0.9 + i * 0.08)); });
      var b = k(2.0, 2.5);
      chip(110, 1230, L('code · MIT', 'código · MIT'), GOLD, b, 30);
      chip(470, 1230, L('content · CC BY 4.0', 'contenido · CC BY 4.0'), GOLD, k(2.3, 2.8), 30);
      mono(L('HANDOFF.md, step 4: «…make a fork of', 'HANDOFF.md, paso 4: «…que haga fork de'), 110, 1330, 24, CREAM, k(3.0, 3.5));
      mono('github.com/LutheranInstitute/zacapa-ai»', 110, 1368, 24, CREAM, k(3.0, 3.5));
      illus(a);
      src('github.com/LutheranInstitute/zacapa-ai · LICENSE · HANDOFF.md', k(1.0, 1.5));
    },
    fork: function (u, t) {
      var a = k(0, 0.5), f2 = ss(15.9, 16.4, t);         // at 15.86 s the form replaces the repo page
      win(70, 250, 940, 1200, f2 < 0.5 ? ['github.com/', 'LutheranInstitute/zacapa-ai', ''] : ['github.com/', 'LutheranInstitute/zacapa-ai', '/fork'], a);
      var p1 = a * (1 - f2);
      if (p1 > 0) {
        repoHead(110, 400, 'LutheranInstitute', p1);
        ghBtn(300, 470, 200, 70, 'Watch', CREAM, p1, false, eye);
        ghBtn(520, 470, 200, 70, 'Fork', GOLD, p1, ss(14.6, 14.9, t) > 0, forkIcon);
        ghBtn(740, 470, 200, 70, 'Star', CREAM, p1, false, star);
        FILES.slice(0, 7).forEach(function (f, i) { mono(f, 130, 640 + i * 62, 26, CREAM, p1 * 0.6); });
        tap(620, 505, (t - 14.7) / 0.8, p1);
        mono(L('top right', 'arriba a la derecha'), 620, 600, 24, GOLD, p1 * ss(14.2, 14.6, t), 'center');
      }
      if (f2 > 0) {
        var A = a * f2;
        serif(L('Create a new fork', 'Create a new fork'), 110, 420, 50, CREAM, A);
        mono(L('(GitHub shows it in English)', '(GitHub lo muestra en inglés)'), 110, 462, 22, CREAM, A * 0.6);
        field(110, 540, 380, 'Owner *', L('your-username', 'tu-usuario'), A * ss(16.2, 16.6, t), ss(16.6, 17.2, t) > 0 && t < 18.2, true);
        mono('/', 515, 604, 34, CREAM, A * ss(16.2, 16.6, t));
        field(550, 540, 420, 'Repository name *', 'zacapa-ai', A * ss(17.4, 17.9, t), t >= 18.0 && t < 19.2);
        mono(L('same name: it stays', 'el nombre queda igual'), 550, 680, 22, GOLD, A * ss(18.0, 18.5, t) * (1 - ss(19.2, 19.6, t)));
        field(110, 740, 860, 'Description (optional)', '', A * ss(18.2, 18.7, t) * 0.7, false);
        box(110, 880, 40, 40, 8, CREAM, A * ss(18.4, 18.9, t), 2.5); tickmark(130, 900, 28, CREAM, A * ss(18.6, 19.0, t));
        mono('Copy the main branch only', 170, 910, 24, CREAM, A * ss(18.4, 18.9, t));
        var go = ss(19.0, 19.4, t);
        ghBtn(110, 1000, 360, 80, 'Create fork', GOLD, A * go, t > 19.9, null);
        tap(290, 1040, (t - 20.0) / 0.8, A);
        illus(A);
      }
      src('docs.github.com · Fork a repository', a, 1500); src('Fork → Owner → Repository name → Create fork', a, 1535);
    },
    done: function (u, t) {
      var a = k(0, 0.5);
      win(70, 250, 940, 560, ['github.com/', L('your-username', 'tu-usuario'), '/zacapa-ai'], a);
      repoHead(110, 400, L('your-username', 'tu-usuario'), k(0.2, 0.7), k(1.2, 1.8));
      mono(L('main · same files · your account', 'main · los mismos archivos · tu cuenta'), 110, 520, 24, CREAM, k(0.9, 1.4) * 0.8);
      FILES.slice(0, 3).forEach(function (f, i) { mono(f, 130, 610 + i * 56, 24, CREAM, a * 0.5); });
      // the graph: the original goes on; your copy branches away, and it remembers where it came from
      stroke(c, G.trunkD, k(1.5, 2.6), CREAM, 5);
      var tip = stroke(c, G.branchD, k(2.2, 3.8), GOLD, 5); pen(c, tip);
      node(260, 1010, 14, CREAM, k(2.4, 2.8)); node(820, 1010, 14, GOLD, k(3.6, 4.0));
      mono('LutheranInstitute/zacapa-ai', 260, 960, 22, CREAM, k(2.4, 2.9), 'center');
      mono(L('your-username/zacapa-ai', 'tu-usuario/zacapa-ai'), 820, 960, 22, GOLD, k(3.6, 4.1), 'center');
      serif(L('it exists.', 'existe.'), 620, 1440, 76, GOLD, k(1.0, 1.5), true, 'center');
      illus(a);
      src(L('CURRICULUM.md · module 1 · Copy', 'CURRICULUM.md · módulo 1 · Copiar'), k(1.0, 1.5), 1500); src(L('«tu-usuario/zacapa-ai existe» (it exists)', '«tu-usuario/zacapa-ai existe»'), k(1.0, 1.5), 1535);
    },
    edit: function (u, t) {
      var a = k(0, 0.5), cm = ss(29.9, 30.4, t);                // at 29.85 s the commit dialog opens
      win(70, 250, 940, 1200, ['github.com/', L('your-username', 'tu-usuario'), '/zacapa-ai/blob/main/README.md'], a, 0.8);
      mono('README.md', 110, 400, 32, GOLD, k(0.2, 0.6));
      pencil(950, 388, 40, cm > 0 ? CREAM : GOLD, k(0.6, 1.0)); tap(950, 388, (t - 27.9) / 0.8, a);
      var ed = ss(28.2, 28.6, t), y0 = 500;
      box(110, 440, 860, 520, 12, CREAM, a * 0.6, 2);
      ['# zacapa.ai · Nurturing Little Lives A.C.', '', '**La casa global de', '#opensourceware (OSW).**', ''].forEach(function (s, i) { codeLine(s, 140, y0 + i * 48, CREAM); });
      var newLine = L('Esta es mi copia. La hice yo.', 'Esta es mi copia. La hice yo.');
      if (ed > 0) {
        c.save(); c.globalAlpha *= a * ed * 0.14; c.fillStyle = GOLD; c.fillRect(120, y0 + 5 * 48 - 34, 840, 46); c.restore();
        codeLine(typed(newLine, (t - 28.6) / 1.1), 140, y0 + 5 * 48, GOLD);
        mono('+', 124, y0 + 5 * 48, 25, GOLD, a * ed);
        mono(L('one line', 'una línea'), 960, y0 + 6 * 48 + 6, 24, GOLD, a * ed, 'right');
      }
      codeLine('- Inscríbete en el Diplomado...', 140, y0 + 7 * 48, CREAM);
      if (cm > 0) {
        var A = a * cm;
        c.save(); c.globalAlpha *= A * 0.9; c.fillStyle = INK; rrect(110, 990, 860, 420, 18); c.fill(); c.restore();
        box(110, 990, 860, 420, 18, GOLD, A, 3);
        serif('Commit changes', 140, 1050, 44, CREAM, A);
        field(140, 1090, 800, 'Commit message', typed(L('Cambio una línea del README', 'Cambio una línea del README'), (t - 30.4) / 1.3), A, true);
        c.save(); c.globalAlpha *= A; c.strokeStyle = CREAM; c.lineWidth = 2.5; c.beginPath(); c.arc(160, 1224, 14, 0, 7); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(160, 1224, 7, 0, 7); c.fill(); c.restore();
        mono('Commit directly to the main branch', 190, 1232, 24, CREAM, A);
        ghBtn(140, 1290, 340, 76, 'Commit changes', GOLD, A * ss(31.6, 32.0, t), t > 32.2, null);
        tap(310, 1328, (t - 32.2) / 0.8, A);
        var ok = ss(32.6, 33.1, t);
        tickmark(540, 1326, 34, GOLD, A * ok); mono(L('your copy: +1 commit', 'tu copia: +1 commit'), 580, 1320, 24, GOLD, A * ok);
        mono(L('the original: unchanged', 'el original: igual'), 580, 1354, 24, CREAM, A * ok);
      }
      illus(a);
      src('docs.github.com · Editing files', a, 1500); src(L('pencil → edit → Commit changes…', 'lápiz → editar → Commit changes…'), a, 1535);
    },
    rule: function (u, t) {
      var a = k(0, 0.5);
      fileBox(90, 300, 900, 640, 'HANDOFF.md', L('LutheranInstitute/zacapa-ai · Wait for a person', 'LutheranInstitute/zacapa-ai · Espera a una persona'), CREAM, a);
      var q = [['«Publicar, hacer merge,', 'o escribir en el Classroom:', 'solo el docente.»'], ['«Calificar: nadie más', 'que el docente.»']];
      q[0].forEach(function (s, i) { serif(s, 140, 440 + i * 56, 44, i === 2 ? GOLD : CREAM, k(0.5 + i * 0.3, 1.0 + i * 0.3), true); });
      q[1].forEach(function (s, i) { serif(s, 140, 680 + i * 56, 44, i === 1 ? GOLD : CREAM, k(2.4 + i * 0.3, 2.9 + i * 0.3), true); });
      if (lang === 'en') { mono('publishing, merging or writing in the Classroom: only the teacher', 540, 985, 20, CREAM, a * 0.7, 'center'); mono('grading: nobody but the teacher', 540, 1015, 20, CREAM, a * 0.7, 'center'); }
      // teacher above, you beside your copy
      person(300, 1170, 110, GOLD, k(1.8, 2.3)); mono(L('the teacher', 'el docente'), 300, 1290, 26, GOLD, k(1.8, 2.3), 'center');
      mono('publish · merge · grade', 300, 1330, 20, CREAM, k(1.9, 2.4) * 0.7, 'center');
      person(780, 1170, 110, CREAM, k(3.4, 3.9)); forkIcon(870, 1120, 40, GOLD, k(3.6, 4.0));
      mono(L('you: your copy', 'vos: tu copia'), 780, 1290, 26, CREAM, k(3.4, 3.9), 'center');
      mono(L('you decide when to publish it', 'decidís cuándo publicarla'), 780, 1330, 20, CREAM, k(3.6, 4.1) * 0.7, 'center');
      src('zacapa-ai · HANDOFF.md («Espera a una persona»)', a, 1440); src(L('CURRICULUM.md (Rules): each student decides', 'CURRICULUM.md (Reglas): cada alumno decide'), a, 1472); src(L('when to publish their own copy', 'cuándo publicar su propia copia'), a, 1504);
    },
    reto: function (u, t) {
      var a = k(0, 0.5);
      serif(L('Challenge', 'Reto'), 540, 330, 90, CREAM, k(0.1, 0.6), true, 'center');
      // the 15-minute clock, drawn as one gold line
      var p = draw(k(0.4, 4.2));
      c.save(); c.globalAlpha *= a * 0.3; c.strokeStyle = CREAM; c.lineWidth = 6; c.beginPath(); c.arc(540, 600, 170, 0, 7); c.stroke(); c.restore();
      if (p > 0) { c.save(); c.globalAlpha *= a; c.strokeStyle = GOLD; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(540, 600, 170, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.stroke(); c.restore(); }
      serif('15', 540, 640, 130, GOLD, k(0.3, 0.8), false, 'center'); mono('min', 540, 690, 28, CREAM, k(0.3, 0.8), 'center');
      var parts = [[3, L('observe', 'observar'), L('README, LICENSE', 'README, LICENSE')], [7, L('practice', 'practicar'), L('fork · 1 line · commit', 'fork · 1 línea · commit')], [5, L('teach', 'enseñar'), L('show your copy', 'mostrá tu copia')]];
      var bx = 90, bw = 900, acc = 0;
      parts.forEach(function (q, i) {
        var x = bx + bw * acc / 15, w = bw * q[0] / 15 - 10, b = k(0.9 + i * 0.5, 1.3 + i * 0.5); acc += q[0];
        box(x, 880, w, 70, 12, i === 1 ? GOLD : CREAM, b, 3); mono(String(q[0]), x + w / 2, 926, 32, i === 1 ? GOLD : CREAM, b, 'center');
        mono(q[1], x + w / 2, 1000, 26, i === 1 ? GOLD : CREAM, b, 'center');
        mono(q[2], x + w / 2, 1040, i === 1 ? 20 : 19, CREAM, b * 0.8, 'center');
      });
      mono(L('1 · Fork LutheranInstitute/zacapa-ai', '1 · Forkeá LutheranInstitute/zacapa-ai'), 110, 1150, 26, CREAM, k(2.4, 2.8));
      mono(L('2 · Change one line of the README', '2 · Cambiá una línea del README'), 110, 1200, 26, CREAM, k(2.8, 3.2));
      mono(L('3 · Look at your copy: your-username/zacapa-ai', '3 · Mirá tu copia: tu-usuario/zacapa-ai'), 110, 1250, 26, GOLD, k(3.2, 3.6));
      mono(L('on your own · from your phone · no cost', 'a solas · desde el celular · sin costo'), 540, 1340, 24, CREAM, k(3.6, 4.0) * 0.8, 'center');
      src('zacapa-ai · CURRICULUM.md', a, 1440); src(L('0–3 observe · 3–10 practice · 10–15 teach', '0–3 observar · 3–10 practicar · 10–15 enseñar'), a, 1472);
    },
    next: function (u, t) {
      var a = k(0, 0.5);
      var steps = [['02', L('duplicate', 'duplicá')], ['03', L('fork', 'forkeá')], ['04', L('talk', 'conversá')], ['··', L('inspect', 'inspeccioná')], ['··', L('teach', 'enseñá')]];
      steps.forEach(function (s, i) {
        var y = 430 + i * 74, on = i === 2, done = i < 2;
        mono(s[0], 300, y, 28, on ? GOLD : CREAM, a * (on ? 1 : 0.55));
        mono(s[1], 380, y, 34, on ? GOLD : CREAM, a * (on ? 1 : 0.55));
        if (done) tickmark(720, y - 10, 30, CREAM, a * 0.55);
      });
      bubble(160, 900, 480, 170, CREAM, k(0.6, 1.1), false);
      bubble(440, 1120, 480, 170, GOLD, k(1.0, 1.5), true);
      serif(L('Talk.', 'Conversá.'), 400, 1010, 80, CREAM, k(0.8, 1.3), true, 'center');
      mono('wætz · Asimov', 680, 1220, 28, GOLD, k(1.2, 1.7), 'center');
      mono(L('coming soon', 'próximamente'), 540, 1440, 26, CREAM, k(1.4, 1.9) * 0.7, 'center');
    },
    close: function (u, t) {
      serif(L('In 2026 we built the bridge.', 'En 2026 construimos el puente.'), 540, 430, 62, CREAM, k(0.2, 0.7), false, 'center');
      serif(L('In 2027 we want to see others cross it.', 'En 2027 queremos ver a otros cruzarlo.'), 540, 515, 54, GOLD, k(2.4, 2.9), true, 'center');
      var p = draw(k(0.4, 2.6)), deck = 980;
      c.save(); c.strokeStyle = CREAM; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(80, deck); c.lineTo(80 + 920 * p, deck); c.stroke();
      [320, 760].forEach(function (x) { var hh = 300 * clamp(p * 1.6 - 0.2, 0, 1); c.beginPath(); c.moveTo(x, deck + 120); c.lineTo(x, deck + 120 - hh - 120); c.stroke(); });
      var cp = clamp(p * 1.4 - 0.4, 0, 1);
      if (cp > 0) { c.beginPath(); c.moveTo(80, deck - 20); c.quadraticCurveTo(200, deck - 120, 320, deck - 300); c.quadraticCurveTo(540, deck - 20, 760, deck - 300); c.quadraticCurveTo(880, deck - 120, 1000, deck - 20); c.globalAlpha *= cp; c.strokeStyle = GOLD; c.stroke(); }
      c.restore();
      // each one who crosses carries a copy: a small fork mark over the head
      for (var i = 0; i < 5; i++) { var q = clamp((t - S0 - 2.6 - i * 0.35) / 2.6, 0, 1); if (q > 0 && !RM) { var al = Math.min(1, q * 6) * (1 - ss(0.92, 1, q)); person(100 + 880 * q, deck - 40, 44, i % 2 ? GOLD : CREAM, al); forkIcon(100 + 880 * q, deck - 110, 22, GOLD, al); } }
      if (RM) [0, 1, 2].forEach(function (i) { person(300 + i * 240, deck - 40, 44, i % 2 ? GOLD : CREAM, k(2.6, 3.0)); });
      mono('#FORKEA · #opensourceware', 540, 1300, 30, GOLD, k(3.4, 3.9), 'center');
      mono('Evidence ≠ Authority', 540, 1360, 24, CREAM, 0.6 * k(3.6, 4.1), 'center');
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
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#FORKEA'): L:// emblem, separate from æ dude
      var a = k(0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#FORKEA', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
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
    events.push([14.75, 83, 0.05], [20.0, 86, 0.05], [24.5, 81, 0.04], [27.9, 79, 0.04], [32.2, 83, 0.05], [32.65, 88, 0.04], [50.6, 79, 0.05], [51.9, 86, 0.05]);   // tap Fork, Create fork, the copy exists, pencil, commit, +1, the bridge, others crossing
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
