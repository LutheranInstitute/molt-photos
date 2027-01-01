// æl.net · la puerta de entrada común — live HTML film · æ://motion_pictures/ael-net-es · Español version (also ael-net-en / -es / -pt)
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Story (from Yael's brief): æl.net is the common front door, the education hub and the mail front door. You arrive with an intention;
// the door routes, but nothing that arrives can authorize anything; the human decides. Next in the door series after llm.store and æ.store.
// The phone footage is a real capture of the live æl.net (xn--l-3fa.net, ORÆGN lobby) on 2027-01-01. The pc://mail routing is a DESIGN: POTENTIAL, NOT WIRED.
// Facts: live site capture; Yael's definitions (æl = Agentic_environment_language, 2026-10-16; pc://mail design, 2026-12-25). See manifest.json receipt.sources.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), es-419; synthetic, CPU, no cloning.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'ael-net-es', PRIMARY = 'es', ALTL = 'en';
  var HTMLLANG = {"en": "en", "es": "es-419", "pt": "pt-BR"};
  // the voice track: [start, duration] of each spoken line (s), measured from assets/voz.m4a
  var VO = [[0.35, 3.962], [5.068, 3.104], [8.927, 2.678], [12.36, 3.333], [16.449, 4.605], [21.81, 3.404], [25.97, 4.464], [31.19, 4.503], [36.448, 3.428], [40.632, 5.08], [46.468, 2.656], [49.88, 3.62]];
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
  function L(en, es) { return lang === 'es' ? es : en; }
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
    [0.3, 4.99, "sub", "æl.net es <b>la puerta de entrada común.</b> Llegas con una intención."],
    [4.97, 8.85, "sub", "Para Yael, æl significa <b>Agentic Environment Language.</b>"],
    [8.83, 12.28, "sub", "Hoy la puerta se abre a <b>tres juegos. Una sola puerta.</b>"],
    [12.26, 16.37, "sub", "Cruza cada puerta para encender un nodo: <b>cada una escribe un recibo.</b>"],
    [16.35, 21.73, "sub", "En la puerta del candado, mantienes: los agentes vuelan contigo, <b>la autoridad sigue siendo tuya.</b>"],
    [21.71, 25.89, "sub", "Es <b>el centro educativo</b>: cada ejercicio de clase puede ser una puerta."],
    [25.87, 31.11, "sub", "Y la puerta del correo: los carriles llegan a un buzón, <b>y@æl.net.</b>"],
    [31.09, 36.37, "sub", "El diseño: un evento de llegada autenticado, una clasificación, <b>luego pc://mail.</b>"],
    [36.35, 40.55, "sub", "Es potencial, <b>aún sin conectar</b>: la primera prueba va solo en TEST."],
    [40.53, 46.39, "sub", "La puerta enruta, pero <b>ningún mensaje entrante puede autorizar</b> una respuesta, un envío ni una ejecución."],
    [46.37, 49.8, "sub", "<b>Decide el ser humano.</b> Evidencia no es autoridad."],
    [49.78, 53.8, "sub", "Crear las condiciones para descubrir y <b>enseñar temprano lo que aprendemos tarde.</b>"],
    [55.7, 57.9, "vtt", "#aelnet · #opensourceware · HUMAN://ROOT"]
  ];
  // ---- EN dictionary over the ES cues (no second file). ----
  var ALT = {
    "æl.net es <b>la puerta de entrada común.</b> Llegas con una intención.": "æl.net is <b>the common front door.</b> You arrive with an intention.",
    "Para Yael, æl significa <b>Agentic Environment Language.</b>": "For Yael, æl means <b>Agentic Environment Language.</b>",
    "Hoy la puerta se abre a <b>tres juegos. Una sola puerta.</b>": "Today the door opens onto <b>three games. One door.</b>",
    "Cruza cada puerta para encender un nodo: <b>cada una escribe un recibo.</b>": "Fly through each gate to light a node: <b>each one writes a receipt.</b>",
    "En la puerta del candado, mantienes: los agentes vuelan contigo, <b>la autoridad sigue siendo tuya.</b>": "At the lock gate you hold: agents fly with you, <b>authority stays yours.</b>",
    "Es <b>el centro educativo</b>: cada ejercicio de clase puede ser una puerta.": "It is <b>the education hub</b>: every class exercise can become a gate.",
    "Y la puerta del correo: los carriles llegan a un buzón, <b>y@æl.net.</b>": "And the mail front door: the lanes land in one mailbox, <b>y@æl.net.</b>",
    "El diseño: un evento de llegada autenticado, una clasificación, <b>luego pc://mail.</b>": "The design: an authenticated arrival event, a classification, <b>then pc://mail.</b>",
    "Es potencial, <b>aún sin conectar</b>: la primera prueba va solo en TEST.": "It is potential. <b>Not wired yet</b>: the first test runs only in TEST.",
    "La puerta enruta, pero <b>ningún mensaje entrante puede autorizar</b> una respuesta, un envío ni una ejecución.": "The door routes, but <b>no inbound message can authorize</b> a reply, a send or an execution.",
    "<b>Decide el ser humano.</b> Evidencia no es autoridad.": "<b>The human decides.</b> Evidence is not authority.",
    "Crear las condiciones para descubrir y <b>enseñar temprano lo que aprendemos tarde.</b>": "Create the conditions to discover and <b>teach people early what we learn late.</b>"
  };
  var lang = PRIMARY;
  function tr(h) { return lang !== PRIMARY && Object.prototype.hasOwnProperty.call(ALT, h) ? ALT[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapter EN, ES, PT] ----
  // Built from this language's voice track (VO[i] = [start, dur] of spoken line i+1), so every version keeps the same cut.
  function sEnd(i) { return i + 1 < VO.length ? VO[i + 1][0] + 0.1 : 54.2; }
  var IDS = ['title', 'define', 'lobby', 'gates', 'hold', 'school', 'mail', 'flow', 'potential', 'noauth', 'decide', 'close'];
  var CH = {
    define: ['01 / æl', '01 / æl', '01 / æl'],
    lobby: ['02 / THE DOOR TODAY · REAL', '02 / LA PUERTA HOY · REAL', '02 / A PORTA HOJE · REAL'],
    gates: ['03 / GATES · RECEIPTS', '03 / PUERTAS · RECIBOS', '03 / PORTAIS · RECIBOS'],
    hold: ['04 / THE LOCK GATE', '04 / LA PUERTA DEL CANDADO', '04 / O PORTAL DO CADEADO'],
    school: ['05 / EDUCATION HUB', '05 / CENTRO EDUCATIVO', '05 / CENTRO EDUCATIVO'],
    mail: ['06 / MAIL FRONT DOOR', '06 / PUERTA DEL CORREO', '06 / PORTA DO CORREIO'],
    flow: ['07 / pc://mail · DESIGN', '07 / pc://mail · DISEÑO', '07 / pc://mail · DESENHO'],
    potential: ['08 / POTENTIAL', '08 / POTENCIAL', '08 / POTENCIAL'],
    noauth: ['09 / NOTHING INBOUND AUTHORIZES', '09 / NADA ENTRANTE AUTORIZA', '09 / NADA RECEBIDO AUTORIZA'],
    decide: ['10 / THE HUMAN DECIDES', '10 / DECIDE EL SER HUMANO', '10 / QUEM DECIDE É O HUMANO']
  };
  var SCENES = IDS.map(function (id, i) { var ch = CH[id] || ['', '', '']; return [i ? VO[i][0] - 0.15 : 0, i === 11 ? 55.6 : sEnd(i) + 0.05, id, ch[0], ch[1], ch[2]]; });
  SCENES.push([55.45, 58.15, 'aedude', '', '', ''], [58.0, T, 'card', '', '', '']);
  var S0 = 0, T_now = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }     // ss() relative to the start of the scene being drawn
  function X(en, es, pt) { return lang === 'es' ? es : lang === 'pt' ? pt : en; }   // on-screen labels in the language on screen

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // the principal: head and shoulders in one line, and a raised hand (the intention)
    G.person = withLen(spline([[380, 1500], [420, 1400], [500, 1370], [510, 1335], [490, 1300], [500, 1250], [540, 1232], [580, 1250], [590, 1300], [570, 1335], [580, 1370], [660, 1400], [700, 1500]], 12));
    G.arm = withLen(spline([[660, 1400], [720, 1330], [760, 1230], [775, 1150]], 12));
    // the door: a doorway in one line (jambs and an arch), and a threshold
    var dp = [[330, 1520], [330, 900]], i0;
    for (i0 = 0; i0 <= 24; i0++) { var an = Math.PI + i0 * Math.PI / 24; dp.push([540 + 210 * Math.cos(an), 900 + 210 * Math.sin(an)]); }
    dp.push([750, 1520], [800, 1520], [280, 1520]);
    G.door = withLen(dp);
    // arrivals: a curve from the left edge into the doorway
    G.arrive = withLen(spline([[60, 1180], [200, 1100], [330, 1160], [540, 1200]], 16));
    G.seal = withLen(Array.from({ length: 241 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 240; var r = 150 + 9 * Math.sin(a * 11); return [540 + r * Math.cos(a), 760 + r * Math.sin(a)]; }));
    // two routes that meet at one person: llm.store (left) and æ.store (right)

    // the intention: a gold line from the hand to the three results
    G.thread = withLen(spline([[160, 560], [360, 520], [540, 600], [720, 520], [920, 560]], 16));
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
  function lock(x, y, s, color, a) {   // a padlock in line
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = Math.max(3, s * 0.07); c.lineCap = 'round';
    rrect(x - s * 0.42, y - s * 0.05, s * 0.84, s * 0.62, s * 0.08); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.05, s * 0.27, Math.PI, 0); c.stroke();
    c.beginPath(); c.arc(x, y + s * 0.2, s * 0.07, 0, 7); c.moveTo(x, y + s * 0.26); c.lineTo(x, y + s * 0.4); c.stroke(); c.restore();
  }
  function chip(x, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); box(x, y - size - 4, w, size + 20, (size + 20) / 2, color, a, 2); mono(s, x + 14, y + 2, size, color, a); return w; }
  function chipC(cx, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); return chip(cx - w / 2, y, s, color, a, size); }
  function stamp(cx, y, s, color, a, size) {   // a rectangular stamp: what is potential or not wired says so on screen
    if (a <= 0) return; size = size || 30; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 44; c.restore();
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.strokeRect(cx - w / 2, y - size - 12, w, size + 30); c.restore();
    mono(s, cx, y + 2, size, color, a, 'center');
  }
  function pkg(x, y, s, label, color, a, lw) {   // a package: a box with a zip line down its face
    if (a <= 0) return;
    box(x - s / 2, y - s / 2, s, s, s * 0.08, color, a, lw || 3);
    c.save(); c.globalAlpha *= a * 0.8; c.strokeStyle = color; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, y - s / 2); c.lineTo(x, y + s * 0.1); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 2; rrect(x - s * 0.06, y + s * 0.1, s * 0.12, s * 0.16, 4); c.stroke(); c.restore();
    if (label) mono(label, x, y + s / 2 + Math.max(22, s * 0.22), Math.max(18, s * 0.2), color, a, 'center');
  }
  function saucer(x, y, s, color, a) {   // an agent, drawn in line: a small saucer with a dome
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x, y, s, s * 0.32, 0, 0, 7); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.12, s * 0.42, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    [-0.5, 0, 0.5].forEach(function (f) { c.beginPath(); c.arc(x + f * s, y + s * 0.05, 3, 0, 7); c.stroke(); });
    c.restore();
  }
  function spark(x, y, r, color, a) {    // the intention: a small gold star of four strokes
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
    [0, 1, 2, 3].forEach(function (i) { var an = i * Math.PI / 4 * 2 + Math.PI / 4 * (i % 2 ? 0 : 0); c.moveTo(x + Math.cos(an) * r * 0.3, y + Math.sin(an) * r * 0.3); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); });
    c.stroke(); c.restore();
  }
  function book(x, y, s, color, a) {     // an open book in line (teach)
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y - s * 0.3); c.quadraticCurveTo(x - s * 0.5, y - s * 0.45, x - s, y - s * 0.3); c.lineTo(x - s, y + s * 0.4); c.quadraticCurveTo(x - s * 0.5, y + s * 0.25, x, y + s * 0.4); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(x, y - s * 0.3); c.quadraticCurveTo(x + s * 0.5, y - s * 0.45, x + s, y - s * 0.3); c.lineTo(x + s, y + s * 0.4); c.quadraticCurveTo(x + s * 0.5, y + s * 0.25, x, y + s * 0.4); c.closePath(); c.stroke();
    c.restore();
  }
  function shot(img, x, y, w, h, sy, a) {   // real footage (Playwright, 390 px @2x) inside a phone drawn in line
    if (a <= 0) return;
    box(x - 14, y - 14, w + 28, h + 28, 46, CREAM, a, 3);
    if (img && img.complete && img.naturalWidth) {
      var sw = img.naturalWidth, sh = Math.min(img.naturalHeight - sy, sw * h / w);
      c.save(); c.globalAlpha *= a; rrect(x, y, w, h, 34); c.clip(); c.drawImage(img, 0, sy, sw, sh, x, y, w, w * sh / sw); c.restore();
    }
  }
  function foot(s, y, a) { if (a <= 0) return; c.save(); c.globalAlpha *= 0.6 * a; textBlock(c, s, 540, y, 900, 22, CREAM, 'center', true); c.restore(); }   // wraps
  function person(p, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; var tip = stroke(c, G.person, p, CREAM, 4); pen(c, tip); c.restore(); }

  function envelope(x, y, s, color, a) {   // a letter in line
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineJoin = 'round';
    c.strokeRect(x - s / 2, y - s * 0.32, s, s * 0.64);
    c.beginPath(); c.moveTo(x - s / 2, y - s * 0.32); c.lineTo(x, y + s * 0.06); c.lineTo(x + s / 2, y - s * 0.32); c.stroke(); c.restore();
  }
  function cross(x, y, s, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); c.restore(); }
  function arrowV(x, y0, y1, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.moveTo(x - 12, y1 - 14); c.lineTo(x, y1); c.lineTo(x + 12, y1 - 14); c.stroke(); c.restore(); }
  function door(p, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; var tip = stroke(c, G.door, p, color || CREAM, 4); if (p < 1) pen(c, tip); c.restore(); }
  function ring(x, y, r, color, a, lw) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = lw || 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); }
  var FLOW = [['y@æl.net', 'y@æl.net', 'y@æl.net'], ['arrival event · authenticated', 'evento de llegada · autenticado', 'evento de chegada · autenticado'], ['classification', 'clasificación', 'classificação'], ['pc://mail', 'pc://mail', 'pc://mail'], ['YAEL DECIDES', 'YAEL DECIDE', 'YAEL DECIDE']];
  function flow(a, lit, dim) {
    FLOW.forEach(function (f, i) { var b = a(i), y = 420 + i * 190, col = i === 4 ? GOLD : CREAM;
      chipC(540, y, X(f[0], f[1], f[2]), col, b * dim, i === 0 || i === 3 ? 34 : 28);
      if (i < 4) arrowV(540, y + 34, y + 130, GOLD, b * dim * 0.8);
    });
  }

  var DRAW = {
    title: function (u, t) {
      var a = k(0.2, 0.8);
      c.save(); c.font = '150px ' + SERIF; var w1 = c.measureText('æl').width, w2 = c.measureText('.net').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2;
      serif('æl', x0, 470, 150, CREAM, a); serif('.net', x0 + w1, 470, 150, GOLD, a);
      mono('xn--l-3fa.net', 540, 560, 36, GOLD, 0.85 * k(0.6, 1.1), 'center');
      door(k(0.5, 2.2), CREAM, 1);
      c.save(); c.globalAlpha *= k(1.6, 2.2); stroke(c, G.arrive, k(1.6, 2.8), GOLD, 3, 0.8); c.restore();
      spark(540, 1200, 40, GOLD, k(2.6, 3.0));
      mono(X('YOU · arriving with an intention', 'TÚ · llegas con una intención', 'VOCÊ · chegando com uma intenção'), 540, 1600, 28, CREAM, 0.8 * k(2.8, 3.3), 'center');
      foot(X('the common front door · #aelnet', 'la puerta de entrada común · #aelnet', 'a porta de entrada comum · #aelnet'), 640, k(1.2, 1.8));
    },
    define: function (u, t) {
      serif('æl', 540, 560, 260, CREAM, k(0.0, 0.5), false, 'center');
      var w = ['Agentic', 'environment', 'language'];
      w.forEach(function (x, i) { var b = k(0.5 + i * 0.35, 0.9 + i * 0.35); mono(x, 540, 760 + i * 80, 52, i === 0 ? GOLD : CREAM, b, 'center'); });
      mono('"Agentic_environment_language"', 540, 1080, 30, GOLD, 0.85 * k(1.8, 2.2), 'center');
      foot(X('Yael Méndez’s definition, 16 Oct 2026', 'definición de Yael Méndez, 16 oct 2026', 'definição de Yael Méndez, 16 out 2026'), 1160, k(2.1, 2.5));
      door(1, CREAM, 0.25 * k(0.0, 0.6));
    },
    lobby: function (u, t) {
      shot(imgs.hero, 250, 250, 580, 1100, 0, k(0.0, 0.5));
      chipC(540, 1440, X('LIVE TODAY · æl.net', 'EN VIVO HOY · æl.net', 'NO AR HOJE · æl.net'), GOLD, k(0.4, 0.8), 24);
      foot(X('real capture, 1 Jan 2027 · xn--l-3fa.net · 390 px · «Three games, one door»', 'captura real, 1 ene 2027 · xn--l-3fa.net · 390 px · «Tres juegos, una puerta»', 'captura real, 1 jan 2027 · xn--l-3fa.net · 390 px · site em EN/ES'), 1500, k(0.8, 1.2));
    },
    gates: function (u, t) {
      var d = VO[3][1], sw = k(d * 0.45, d * 0.45 + 0.5);
      shot(imgs.demo, 250, 250, 580, 1100, 0, k(0.0, 0.4) * (1 - sw));
      shot(imgs.bad, 250, 250, 580, 1100, 0, sw);
      chipC(540, 1440, X('EVIDENCE BUS · SHA-256', 'EVIDENCE BUS · SHA-256', 'EVIDENCE BUS · SHA-256'), GOLD, k(0.5, 0.9), 24);
      foot(X('real flight, 1 Jan 2027 · each gate lights a node and writes a receipt', 'vuelo real, 1 ene 2027 · cada puerta enciende un nodo y escribe un recibo', 'voo real, 1 jan 2027 · cada portal acende um nó e escreve um recibo'), 1500, k(0.9, 1.3));
    },
    hold: function (u, t) {
      shot(imgs.mine, 250, 250, 580, 1100, 0, k(0.0, 0.4));
      chipC(540, 1440, X('hold v| · agents fly with you · authority stays yours', 'mantén v| · los agentes vuelan contigo', 'segure v| · os agentes voam com você'), GOLD, k(0.6, 1.0), 22);
      foot(X('real capture: the lock gate while holding v| (Space)', 'captura real: la puerta del candado manteniendo v| (Espacio)', 'captura real: o portal do cadeado segurando v| (Espaço)'), 1500, k(1.0, 1.4));
    },
    school: function (u, t) {
      book(540, 560, 150, CREAM, k(0.0, 0.5));
      mono('p5.js · sketch', 540, 720, 30, CREAM, 0.8 * k(0.4, 0.8), 'center');
      arrowV(540, 760, 880, GOLD, k(0.8, 1.2));
      ring(540, 1060, 150, GOLD, k(1.2, 1.6), 6); ring(540, 1060, 110, CREAM, 0.6 * k(1.4, 1.8), 2);
      mono(X('GATE', 'PUERTA', 'PORTAL'), 540, 1072, 40, GOLD, k(1.5, 1.9), 'center');
      serif(X('A class exercise becomes a gate', 'Un ejercicio de clase se vuelve puerta', 'Um exercício de aula vira um portal'), 540, 1320, 50, CREAM, k(2.0, 2.6), true, 'center');
      foot(X('Diplomado pasaje «Tu primera puerta en ORÆGN» (Classroom, 30 Dec 2026)', 'pasaje del Diplomado «Tu primera puerta en ORÆGN» (Classroom, 30 dic 2026)', 'pasaje do Diplomado «Tu primera puerta en ORÆGN» (Classroom, 30 dez 2026)'), 1410, k(2.4, 2.8));
    },
    mail: function (u, t) {
      var lanes = ['privateclient', 'commandprompt', 'llmstore', 'aestore', 'aelapp', 'waetz', 'iaamano', 'molt', 'cli', 'zacapa'];
      lanes.forEach(function (n, i) { var b = k(0.1 + i * 0.08, 0.4 + i * 0.08), x = i < 5 ? 80 : 1000, y = 360 + (i % 5) * 110;
        mono(n, x, y, 24, CREAM, 0.75 * b, i < 5 ? 'left' : 'right');
        c.save(); c.globalAlpha *= 0.45 * b; c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(i < 5 ? 300 : 780, y - 8); c.quadraticCurveTo(540, y + 200, 540, 1010); c.stroke(); c.restore();
      });
      envelope(540, 1080, 170, GOLD, k(1.0, 1.4));
      mono('y@æl.net', 540, 1260, 52, GOLD, k(1.4, 1.9), 'center');
      foot(X('lanes are aliases on æl.net · one mailbox receives them', 'los carriles son alias en æl.net · un buzón los recibe', 'as faixas são aliases em æl.net · uma caixa recebe todas'), 1350, k(2.0, 2.4));
    },
    flow: function (u, t) {
      flow(function (i) { return k(0.2 + i * 0.45, 0.6 + i * 0.45); }, -1, 1);
      stamp(540, 1400, X('DESIGN · 25 DEC 2026', 'DISEÑO · 25 DIC 2026', 'DESENHO · 25 DEZ 2026'), CREAM, k(2.6, 3.0), 28);
    },
    potential: function (u, t) {
      flow(function () { return 1; }, -1, 0.3);
      c.save(); c.globalAlpha *= 0.92 * k(0.3, 0.7); c.fillStyle = INK; c.fillRect(150, 740, 780, 110); c.restore();
      c.save(); c.globalAlpha *= 0.92 * k(1.3, 1.7); c.fillStyle = INK; c.fillRect(110, 970, 860, 170); c.restore();
      stamp(540, 820, X('POTENTIAL · NOT WIRED', 'POTENCIAL · SIN CONECTAR', 'POTENCIAL · NÃO CONECTADO'), RED, k(0.3, 0.7), 40);
      stamp(540, 1030, X('FIRST TEST: ONE LANE · TEST ONLY', 'PRIMERA PRUEBA: UN CARRIL · SOLO TEST', 'PRIMEIRO TESTE: UMA FAIXA · SÓ TEST'), GOLD, k(1.3, 1.7), 28);
      foot(X('production mail untouched', 'sin tocar el correo de producción', 'sem tocar o correio de produção'), 1120, k(1.8, 2.2));
    },
    noauth: function (u, t) {
      door(1, CREAM, 0.7 * k(0.0, 0.4));
      var ex = 540 - 380 * (1 - k(0.2, 1.2)); envelope(ex, 1250, 130, CREAM, k(0.0, 0.3));
      chipC(540, 600, X('THE DOOR ROUTES', 'LA PUERTA ENRUTA', 'A PORTA ENCAMINHA'), GOLD, k(0.9, 1.3), 30);
      var r = [[X('reply', 'respuesta', 'resposta'), 250], [X('send', 'envío', 'envio'), 540], [X('execute', 'ejecución', 'execução'), 830]];
      r.forEach(function (q, i) { var b = k(1.6 + i * 0.4, 2.0 + i * 0.4); mono(q[0], q[1], 1660 - 180, 30, CREAM, b, 'center'); cross(q[1], 1400, 30, RED, k(1.9 + i * 0.4, 2.2 + i * 0.4)); });
      foot(X('«no inbound message can authorize a reply, a send, or an execution»', '«ningún mensaje entrante puede autorizar una respuesta, un envío ni una ejecución»', '«nenhuma mensagem recebida pode autorizar uma resposta, um envio ou uma execução»'), 380, k(2.8, 3.2));
    },
    decide: function (u, t) {
      person(k(0.0, 1.2), 1);
      lock(760, 1250, 90, GOLD, k(0.9, 1.3));
      mono('HUMAN://ROOT', 540, 1080, 40, GOLD, k(0.6, 1.0), 'center');
      serif(X('Evidence ≠ Authority', 'Evidencia ≠ Autoridad', 'Evidência ≠ Autoridade'), 540, 760, 72, CREAM, k(1.2, 1.8), true, 'center');
      foot(X('supervision informs · the human decides', 'la supervisión informa · decide el ser humano', 'a supervisão informa · quem decide é o humano'), 860, k(1.6, 2.0));
    },
    close: function (u, t) {
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var tip = stroke(c, G.seal, k(0.1, 1.2), GOLD, 4); pen(c, tip);
      var s = k(0.5, 1.0);
      c.save(); c.font = '96px ' + MONO; var w1 = c.measureText('>_').width; c.font = '150px ' + SERIF; var w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + 10 + w2) / 2;
      mono('>_', x0, 805, 96, GOLD, s); serif('æ', x0 + w1 + 10, 812, 150, CREAM, s);
      mono(X('MISSION', 'MISIÓN', 'MISSÃO'), 540, 1010, 28, GOLD, k(0.7, 1.1), 'center');
      c.save(); c.globalAlpha *= k(0.9, 1.5); textBlock(c, X('<i>Create the conditions to discover and teach people early what we learn late.</i>', '<i>Crear las condiciones para descubrir y enseñar temprano lo que aprendemos tarde.</i>', '<i>Criar as condições para descobrir e ensinar cedo o que aprendemos tarde.</i>'), 540, 1090, 860, 50, CREAM, 'center'); c.restore();
      mono('#aelnet · #opensourceware', 540, 1370, 32, GOLD, k(1.4, 1.9), 'center');
      mono('æl.net · HUMAN://ROOT · æ:///', 540, 1430, 26, CREAM, 0.6 * k(1.6, 2.1), 'center');
    },
    aedude: function (u, t) {   // Picasso line → neon: the æ is traced in one cream line, then the neon lights
      c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var lp = draw(k(0.05, 0.85)), la = 1 - k(0.95, 1.35);
      if (lp > 0) { c.save(); c.globalAlpha *= la; c.font = '520px ' + SERIF; c.textAlign = 'center'; c.strokeStyle = CREAM; c.lineWidth = 4; c.setLineDash([2600 * lp, 2600]); c.strokeText('æ', 540, 1110); c.restore(); }
      var a = k(0.65, 1.15) * (1 - k(2.3, 2.7)), img = imgs.aeSoft || imgs.ae;
      var fl = RM ? 1 : (t < S0 + 1.25 ? (mulberry32(Math.floor(t * 24))() > 0.35 ? 1 : 0.25) : 1);
      if (img && (img.getContext || (img.complete && img.naturalWidth))) { c.save(); c.globalAlpha *= a * fl; c.globalCompositeOperation = 'screen'; c.drawImage(img, 180, 600, 720, 720); c.restore(); }
      mono('æ dude', 540, 1420, 32, '#9fc0ff', a * 0.8, 'center');
    },
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#aelnet'): L:// emblem, separate from æ dude
      var a = k(0.0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#aelnet', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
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
      chapter(lang === 'es' ? s[4] : lang === 'pt' ? s[5] : s[3], a);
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
    for (i = 0; i * 3.75 < 55.0; i++) {
      var t0 = i * 3.75, t1 = Math.min(t0 + 3.75 + 0.6, 55.7); if (t1 < from) continue;
      CH[i % 8].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = j === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = (j - 1.5) * 3;
        var peak = (j === 0 ? 0.07 : 0.035) * (t0 < 4 ? 0.7 : 1);
        g.gain.setValueAtTime(0, at(t0)); g.gain.linearRampToValueAtTime(peak, at(t0 + 0.9)); g.gain.setValueAtTime(peak, at(t1 - 0.8)); g.gain.linearRampToValueAtTime(0, at(t1));
        o.connect(g); g.connect(lp); o.start(at(t0)); o.stop(at(t1) + 0.05);
      });
    }
    // gold bell at each chapter (and a high pluck when the line finishes)
    SCENES.slice(1, 12).forEach(function (s, k) { events.push([s[0] + 0.3, 74 + (k % 3) * 3, 0.06]); });   // one bell per chapter
    events.push([SCENES[6][0] + 2.2, 83, 0.05], [SCENES[7][0] + 1.1, 86, 0.05], [SCENES[11][0] + 0.6, 79, 0.05]);   // same SHA-256, the tests say OK, the seal
    events.forEach(function (e) {
      if (e[0] < from) return;
      [1, 2.01].forEach(function (mult, j) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(e[1]) * mult;
        g.gain.setValueAtTime(0, at(e[0])); g.gain.linearRampToValueAtTime(e[2] / (j + 1), at(e[0]) + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at(e[0]) + 2.4);
        o.connect(g); g.connect(master); o.start(at(e[0])); o.stop(at(e[0]) + 2.5);
      });
    });
    // neon hum for the æ dude, then a soft final chord under the card
    if (from < 57.9) {
      var h = ac.createOscillator(), hg = ac.createGain(), hf = ac.createBiquadFilter(); h.type = 'sawtooth'; h.frequency.value = 120; hf.type = 'lowpass'; hf.frequency.value = 420;
      var hs = Math.max(56.2, from); hg.gain.setValueAtTime(0, at(hs)); hg.gain.linearRampToValueAtTime(0.06, at(Math.max(56.8, hs + 0.1))); hg.gain.setValueAtTime(0.06, at(57.5)); hg.gain.linearRampToValueAtTime(0, at(57.9));
      h.connect(hf); hf.connect(hg); hg.connect(master); h.start(at(hs)); h.stop(at(58.0));
    }
    if (from < T) [40, 47, 52, 56, 59].forEach(function (m, j) {
      var o = ac.createOscillator(), g = ac.createGain(), s0 = Math.max(57.9, from); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, at(s0)); g.gain.linearRampToValueAtTime(j ? 0.03 : 0.06, at(Math.max(58.6, s0 + 0.1))); g.gain.linearRampToValueAtTime(0, at(T));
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
    var recSound = null;
    rec.onstop = function () {
      if (recSound) try { recSound.disconnect(); } catch (e) {}
      var type = rec.mimeType || mime || 'video/webm', ext = /mp4/.test(type) ? 'mp4' : 'webm';
      var url = URL.createObjectURL(new Blob(chunks, { type: type })), a = document.getElementById('dl');
      a.href = url; a.download = SLUG + '.' + ext; a.textContent = U('dlrec') + ext + ')'; a.hidden = false;
      rec = null; btn.rec.textContent = U('rec');
    };
    t = 0; rec.start(1000); recSound = score(ac, dest, 0); if (vsrc) vsrc.connect(dest); soundOn = true; play(); btn.rec.textContent = U('stop');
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
    imgs.ae = new Image(); imgs.ae.src = 'assets/ae-dude-neon.png';
    imgs.oso = new Image(); imgs.oso.src = 'assets/oso-card.jpg';
    ['hero', 'demo', 'bad', 'mine'].forEach(function (n) { imgs[n] = new Image(); imgs[n].src = 'assets/cap-' + n + '.jpg'; });
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'l1', 'l2', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso, imgs.hero, imgs.demo, imgs.bad, imgs.mine].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
    window.OSW = { T: T, W: W, H: H, SCENES: SCENES, CUES: CUES, ALT: ALT, LANG: PRIMARY, ALT_LANG: ALTL, VO: VO, frame: function (x) { t = x; frame(x); }, setLang: function (l) { lang = l; frame(t); }, renderAudio: renderAudio, ready: Promise.all([fontsReady, imgReady]) };
    fit();
    if (EXPORT) { window.OSW.ready.then(function () { fit(); window.OSW.isReady = true; }); return; }
    window.OSW.ready.then(fit);
    document.getElementById('stage').addEventListener('click', function () { playing ? pause() : play(); });
    btn.play.addEventListener('click', function () { playing ? pause() : play(); });
    btn.sound.addEventListener('click', function () { soundOn = !soundOn; if (soundOn && !ac) initAudio(); if (ac && ac.resume) ac.resume(); soundOn ? startSound() : stopSound(); ui(); });
    btn.l1.addEventListener('click', function () { lang = PRIMARY; document.documentElement.lang = HTMLLANG[PRIMARY]; ui(); frame(t); });
    btn.l2.addEventListener('click', function () { lang = ALTL; document.documentElement.lang = HTMLLANG[ALTL]; ui(); frame(t); });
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
