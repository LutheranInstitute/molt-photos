// OSW · Serie 02 · Duplicá un Space — live HTML film · æ://motion_pictures/osw-02-duplica-un-space-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio.
// Code: MIT · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Hugging Face UI is drawn in line from its docs (huggingface.co/docs/hub/spaces-overview), not screenshots; dialog layout is illustrative.
'use strict';
(function () {
  var T = 60;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#F3EEE3', INK = '#0E0E0C';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'osw-02-duplica-un-space';

  // ---- seeded PRNG (mulberry32): the only randomness in the film ----
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 4.5, 'title', '', ''],
    [4.5, 10.5, 'zero', '01 / NO EMPIECES DE CERO', "01 / DON'T START FROM ZERO"],
    [10.5, 17.5, 'open', '02 / ABRÍ EL SPACE', '02 / OPEN THE SPACE'],
    [17.5, 24.5, 'form', '03 / ELEGÍ', '03 / CHOOSE'],
    [24.5, 31, 'copy', '04 / TU COPIA', '04 / YOUR COPY'],
    [31, 38, 'test', '05 / PROBÁ', '05 / TEST'],
    [38, 43.5, 'rule', '06 / LA REGLA', '06 / THE RULE'],
    [43.5, 49.5, 'dare', '07 / RETO · 15 MIN', '07 / CHALLENGE · 15 MIN'],
    [49.5, 52.5, 'next', 'PRÓXIMO · 03', 'NEXT · 03'],
    [52.5, 56.2, 'aedude', '', ''],
    [56.2, 60, 'card', '', '']
  ];

  // ---- cue table [start, end, position, html] (Spanish, voseo) ----
  var CUES = [
    [0.4, 4.2, 'title', 'Duplicá<br><i>un Space</i>'],
    [4.9, 10.2, 'top', 'No empieces de cero.'],
    [6.0, 10.2, 'bot', 'Tu propia copia, en minutos.<br><i>El original queda intacto.</i>'],
    [10.9, 17.2, 'top', 'Abrí el Space y entrá con tu cuenta.'],
    [12.6, 17.2, 'bot', 'Arriba a la derecha: <b>···</b> → <b>Duplicate this Space</b>'],
    [17.9, 24.2, 'top', 'Elegí dueño, nombre y visibilidad.'],
    [19.6, 24.2, 'bot', 'Viene <b>privado</b> por defecto.<br>Un Space estático es gratis.'],
    [24.9, 30.7, 'top', 'Ya es tuyo: un repo git con sus archivos.'],
    [26.6, 30.7, 'bot', 'Cada commit reconstruye tu Space.'],
    [31.4, 37.7, 'top', 'Una prueba que podés correr:'],
    [33.4, 37.7, 'bot', '<b>Probar ejemplo .æ</b> → los digests coinciden.'],
    [38.4, 43.2, 'top', 'La regla de la clase'],
    [40.6, 43.2, 'bot', '<i>Inspeccionar no otorga autoridad.</i>'],
    [43.9, 49.2, 'top', 'Reto: 15 minutos.'],
    [49.8, 52.3, 'top', 'Próximo episodio'],
    [50.2, 52.3, 'bot', '03 · <b>Forkeá en GitHub</b>'],
    [56.9, 60, 'card', '<b>#opensourceware</b><br>Lutheran Institute<br><i>æ://motion_pictures</i>']
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    'Duplicá<br><i>un Space</i>': 'Duplicate<br><i>a Space</i>',
    'No empieces de cero.': "Don't start from zero.",
    'Tu propia copia, en minutos.<br><i>El original queda intacto.</i>': 'Your own copy, in minutes.<br><i>The original stays intact.</i>',
    'Abrí el Space y entrá con tu cuenta.': 'Open the Space and sign in.',
    'Arriba a la derecha: <b>···</b> → <b>Duplicate this Space</b>': 'Top right: <b>···</b> → <b>Duplicate this Space</b>',
    'Elegí dueño, nombre y visibilidad.': 'Choose owner, name and visibility.',
    'Viene <b>privado</b> por defecto.<br>Un Space estático es gratis.': 'It is <b>private</b> by default.<br>A static Space is free.',
    'Ya es tuyo: un repo git con sus archivos.': "It's yours: a git repo with its files.",
    'Cada commit reconstruye tu Space.': 'Every commit rebuilds your Space.',
    'Una prueba que podés correr:': 'A test you can run:',
    '<b>Probar ejemplo .æ</b> → los digests coinciden.': '<b>Try sample .æ</b> → the digests match.',
    'La regla de la clase': 'The class rule',
    '<i>Inspeccionar no otorga autoridad.</i>': '<i>Inspecting never grants authority.</i>',
    'Reto: 15 minutos.': 'Challenge: 15 minutes.',
    'Próximo episodio': 'Next episode',
    '03 · <b>Forkeá en GitHub</b>': '03 · <b>Fork on GitHub</b>'
  };
  var lang = 'es';
  function tr(h) { return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, h) ? EN[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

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

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    G.trunk = withLen([[300, 1460], [300, 660]]);
    G.forkL = withLen(spline([[300, 1260], [340, 1150], [560, 1080], [740, 1000], [800, 900], [810, 660]], 12));
    G.copyArc = withLen(spline([[330, 760], [540, 640], [760, 760]], 16));
    G.rule = withLen([[230, 640], [230, 1400]]);
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
  }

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
  function cue(t) {
    CUES.forEach(function (q) {
      var a = fade(t, q[0], q[1]); if (a <= 0) return;
      var h = tr(q[3]); if (!h) return;
      c.save(); c.globalAlpha = a; c.textBaseline = 'alphabetic';
      if (q[2] === 'title') textBlock(c, h, 540, 880, 900, 92, CREAM);
      else if (q[2] === 'top') textBlock(c, h, 540, 300, 900, 64, CREAM);
      else if (q[2] === 'bot') textBlock(c, h, 540, 1640, 880, 50, CREAM);
      else if (q[2] === 'card') textBlock(c, h, 540, 1470, 900, 58, CREAM);
      c.restore();
    });
  }
  function codeLine(s, x, y, color) { // one glyph at a time, so no font ligature turns === into ≡
    c.save(); c.globalAlpha *= 0.85; c.font = '25px ' + MONO; c.fillStyle = color; var adv = c.measureText('M').width;
    for (var i = 0; i < s.length; i++) if (s[i] !== ' ') c.fillText(s[i], x + i * adv, y);
    c.restore();
  }
  function mono(s, x, y, size, color, a, align) { c.save(); c.globalAlpha *= a; c.font = size + 'px ' + MONO; c.fillStyle = color; c.textAlign = align || 'left'; c.fillText(s, x, y); c.restore(); }
  function rrect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function node(x, y, r, color, a) { c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); }


  // ---- line-drawn UI pieces (Hugging Face drawn from its docs; not screenshots) ----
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
  function spaceCard(x, y, w, h, color, a, owner) {
    box(x, y, w, h, 24, color, a, 3);
    serif('æ.store', x + 30, y + 92, 56, color, a);
    mono(owner + '/', x + 30, y + 150, 24, CREAM, a * 0.7); mono('ae-package', x + 30, y + 182, 24, CREAM, a * 0.7);
    mono('static', x + 30, y + h - 34, 22, color, a * 0.8);
  }

  var DRAW = {
    title: function (u, t) {
      var p = ss(0, 3.2, t);
      c.save(); c.strokeStyle = GOLD; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.arc(540, 1060, 430, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw(p)); c.stroke(); c.restore();
      mono(L('OSW Series · 02', 'Serie OSW · 02'), 540, 585, 36, GOLD, fade(t, 0.6, 5), 'center');
      mono(L('first step · 2027 manifesto', 'primer paso · manifiesto 2027'), 540, 1250, 28, CREAM, 0.7 * fade(t, 1.2, 5), 'center');
      mono('æ://motion_pictures · live html', 540, 1310, 26, CREAM, 0.5 * fade(t, 1.4, 5), 'center');
    },
    zero: function (u, t) {
      var a = ss(4.7, 5.3, t);
      spaceCard(150, 820, 340, 420, CREAM, a, 'CommandPrompt');
      mono(L('original', 'original'), 320, 1300, 26, CREAM, a * 0.7, 'center');
      var tip = stroke(c, G.copyArc, ss(5.6, 7, t), GOLD, 4); pen(c, tip);
      var b = ss(6.8, 7.6, t), dx = 440 * ss(6.8, 8, t);
      spaceCard(150 + dx, 820, 340, 420, GOLD, b, L('you', 'tu-usuario'));
      mono(L('your copy', 'tu copia'), 320 + dx, 1300, 26, GOLD, ss(7.8, 8.4, t), 'center');
    },
    open: function (u, t) {
      var a = ss(10.7, 11.3, t);
      win(90, 560, 900, 840, ['huggingface.co/spaces/', 'CommandPrompt/ae-package', ''], a, 0.9);
      mono('Spaces', 130, 700, 24, CREAM, a * 0.6);
      serif('æ.store · Two stores. One human.', 130, 770, 40, CREAM, a);
      mono('CommandPrompt/ae-package', 130, 820, 24, CREAM, a * 0.6);
      for (var i = 0; i < 6; i++) { c.save(); c.globalAlpha = a * 0.35; c.fillStyle = CREAM; c.fillRect(130, 900 + i * 48, 360 + ((i * 131) % 330), 6); c.restore(); }
      // the three dots, top right, then the menu
      var d = ss(12.2, 12.7, t); dots3(935, 760, d > 0 ? GOLD : CREAM, a);
      if (!RM && t > 12.2 && t < 13.6) { c.save(); c.globalAlpha = 0.5 * fade(t, 12.2, 13.6); c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(935, 760, 34 + 18 * ss(12.2, 13.4, t), 0, 7); c.stroke(); c.restore(); }
      var m = ss(13.2, 13.8, t);
      box(530, 800, 430, 170, 16, CREAM, m, 2.5);
      c.save(); c.globalAlpha = m * 0.18; c.fillStyle = GOLD; rrect(540, 812, 410, 68, 10); c.fill(); c.restore();
      mono('Duplicate this Space', 560, 857, 26, GOLD, m);
      mono('Clone repository', 560, 937, 26, CREAM, m * 0.6);
      mono(L('drawn from the Hugging Face docs', 'dibujado según la documentación de Hugging Face'), 540, 1460, 22, CREAM, 0.55 * ss(14, 14.6, t), 'center');
    },
    form: function (u, t) {
      var a = ss(17.7, 18.3, t);
      box(130, 540, 820, 900, 22, CREAM, a, 3);
      mono('Duplicate this Space', 170, 610, 30, GOLD, a);
      var rows = [['Owner', L('you', 'tu-usuario'), 18.6, true], ['Space name', 'ae-package', 19.2, false], ['Visibility', 'Private', 19.8, true], ['Hardware', 'CPU basic', 20.6, true]];
      rows.forEach(function (r, i) {
        var b = ss(r[2], r[2] + 0.5, t), y = 690 + i * 150;
        mono(r[0], 170, y, 24, CREAM, b * 0.7);
        box(170, y + 18, 740, 70, 12, i === 2 ? GOLD : CREAM, b, 2.5);
        mono(r[1], 196, y + 64, 28, i === 2 ? GOLD : CREAM, b);
        if (r[3]) { c.save(); c.globalAlpha = b * 0.7; c.strokeStyle = CREAM; c.lineWidth = 2.5; c.beginPath(); c.moveTo(865, y + 46); c.lineTo(877, y + 60); c.lineTo(889, y + 46); c.stroke(); c.restore(); }
      });
      mono(L('default', 'por defecto'), 910, 990, 22, GOLD, ss(20.2, 20.7, t), 'right');
      mono(L('free', 'gratis'), 910, 1140, 22, GOLD, ss(21, 21.5, t), 'right');
      var bt = ss(21.6, 22.1, t), press = ss(22.8, 23.1, t) * (1 - ss(23.3, 23.8, t));
      c.save(); c.globalAlpha = bt * (0.2 + 0.5 * press); c.fillStyle = GOLD; rrect(170, 1300, 740, 84, 42); c.fill(); c.restore();
      box(170, 1300, 740, 84, 42, GOLD, bt, 3);
      mono('Duplicate Space', 540, 1354, 30, GOLD, bt, 'center');
      mono(L('illustrative · hand-drawn UI', 'ilustrativo · interfaz dibujada a mano'), 540, 1480, 22, CREAM, 0.55 * ss(18.4, 19, t), 'center');
    },
    copy: function (u, t) {
      var a = ss(24.7, 25.3, t);
      win(90, 560, 900, 860, ['huggingface.co/spaces/', L('you', 'tu-usuario'), '/ae-package'], a, ss(25.2, 25.9, t));
      mono('Files', 130, 700, 26, GOLD, a);
      var files = ['.gitattributes', 'README.md', 'app.mjs', 'index.html', 'inspector.mjs', 'sample.æ', 'style.css'];
      files.forEach(function (f, i) {
        var b = ss(25.6 + i * 0.22, 26 + i * 0.22, t), y = 770 + i * 84;
        box(130, y - 34, 30, 40, 4, CREAM, b * 0.7, 2);
        mono(f, 186, y, 30, f === 'index.html' || f === 'sample.æ' ? GOLD : CREAM, b);
        c.save(); c.globalAlpha = b * 0.25; c.fillStyle = CREAM; c.fillRect(130, y + 26, 820, 1.5); c.restore();
      });
      mono('git · main', 950, 700, 24, CREAM, a * 0.6, 'right');
    },
    test: function (u, t) {
      var a = ss(31.2, 31.8, t);
      win(90, 560, 900, 900, ['', L('you', 'tu-usuario'), '-ae-package.static.hf.space'], a, 0.9);
      serif('æ:///', 130, 730, 72, CREAM, a);
      mono(L('Inspect a package', 'Inspeccionar un paquete'), 130, 800, 26, CREAM, a * 0.7);
      var pr = ss(32.6, 32.9, t) * (1 - ss(33.1, 33.6, t)), bt = ss(31.9, 32.4, t);
      c.save(); c.globalAlpha = bt * (0.12 + 0.5 * pr); c.fillStyle = GOLD; rrect(130, 840, 470, 76, 38); c.fill(); c.restore();
      box(130, 840, 470, 76, 38, GOLD, bt, 3);
      mono(L('Try sample .æ', 'Probar ejemplo .æ'), 365, 888, 28, GOLD, bt, 'center');
      var rows = [['', 'sample.æ · osw.ae/0.2', 33.3], [L('Preview', 'Vista previa'), 'Root and payload digests match', 33.8], [L('Signature', 'Firma'), 'ABSENT', 34.3], [L('Human authority', 'Autoridad humana'), 'NONE · 0', 34.8], ['SHA-256', '94243d475a2796871f…05e2c2d8', 35.3]];
      rows.forEach(function (r, i) {
        var b = ss(r[2], r[2] + 0.45, t), y = 990 + i * 82;
        if (r[0]) mono(r[0], 130, y - 26, 20, CREAM, b * 0.6);
        mono(r[1], 130, y + 4, i === 1 ? 26 : 28, i === 1 ? GOLD : CREAM, b);
      });
      check(860, 1080, 60, GOLD, ss(34, 34.5, t));
      mono(L('real result of the original Space, 2026-12-28', 'resultado real del Space original, 2026-12-28'), 540, 1510, 21, CREAM, 0.55 * ss(35.6, 36.2, t), 'center');
    },
    rule: function (u, t) {
      stroke(c, G.rule, ss(38.2, 39.6, t), GOLD, 4);
      var it = [[L('your own copy', 'tu propia copia'), 38.7], [L('a test you can run', 'una prueba que podés correr'), 39.4], [L('something you can teach', 'algo que podés enseñar'), 40.1]];
      it.forEach(function (q, i) {
        var b = ss(q[1], q[1] + 0.5, t), y = 760 + i * 260;
        c.save(); c.globalAlpha = b; c.fillStyle = INK; c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.arc(230, y, 26, 0, 7); c.fill(); c.stroke(); c.restore();
        mono(String(i + 1), 230, y + 11, 30, GOLD, b, 'center');
        serif(q[0], 300, y + 18, 54, CREAM, b, true);
      });
    },
    dare: function (u, t) {
      var a = ss(43.7, 44.3, t), sw = ss(44, 48.8, t);
      c.save(); c.globalAlpha = a; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(540, 700, 150, 0, 7); c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(540, 700, 150, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (RM ? 1 : sw)); c.stroke(); c.restore();
      serif('15', 540, 730, 110, GOLD, a, false, 'center'); mono('min', 540, 790, 26, CREAM, a * 0.7, 'center');
      var steps = [L('duplicate the Space', 'duplicá el Space'), L('tap «Try sample .æ»', 'tocá «Probar ejemplo .æ»'), L('change one line', 'cambiá una línea'), L('teach it to someone', 'enseñáselo a alguien')];
      steps.forEach(function (s, i) {
        var b = ss(44.4 + i * 0.6, 44.9 + i * 0.6, t), y = 1000 + i * 110;
        mono(String(i + 1), 170, y, 40, GOLD, b);
        serif(s, 240, y, 50, CREAM, b);
      });
    },
    next: function (u, t) {
      stroke(c, G.trunk, ss(49.6, 50.4, t), CREAM, 4, 0.8);
      [1440, 1260, 1080, 900, 720].forEach(function (y, i) { node(300, y, 16, CREAM, ss(49.8 + i * 0.1, 50.2 + i * 0.1, t)); });
      var tip = stroke(c, G.forkL, ss(50.3, 51.5, t), GOLD, 4); pen(c, tip);
      [[740, 1000], [810, 800], [810, 660]].forEach(function (q, i) { node(q[0], q[1], 16, GOLD, ss(51 + i * 0.15, 51.3 + i * 0.15, t)); });
      mono('main', 340, 1500, 30, CREAM, 0.7 * ss(50, 50.6, t));
      mono('fork', 850, 680, 30, GOLD, ss(51.4, 51.9, t));
    },
    aedude: function (u, t) {
      var a = ss(52.7, 53.5, t) * (1 - ss(55.7, 56.2, t)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < 53.9 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) {
        c.save(); c.globalAlpha = a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore();
      } else {                       // fallback: the æ glow drawn on canvas
        c.save(); c.globalAlpha = a * fl; c.font = '360px ' + SERIF; c.textAlign = 'center'; c.fillStyle = '#9fc0ff'; c.shadowColor = '#3d7bff'; c.shadowBlur = 60; c.fillText('æ', 540, 1100); c.restore();
      }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {
      var a = ss(56.3, 57.1, t), img = imgs.L;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha = a; c.drawImage(img, 290, 640, 500, 505); c.restore(); }
      else mono('L://', 540, 900, 160, CREAM, a, 'center');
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
    var master = ac.createGain(); master.gain.value = 0.9; master.connect(out);
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4; lp.connect(master);
    function at(tt) { return now + Math.max(0, tt - from); }
    // pad: one chord per 3.75 s (64 bpm, 4 beats) up to the finale
    for (i = 0; i * 3.75 < 52.5; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 53.1); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.forEach(function (s, k) { if (k > 0 && k < 9) events.push([s[0] + 0.2, 76 + (k % 3) * 2, 0.08]); });
    events.push([8, 83, 0.05], [34.3, 83, 0.05], [51.5, 81, 0.05]);
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 56.2) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(52.7, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.05, at(Math.max(53.5, hs + 0.1))); hg.gain.setValueAtTime(0.05, at(55.7)); hg.gain.linearRampToValueAtTime(0, at(56.2));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(56.3));
    }
    if (from < 60) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(56.2, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(57.2, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(60));
      o.connect(g); g.connect(lp); o.start(at(s0)); o.stop(at(60) + 0.05);
    });
    return master;
  }
  function renderAudio(rate) {     // whole score, offline (used for the MP4 export)
    rate = rate || 48000;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var oc = new OAC(2, Math.ceil(rate * T), rate); score(oc, oc.destination, 0);
    return oc.startRendering();
  }

  // ---- player ----
  var t = 0, playing = false, last = 0, ac = null, bus = null, soundOn = false, live = null;
  var params = new URLSearchParams(location.search), EXPORT = params.has('export');
  function stopSound() { if (live) { try { live.disconnect(); } catch (e) {} live = null; } }
  function startSound() { stopSound(); if (!soundOn || !ac || !playing) return; live = score(ac, bus, t); }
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
    t = 0; rec.start(1000); recSound = score(ac, dest, 0); play(); btn.rec.textContent = '■ detener';
    setTimeout(function () { if (rec) rec.stop(); }, T * 1000 + 400);
  }
  function initAudio() { var A = window.AudioContext || window.webkitAudioContext; ac = new A(); bus = ac.createGain(); bus.connect(ac.destination); }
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
    imgs.L = new Image(); imgs.L.src = 'assets/L-emblema-crema.png';
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'es', 'en', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.L].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
