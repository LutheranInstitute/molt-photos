// OSW · sobre hombros de gigantes — live HTML film · æ://motion_pictures/osw-01-hombros-de-gigantes-es
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio.
// Code: MIT · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
'use strict';
(function () {
  var T = 60;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#F3EEE3', INK = '#0E0E0C';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';

  // ---- seeded PRNG (mulberry32): the only randomness in the film ----
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- the one place that knows when: scene table [start, end, id, chapterES, chapterEN] ----
  var SCENES = [
    [0, 5, 'title', '', ''],
    [5, 12, 'intent', '01 / INTENCIÓN', '01 / INTENT'],
    [12, 19, 'fork', '02 / NO EMPIECES DE CERO', "02 / DON'T START FROM ZERO"],
    [19, 26, 'talk', '03 / CONVERSÁ', '03 / TALK'],
    [26, 33, 'inspect', '04 / INSPECCIONÁ', '04 / INSPECT'],
    [33, 40, 'teach', '05 / ENSEÑÁ', '05 / TEACH'],
    [40, 47, 'osw', '06 / OPENSOURCEWARE', '06 / OPENSOURCEWARE'],
    [47, 51, 'source', '{ } / FUENTE', '{ } / SOURCE'],
    [51, 55.5, 'aedude', '', ''],
    [55.5, 60, 'card', '', '']
  ];

  // ---- cue table [start, end, position, html] (Spanish) ----
  var CUES = [
    [0.4, 4.6, 'title', 'OSW ·<br><i>sobre hombros de gigantes</i>'],
    [5.4, 11.6, 'top', '<i>Intent:</i> any new computer user builds on the shoulders of giants'],
    [6.6, 11.6, 'bot', 'Intención: toda persona nueva en la computación construye sobre hombros de gigantes.'],
    [12.4, 18.6, 'top', 'No empieces de cero.'],
    [13.6, 18.6, 'bot', 'Duplicá un <b>Space</b>.<br>Forkeá en <b>GitHub</b>.'],
    [19.4, 25.6, 'top', 'Conversá con un modelo'],
    [20.6, 25.6, 'bot', 'sobre un cambio pequeño.'],
    [26.4, 32.6, 'top', 'Inspeccioná antes de ejecutar.'],
    [28.2, 32.6, 'bot', '<b>Evidence ≠ Authority</b><br><i>la supervisión informa, la persona decide</i>'],
    [33.4, 39.6, 'top', 'Enseñá lo que ya podés hacer solo.'],
    [34.8, 39.6, 'bot', '<i>«Teach them early what we learned late.»</i>'],
    [40.4, 46.6, 'top', 'Construimos las condiciones para que otros puedan construir las suyas.'],
    [42.6, 46.6, 'bot', 'Lo nuestro funciona con todos los sistemas <b>OSW</b>.'],
    [47.3, 50.8, 'top', 'Esta película es su propia fuente.'],
    [48.2, 50.8, 'bot', '<b>{ } fuente</b> · forkeame · hacé la tuya'],
    [56.4, 60, 'card', '<b>#opensourceware</b><br>Lutheran Institute<br><i>æ://motion_pictures</i>']
  ];
  // ---- EN dictionary over the ES cues (no second file). '' hides a cue in EN. ----
  var EN = {
    'OSW ·<br><i>sobre hombros de gigantes</i>': 'OSW ·<br><i>on the shoulders of giants</i>',
    'Intención: toda persona nueva en la computación construye sobre hombros de gigantes.': '',
    'No empieces de cero.': "Don't start from zero.",
    'Duplicá un <b>Space</b>.<br>Forkeá en <b>GitHub</b>.': 'Duplicate a <b>Space</b>.<br>Fork on <b>GitHub</b>.',
    'Conversá con un modelo': 'Talk with a model',
    'sobre un cambio pequeño.': 'about one small change.',
    'Inspeccioná antes de ejecutar.': 'Inspect before you run.',
    '<b>Evidence ≠ Authority</b><br><i>la supervisión informa, la persona decide</i>': '<b>Evidence ≠ Authority</b><br><i>supervision informs, the human decides</i>',
    'Enseñá lo que ya podés hacer solo.': 'Teach what you can already do on your own.',
    'Construimos las condiciones para que otros puedan construir las suyas.': 'We build the conditions so others can build their own.',
    'Lo nuestro funciona con todos los sistemas <b>OSW</b>.': 'What is ours works on every <b>OSW</b> system.',
    'Esta película es su propia fuente.': 'This film is its own source.',
    '<b>{ } fuente</b> · forkeame · hacé la tuya': '<b>{ } source</b> · fork me · make yours'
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

  // a profile bust facing right with one arm raised (normalised 0..1)
  var PROFILE = [[0.05, 1], [0.08, 0.76], [0.2, 0.61], [0.28, 0.5], [0.22, 0.32], [0.3, 0.13], [0.5, 0.05], [0.66, 0.12], [0.72, 0.25], [0.75, 0.31], [0.83, 0.38], [0.74, 0.41], [0.77, 0.45], [0.73, 0.47], [0.75, 0.51], [0.7, 0.56], [0.56, 0.57], [0.57, 0.64], [0.7, 0.72], [0.79, 0.69], [0.88, 0.45], [0.92, 0.27], [0.96, 0.29], [0.87, 0.5], [0.86, 0.76], [0.95, 1]];
  // a profile bust facing right with the arm held forward (to give)
  var GIVER = [[0.05, 1], [0.08, 0.76], [0.2, 0.61], [0.28, 0.5], [0.22, 0.32], [0.3, 0.13], [0.5, 0.05], [0.66, 0.12], [0.72, 0.25], [0.75, 0.31], [0.83, 0.38], [0.74, 0.41], [0.77, 0.45], [0.73, 0.47], [0.75, 0.51], [0.7, 0.56], [0.56, 0.57], [0.57, 0.64], [0.72, 0.74], [0.9, 0.7], [1.05, 0.66], [1.06, 0.71], [0.9, 0.78], [0.8, 0.84], [0.9, 1]];
  function keyPts(x, y, s) { // bow (circle) + shaft + two teeth, one stroke
    var pts = [], a;
    for (a = 0; a <= 24; a++) pts.push([x + Math.cos(Math.PI + a / 24 * Math.PI * 2) * 34 * s, y + Math.sin(Math.PI + a / 24 * Math.PI * 2) * 34 * s]);
    pts.push([x + 34 * s, y], [x + 150 * s, y], [x + 150 * s, y + 30 * s], [x + 130 * s, y + 30 * s], [x + 130 * s, y], [x + 110 * s, y], [x + 110 * s, y + 22 * s]);
    return pts;
  }

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // 01: three people, one line: the giant carries the next, who carries the child, who reaches the key
    var a = place(PROFILE, 170, 1010, 470, 520), b = place(PROFILE, 470, 760, 300, 340), k = place(PROFILE, 690, 600, 190, 215);
    G.intent = withLen(spline(a.concat(b, k), 10));
    G.key1 = withLen(keyPts(820, 560, 0.9).map(function (q) { return q; }));
    // 02: a trunk with commits, and a fork that leaves it
    G.trunk = withLen([[260, 1480], [260, 640]]);
    G.forkL = withLen(spline([[260, 1260], [300, 1150], [520, 1080], [700, 1000], [780, 900], [800, 640]], 12));
    // 03: two speakers in line, facing each other
    G.talkA = withLen(spline(place(PROFILE.slice(0, 19), 120, 1030, 300, 360), 10));
    G.talkB = withLen(spline(place(PROFILE.slice(0, 19), 660, 1030, 300, 360, true), 10));
    // 05: a tall profile gives the key to a small one
    G.tall = withLen(spline(place(GIVER, 110, 820, 420, 680), 10));
    G.small = withLen(spline(place(PROFILE.slice(0, 19), 650, 1130, 260, 370, true), 10));
    // 06: a network that fans out from one gold root
    var r = mulberry32(1517), nodes = [[540, 1460, -1, 0]], i, j, lv;
    for (lv = 1; lv <= 4; lv++) {
      var n = [0, 3, 6, 10, 14][lv], y = 1460 - lv * 200;
      for (i = 0; i < n; i++) {
        var x = 120 + (840 * (i + 0.5)) / n + (r() - 0.5) * 40;
        var best = -1, bd = 1e9;
        for (j = 0; j < nodes.length; j++) if (nodes[j][3] === lv - 1) { var d = Math.abs(nodes[j][0] - x); if (d < bd) { bd = d; best = j; } }
        nodes.push([x, y + (r() - 0.5) * 50, best, lv]);
      }
    }
    G.nodes = nodes;
    // background grain (seeded)
    G.grain = [];
    var g = mulberry32(42);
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

  var DRAW = {
    title: function (u, t) {
      var p = ss(0, 3.2, t);
      c.save(); c.strokeStyle = GOLD; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.arc(540, 1060, 430, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw(p)); c.stroke(); c.restore();
      mono('æ://motion_pictures · live html', 540, 1300, 30, CREAM, 0.6 * fade(t, 1, 5), 'center');
    },
    intent: function (u, t) {
      var tip = stroke(c, G.intent, ss(5.2, 10.4, t), GOLD, 4); pen(c, tip);
      stroke(c, G.key1, ss(10, 11.2, t), GOLD, 4);
      if (t > 10.6 && !RM) { c.save(); c.globalAlpha = 0.35 * fade(t, 10.6, 12); c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = 40; c.beginPath(); c.arc(820, 560, 26, 0, 7); c.fill(); c.restore(); }
    },
    fork: function (u, t) {
      stroke(c, G.trunk, ss(12.2, 13.6, t), CREAM, 4, 0.8);
      [1440, 1260, 1080, 900, 720].forEach(function (y, i) { var a = ss(12.6 + i * 0.2, 13 + i * 0.2, t); node(260, y, 16, CREAM, a); });
      var tip = stroke(c, G.forkL, ss(14, 16, t), GOLD, 4); pen(c, tip);
      [[700, 1000], [800, 800], [800, 660]].forEach(function (q, i) { node(q[0], q[1], 16, GOLD, ss(15.4 + i * 0.3, 15.8 + i * 0.3, t)); });
      mono('main', 300, 1500, 30, CREAM, 0.7 * ss(13, 14, t));
      mono('fork → tu copia', 610, 600, 30, GOLD, ss(16, 16.6, t));
      // a Space card, duplicated
      var a = ss(16.2, 17, t), dx = 40 * ss(16.6, 17.6, t);
      c.save(); c.globalAlpha = a; c.strokeStyle = CREAM; c.lineWidth = 2.5; rrect(420, 1220, 300, 170, 18); c.stroke(); c.strokeStyle = GOLD; rrect(420 + dx + 30, 1250 + dx * 0.5, 300, 170, 18); c.stroke(); c.restore();
      mono('Space', 450, 1270, 30, CREAM, a); mono('Duplicate', 480 + dx, 1400 + dx * 0.5, 30, GOLD, ss(17, 17.6, t));
    },
    talk: function (u, t) {
      pen(c, stroke(c, G.talkA, ss(19.2, 20.6, t), CREAM, 4, 0.9)); pen(c, stroke(c, G.talkB, ss(19.6, 21, t), GOLD, 4));
      // speech bubbles
      [[150, 610, 330, 140, CREAM, 20.8], [600, 760, 330, 140, GOLD, 21.6]].forEach(function (b) {
        var a = ss(b[5], b[5] + 0.5, t); c.save(); c.globalAlpha = a; c.strokeStyle = b[4]; c.lineWidth = 3; rrect(b[0], b[1], b[2], b[3], 40); c.stroke(); c.restore();
        mono('· · ·', b[0] + b[2] / 2, b[1] + 84, 40, b[4], a, 'center');
      });
      // one small diff
      var a = ss(22.6, 23.2, t);
      c.save(); c.globalAlpha = a; c.strokeStyle = CREAM; c.lineWidth = 2; rrect(160, 1420, 760, 160, 14); c.stroke(); c.restore();
      mono('- titulo = "Hola"', 190, 1478, 34, CREAM, a * 0.55);
      mono('+ titulo = "Hola, mundo"', 190, 1540, 34, GOLD, ss(23.2, 23.8, t));
    },
    inspect: function (u, t) {
      var a = ss(26.2, 26.8, t);
      c.save(); c.globalAlpha = a; c.strokeStyle = CREAM; c.lineWidth = 3; rrect(250, 640, 420, 560, 18); c.stroke();
      for (var i = 0; i < 9; i++) { c.globalAlpha = a * 0.5; c.fillStyle = CREAM; c.fillRect(290, 700 + i * 52, 200 + ((i * 97) % 140), 6); }
      c.restore();
      mono('cambio.diff', 270, 620, 28, CREAM, a * 0.8);
      // magnifier glides down the file
      var my = 700 + 420 * ss(26.8, 29.4, t);
      if (t < 30) { c.save(); c.globalAlpha = ss(26.6, 27, t) * (1 - ss(29.6, 30, t)); c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.arc(560, my, 70, 0, 7); c.moveTo(610, my + 50); c.lineTo(680, my + 120); c.stroke(); c.restore(); }
      ['estructura', 'fuentes', 'licencia'].forEach(function (s, i) {
        var b = ss(27.4 + i * 0.7, 27.9 + i * 0.7, t); var en = { estructura: 'structure', fuentes: 'sources', licencia: 'license' };
        mono('✓ ' + (lang === 'en' ? en[s] : s), 720, 760 + i * 70, 34, GOLD, b);
      });
      // run stays locked: the human decides
      var r = ss(29.6, 30.2, t);
      c.save(); c.globalAlpha = r; c.strokeStyle = CREAM; c.lineWidth = 3; rrect(720, 1000, 250, 90, 45); c.stroke(); c.restore();
      mono('>_ run', 845, 1056, 34, CREAM, r * 0.7, 'center');
      mono(lang === 'en' ? 'waits for a human yes' : 'espera el sí humano', 845, 1140, 26, GOLD, ss(30.4, 31, t), 'center');
    },
    teach: function (u, t) {
      pen(c, stroke(c, G.tall, ss(33.2, 35.2, t), CREAM, 4, 0.9));
      pen(c, stroke(c, G.small, ss(34, 35.6, t), GOLD, 4));
      // the key travels from the tall hand to the small one along an arc
      var k = ss(36, 38.4, t), kx = 560 + (700 - 560) * k, ky = 1270 - Math.sin(k * Math.PI) * 120 + (1440 - 1270) * k;
      var a = ss(35.4, 35.9, t);
      if (a > 0) { var kp = withLen(keyPts(kx - 40, ky, 0.55)); stroke(c, kp, 1, GOLD, 3.5, a); }
    },
    osw: function (u, t) {
      var n = G.nodes;
      n.forEach(function (q, i) {
        var a = ss(40.4 + q[3] * 0.9 + (i % 5) * 0.06, 40.9 + q[3] * 0.9 + (i % 5) * 0.06, t);
        if (q[2] >= 0 && a > 0) { var p = n[q[2]]; c.save(); c.globalAlpha = a * 0.7; c.strokeStyle = q[3] < 2 ? GOLD : CREAM; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a); c.stroke(); c.restore(); }
        if (i === 0) { c.save(); c.globalAlpha = a; c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = RM ? 0 : 24; c.beginPath(); c.arc(q[0], q[1], 18, 0, 7); c.fill(); c.restore(); }
        else node(q[0], q[1], 11, q[3] < 2 ? GOLD : CREAM, a);
      });
      // a small line-drawn UFO on a dotted orbit (playful accent)
      var oa = ss(41, 42, t) * (1 - ss(46.4, 47, t)), ang = (RM ? 0.8 : (t - 40) * 0.6);
      c.save(); c.globalAlpha = oa * 0.5; c.strokeStyle = CREAM; c.setLineDash([3, 12]); c.lineWidth = 2; c.beginPath(); c.ellipse(540, 1060, 470, 150, -0.2, 0, 7); c.stroke(); c.restore();
      var ux = 540 + Math.cos(ang) * 470 * Math.cos(-0.2) - Math.sin(ang) * 150 * Math.sin(-0.2), uy = 1060 + Math.cos(ang) * 470 * Math.sin(-0.2) + Math.sin(ang) * 150 * Math.cos(-0.2);
      c.save(); c.globalAlpha = oa; c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); c.ellipse(ux, uy, 34, 10, 0, 0, 7); c.moveTo(ux - 14, uy - 6); c.arc(ux, uy - 6, 14, Math.PI, 0); c.stroke(); c.restore();
    },
    source: function (u, t) {
      var a = ss(47.2, 47.8, t);
      c.save(); c.globalAlpha = a; c.strokeStyle = CREAM; c.lineWidth = 2; rrect(110, 560, 860, 820, 16); c.stroke(); c.restore();
      mono('film.js', 140, 610, 28, GOLD, a);
      var shown = Math.floor(SRC.length * ss(47.6, 49.6, t));
      for (var i = 0; i < shown; i++) codeLine(SRC[i], 140, 680 + i * 44, i === shown - 1 ? GOLD : CREAM);
      mono(lang === 'en' ? 'excerpt of film.js · press { } source' : 'fragmento de film.js · tocá { } fuente', 540, 1440, 28, CREAM, 0.7 * ss(49, 49.6, t), 'center');
    },
    aedude: function (u, t) {
      var a = ss(51.2, 52, t) * (1 - ss(55, 55.5, t)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < 52.4 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) {
        c.save(); c.globalAlpha = a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore();
      } else {                       // fallback: the æ glow drawn on canvas
        c.save(); c.globalAlpha = a * fl; c.font = '360px ' + SERIF; c.textAlign = 'center'; c.fillStyle = '#9fc0ff'; c.shadowColor = '#3d7bff'; c.shadowBlur = 60; c.fillText('æ', 540, 1100); c.restore();
      }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {
      var a = ss(55.6, 56.4, t), img = imgs.L;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha = a; c.drawImage(img, 290, 640, 500, 505); c.restore(); }
      else mono('L://', 540, 900, 160, CREAM, a, 'center');
    }
  };
  // excerpt of this very file, shown in the "{ } / FUENTE" scene (verbatim lines; checked at build time)
  var SRC = [
    "function frame(t) {",
    "  t = clamp(t, 0, T);",
    "  bg(t);",
    "  SCENES.forEach(function (s) {",
    "    var a = fade(t, s[0], s[1]);",
    "    if (a <= 0) return;",
    "    c.globalAlpha = a;",
    "    DRAW[s[2]](a, t);",
    "    chapter(lang === 'en' ? s[4] : s[3], a);",
    "  });",
    "  cue(t);",
    "}"
  ];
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
    for (i = 0; i * 3.75 < 51; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 51.6); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.forEach(function (s, k) { if (k > 0 && k < 8) events.push([s[0] + 0.2, 76 + (k % 3) * 2, 0.08]); });
    events.push([11, 83, 0.05], [38.4, 83, 0.05], [49.6, 81, 0.05]);
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 55.5) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(51.2, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.05, at(Math.max(52, hs + 0.1))); hg.gain.setValueAtTime(0.05, at(54.8)); hg.gain.linearRampToValueAtTime(0, at(55.5));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(55.6));
    }
    if (from < 60) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(55.5, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(56.5, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(60));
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
      a.href = url; a.download = 'osw-01-hombros-de-gigantes.' + ext; a.textContent = (lang === 'en' ? '⬇ download your recording (.' : '⬇ descargá tu grabación (.') + ext + ')'; a.hidden = false;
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
