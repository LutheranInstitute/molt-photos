// PrivateClient.ai · pc:// — live HTML film · æ://motion_pictures/privateclient-ai-es · Español version (also privateclient-ai-en / -es / -pt)
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Story (from Yael's brief): agents page the human; the human holds v| to sign; every result leaves a receipt. PrivateClient.ai is the cockpit
// where the agentic private client enters the æ:/// protocol. Many agents. One principal. Next door after llm-store-* and ae-store-*.
// The phone footage is a real capture of the PÆGR Space (HF CommandPrompt/paegr, paegr.js 0.4.0), 1 Jan 2027. pc://mail is a DESIGN (TEST only);
// pc://key (passkey signing) is POTENTIAL / NOT WIRED; the Private Client edition is packaged, not deployed (privateclient.ai/cli/paegr/ → 404).
// Facts: LutheranInstitute/paegr (README, MIT). See manifest.json receipt.sources.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), es-419; synthetic, CPU, no cloning.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'privateclient-ai-es', PRIMARY = 'es', ALTL = 'en';
  var HTMLLANG = {"en": "en", "es": "es-419", "pt": "pt-BR"};
  // the voice track: [start, duration] of each spoken line (s), measured from assets/voz.m4a
  var VO = [[0.35, 4.136], [4.87, 2.545], [7.798, 5.043], [13.225, 4.263], [17.872, 4.188], [22.443, 4.272], [27.1, 4.996], [32.479, 4.218], [37.082, 4.023], [41.489, 3.484], [45.356, 4.224], [49.965, 3.535]];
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
    [0.3, 4.79, "sub", "privateclient.ai: la cabina donde <b>el cliente privado agéntico</b> entra al protocolo æ:///."],
    [4.77, 7.72, "sub", "Los agentes no deciden: <b>le avisan a la persona.</b>"],
    [7.7, 13.14, "sub", "PÆGR es un pager para agentes en un solo archivo, <b>paegr.js</b>, con licencia MIT."],
    [13.12, 17.79, "sub", "Una acción æ2 espera una firma. La persona <b>mantiene v| para firmar.</b>"],
    [17.77, 22.36, "sub", "Firmado. <b>Cada resultado deja un recibo</b>, encadenado con SHA-256."],
    [22.34, 27.02, "sub", "Desde la 0.2, cada recibo lleva su nivel, su espacio y <b>una dirección æ:///.</b>"],
    [27.0, 32.4, "sub", "Yael: en PrivateClient.ai, PÆGR <b>se vuelve un cliente privado agéntico.</b> La parte .ai."],
    [32.38, 37.0, "sub", "Los carriles de correo, pc://mail, son un diseño. Una primera prueba: <b>solo en TEST.</b>"],
    [36.98, 41.41, "sub", "Ningún mensaje entrante puede <b>autorizar</b> una respuesta, un envío ni una ejecución."],
    [41.39, 45.28, "sub", "La firma con passkey, pc://key, es potencial, <b>aún sin conectar.</b>"],
    [45.26, 49.89, "sub", "La edición Private Client de PÆGR está empaquetada. <b>Desplegarla lo decide Yael.</b>"],
    [49.87, 53.8, "sub", "Muchos agentes. <b>Un principal.</b> La persona mantiene v|."],
    [55.7, 57.9, "vtt", "#privateclient · #opensourceware · pc://"]
  ];
  // ---- EN dictionary over the ES cues (no second file). ----
  var ALT = {
    "privateclient.ai: la cabina donde <b>el cliente privado agéntico</b> entra al protocolo æ:///.": "privateclient.ai: the cockpit where <b>the agentic private client</b> enters the æ:/// protocol.",
    "Los agentes no deciden: <b>le avisan a la persona.</b>": "Agents do not decide. <b>They page the human.</b>",
    "PÆGR es un pager para agentes en un solo archivo, <b>paegr.js</b>, con licencia MIT.": "PÆGR is a pager for agents in one file, <b>paegr.js</b>, under MIT.",
    "Una acción æ2 espera una firma. La persona <b>mantiene v| para firmar.</b>": "An æ2 action waits for a signature. The human <b>holds v| to sign.</b>",
    "Firmado. <b>Cada resultado deja un recibo</b>, encadenado con SHA-256.": "Signed. <b>Every result leaves a receipt</b>, chained with SHA-256.",
    "Desde la 0.2, cada recibo lleva su nivel, su espacio y <b>una dirección æ:///.</b>": "Since 0.2, each receipt carries its tier, its space and <b>an æ:/// address.</b>",
    "Yael: en PrivateClient.ai, PÆGR <b>se vuelve un cliente privado agéntico.</b> La parte .ai.": "Yael: on PrivateClient.ai, PÆGR <b>becomes an agentic private client.</b> The .ai part.",
    "Los carriles de correo, pc://mail, son un diseño. Una primera prueba: <b>solo en TEST.</b>": "The mail lanes, pc://mail, are a design. A first test: <b>in TEST only.</b>",
    "Ningún mensaje entrante puede <b>autorizar</b> una respuesta, un envío ni una ejecución.": "No inbound message can <b>authorize</b> a reply, a send, or an execution.",
    "La firma con passkey, pc://key, es potencial, <b>aún sin conectar.</b>": "Passkey signing, pc://key, is potential. <b>Not wired yet.</b>",
    "La edición Private Client de PÆGR está empaquetada. <b>Desplegarla lo decide Yael.</b>": "The Private Client edition of PÆGR is packaged. <b>Deploying it is Yael's call.</b>",
    "Muchos agentes. <b>Un principal.</b> La persona mantiene v|.": "Many agents. <b>One principal.</b> The human holds v|."
  };
  var lang = PRIMARY;
  function tr(h) { return lang !== PRIMARY && Object.prototype.hasOwnProperty.call(ALT, h) ? ALT[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapter EN, ES, PT] ----
  // Built from this language's voice track (VO[i] = [start, dur] of spoken line i+1), so every version keeps the same cut.
  function sEnd(i) { return i + 1 < VO.length ? VO[i + 1][0] + 0.1 : 54.2; }
  var IDS = ['title', 'page', 'paegr', 'ask', 'signed', 'address', 'quote', 'mail', 'gate', 'key', 'edition', 'close'];
  var CH = {
    page: ['01 / AGENTS PAGE THE HUMAN', '01 / LOS AGENTES AVISAN', '01 / OS AGENTES AVISAM'],
    paegr: ['02 / PÆGR · paegr.js', '02 / PÆGR · paegr.js', '02 / PÆGR · paegr.js'],
    ask: ['03 / HOLD v| · REAL', '03 / MANTÉN v| · REAL', '03 / SEGURE v| · REAL'],
    signed: ['04 / THE RECEIPT · REAL', '04 / EL RECIBO · REAL', '04 / O RECIBO · REAL'],
    address: ['05 / æ:/// ADDRESS', '05 / DIRECCIÓN æ:///', '05 / ENDEREÇO æ:///'],
    quote: ['06 / THE .ai PART', '06 / LA PARTE .ai', '06 / A PARTE .ai'],
    mail: ['07 / pc://mail · DESIGN', '07 / pc://mail · DISEÑO', '07 / pc://mail · DESIGN'],
    gate: ['08 / NO INBOUND AUTHORITY', '08 / NADA ENTRANTE AUTORIZA', '08 / NADA RECEBIDO AUTORIZA'],
    key: ['09 / pc://key · POTENTIAL', '09 / pc://key · POTENCIAL', '09 / pc://key · POTENCIAL'],
    edition: ['10 / PRIVATE CLIENT EDITION', '10 / EDICIÓN PRIVATE CLIENT', '10 / EDIÇÃO PRIVATE CLIENT']
  };
  var SCENES = IDS.map(function (id, i) { var ch = CH[id] || ['', '', '']; return [i ? VO[i][0] - 0.15 : 0, i === 11 ? 55.6 : sEnd(i) + 0.05, id, ch[0], ch[1], ch[2]]; });
  SCENES.push([55.45, 58.15, 'aedude', '', '', ''], [58.0, T, 'card', '', '', '']);
  var S0 = 0, T_now = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }     // ss() relative to the start of the scene being drawn
  function X(en, es, pt) { return lang === 'es' ? es : lang === 'pt' ? pt : en; }   // on-screen labels in the language on screen

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // the principal: head and shoulders in one line
    G.person = withLen(spline([[380, 1500], [420, 1400], [500, 1370], [510, 1335], [490, 1300], [500, 1250], [540, 1232], [580, 1250], [590, 1300], [570, 1335], [580, 1370], [660, 1400], [700, 1500]], 12));
    // the cockpit: a windshield arc over the principal and a console line
    G.cockpit = withLen(spline([[150, 1520], [190, 1130], [360, 930], [540, 890], [720, 930], [890, 1130], [930, 1520]], 18));
    G.console = withLen([[230, 1520], [330, 1450], [750, 1450], [850, 1520]]);
    G.seal = withLen(Array.from({ length: 241 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 240; var r = 150 + 9 * Math.sin(a * 11); return [540 + r * Math.cos(a), 760 + r * Math.sin(a)]; }));
    G.ring = withLen(Array.from({ length: 181 }, function (_, i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 180; return [540 + 300 * Math.cos(a), 1270 + 300 * Math.sin(a) * 0.42]; }));
    // a key in line (passkey, potential)
    G.key = withLen(Array.from({ length: 121 }, function (_, i) { var a = i * Math.PI * 2 / 120; return [400 + 90 * Math.cos(a), 800 + 90 * Math.sin(a)]; }).concat([[490, 800], [760, 800], [760, 860], [760, 800], [700, 800], [700, 850]]));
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

  function pager(x, y, w, h, color, a, l1, l2, fill) {   // a pager drawn in line: body, screen, two buttons
    if (a <= 0) return;
    box(x - w / 2, y - h / 2, w, h, 22, color, a, 4);
    c.save(); c.globalAlpha *= a; if (fill) { c.fillStyle = fill; rrect(x - w / 2 + 18, y - h / 2 + 18, w - 36, h * 0.58, 8); c.fill(); }
    c.strokeStyle = color; c.lineWidth = 2; rrect(x - w / 2 + 18, y - h / 2 + 18, w - 36, h * 0.58, 8); c.stroke();
    [-1, 1].forEach(function (s) { c.beginPath(); c.arc(x + s * w * 0.18, y + h * 0.3, 9, 0, 7); c.stroke(); }); c.restore();
    if (l1) mono(l1, x, y - h / 2 + 18 + h * 0.58 * 0.42, Math.min(26, h * 0.16), fill ? INK : color, a, 'center');
    if (l2) mono(l2, x, y - h / 2 + 18 + h * 0.58 * 0.8, Math.min(24, h * 0.14), fill ? INK : color, a, 'center');
  }
  function env(x, y, s, color, a) {   // an envelope in line
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineJoin = 'round';
    c.strokeRect(x - s / 2, y - s * 0.33, s, s * 0.66); c.beginPath(); c.moveTo(x - s / 2, y - s * 0.33); c.lineTo(x, y + s * 0.05); c.lineTo(x + s / 2, y - s * 0.33); c.stroke(); c.restore();
  }
  function cross(x, y, s, color, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); c.restore(); }
  function arrow(x1, y1, x2, y2, color, a, dash) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.lineCap = 'round'; if (dash) c.setLineDash([10, 10]);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); var an = Math.atan2(y2 - y1, x2 - x1);
    c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 22 * Math.cos(an - 0.45), y2 - 22 * Math.sin(an - 0.45)); c.moveTo(x2, y2); c.lineTo(x2 - 22 * Math.cos(an + 0.45), y2 - 22 * Math.sin(an + 0.45)); c.stroke(); c.restore();
  }
  function vbar(x, y, s, color, a, p) {   // the v| hold-to-sign mark, with a fill bar p (0..1)
    if (a <= 0) return; mono('v|', x, y, s, color, a, 'center');
    if (p !== undefined) { box(x - 160, y + 26, 320, 20, 10, color, a, 2); c.save(); c.globalAlpha *= a; c.fillStyle = color; rrect(x - 156, y + 30, 312 * clamp(p, 0, 1), 12, 6); c.fill(); c.restore(); }
  }
  function cockpit(p, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; var tip = stroke(c, G.cockpit, p, CREAM, 3, 0.8); stroke(c, G.console, clamp(p * 1.4 - 0.4, 0, 1), CREAM, 3, 0.6); if (p < 1) pen(c, tip); c.restore(); }
  var RCPT = [['æ:///paegr/receipts/001#eea35af77bc3', 'æ1'], ['æ:///paegr/receipts/002#2720f3c1b30d', 'æ2']];   // from the real capture (cap/states.json)

  var DRAW = {
    title: function (u, t) {
      var a = k(0.2, 0.8);
      c.save(); c.font = '118px ' + SERIF; var w1 = c.measureText('PrivateClient').width, w2 = c.measureText('.ai').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2;
      serif('PrivateClient', x0, 470, 118, CREAM, a); serif('.ai', x0 + w1, 470, 118, GOLD, a);
      mono(X('the æ:/// protocol · pc://', 'el protocolo æ:/// · pc://', 'o protocolo æ:/// · pc://'), 540, 570, 40, GOLD, k(0.6, 1.1), 'center');
      cockpit(k(0.8, 2.6), 1);
      person(k(1.4, 2.6), 1);
      [[250, 760], [830, 760], [540, 690]].forEach(function (p, i) { saucer(p[0], p[1], 44, CREAM, 0.7 * k(2.2 + i * 0.2, 2.6 + i * 0.2)); });
      mono(X('AGENTIC PRIVATE CLIENT', 'CLIENTE PRIVADO AGÉNTICO', 'CLIENTE PRIVADO AGÊNTICO'), 540, 1585, 30, GOLD, k(2.8, 3.3), 'center');
      foot('#privateclient · PrivateClient.ai', 640, k(1.2, 1.8));
    },
    page: function (u, t) {
      person(1, 1);
      var P = [[200, 560], [420, 470], [660, 470], [880, 560], [540, 680]];
      P.forEach(function (p, i) { var b = k(0.1 + i * 0.12, 0.4 + i * 0.12);
        saucer(p[0], p[1], 60, CREAM, b);
        arrow(p[0], p[1] + 34, 540 + (p[0] - 540) * 0.25, 990, GOLD, 0.55 * k(0.6 + i * 0.1, 1.0 + i * 0.1), true);
      });
      pager(540, 1080, 340, 150, GOLD, k(0.9, 1.3), X('agent → HUMAN', 'agente → PERSONA', 'agente → PESSOA'), 'page', k(1.4, 1.6) > 0.5 ? '#92b84a' : null);
      chipC(540, 360, X('AGENTS · page', 'AGENTES · avisan', 'AGENTES · avisam'), CREAM, k(0.9, 1.3), 24);
      chipC(540, 1585, X('HUMAN · decides', 'PERSONA · decide', 'PESSOA · decide'), GOLD, k(1.4, 1.8), 24);
      serif(X('Many agents. One principal.', 'Muchos agentes. Un principal.', 'Muitos agentes. Um principal.'), 540, 285, 52, CREAM, k(1.8, 2.3), true, 'center');
    },
    paegr: function (u, t) {
      serif('PÆGR', 540, 400, 150, CREAM, k(0.0, 0.5), false, 'center');
      mono(X('a pager for agents · one file · no dependencies', 'un pager para agentes · un archivo · sin dependencias', 'um pager para agentes · um arquivo · sem dependências'), 540, 470, 26, GOLD, k(0.3, 0.8), 'center');
      win(110, 530, 860, 560, ['github.com/', 'LutheranInstitute/paegr', ''], k(0.4, 0.9));
      var L2 = [['<script src="paegr.js"></script>', GOLD, 0.8], ['const p = PAEGR.create();', CREAM, 1.2], ['p.page({ from: "agent",', CREAM, 1.6], ['         msg: "Task done." });', CREAM, 1.9], ['p.receipt({ tier: "æ2" })', GREEN, 2.3]];
      L2.forEach(function (l, i) { var b = k(l[2], l[2] + 0.3); if (b > 0) { c.save(); c.globalAlpha *= b; codeLine(l[0], 150, 680 + i * 66, l[1]); c.restore(); } });
      chipC(540, 1200, 'MIT · paegr.js', GREEN, k(2.6, 3.0), 28);
      pager(540, 1380, 300, 130, CREAM, k(2.8, 3.3), '', '', null);
      foot(X('source: github.com/LutheranInstitute/paegr · distribution: HF Space CommandPrompt/paegr', 'fuente: github.com/LutheranInstitute/paegr · distribución: HF Space CommandPrompt/paegr', 'fonte: github.com/LutheranInstitute/paegr · distribuição: HF Space CommandPrompt/paegr'), 1520, k(3.0, 3.5));
    },
    ask: function (u, t) {
      var d = VO[3][1], sw = k(d * 0.55, d * 0.55 + 0.4);
      shot(imgs.ask, 250, 250, 580, 1100, 209, k(0.0, 0.5) * (1 - sw));
      shot(imgs.hold, 250, 250, 580, 1100, 209, sw);
      chipC(540, 1440, X('æ2 · WAITS FOR A SIGNATURE', 'æ2 · ESPERA UNA FIRMA', 'æ2 · ESPERA UMA ASSINATURA'), GOLD, k(0.4, 0.8), 24);
      foot(X('real capture, 1 Jan 2027 · HF Space CommandPrompt/paegr · paegr.js 0.4.0 · 390 px · UI in Spanish', 'captura real, 1 ene 2027 · HF Space CommandPrompt/paegr · paegr.js 0.4.0 · 390 px', 'captura real, 1 jan 2027 · HF Space CommandPrompt/paegr · paegr.js 0.4.0 · 390 px · interface em espanhol'), 1500, k(0.8, 1.2));
    },
    signed: function (u, t) {
      shot(imgs.signed, 250, 250, 580, 1100, 209, k(0.0, 0.4));
      chipC(540, 1440, X('v| SIGNED · receipts/002', 'v| FIRMADO · receipts/002', 'v| ASSINADO · receipts/002'), GREEN, k(0.5, 0.9), 24);
      foot(X('receipt 002 carries prev = the SHA-256 of receipt 001 · a chain', 'el recibo 002 lleva prev = el SHA-256 del recibo 001 · una cadena', 'o recibo 002 leva prev = o SHA-256 do recibo 001 · uma cadeia'), 1500, k(1.0, 1.4));
    },
    address: function (u, t) {
      var parts = [['æ:///', GOLD, X('protocol', 'protocolo', 'protocolo')], ['paegr', CREAM, X('space', 'espacio', 'espaço')], ['/receipts/002', CREAM, X('receipt', 'recibo', 'recibo')], ['#2720f3c1b30d', GREEN, 'hash12']];
      c.save(); c.font = '40px ' + MONO; var ws = parts.map(function (p) { return c.measureText(p[0]).width; }); c.restore();
      var x = 540 - ws.reduce(function (s, w) { return s + w; }, 0) / 2;
      parts.forEach(function (p, i) { var b = k(0.2 + i * 0.35, 0.5 + i * 0.35);
        mono(p[0], x, 420, 40, p[1], b);
        c.save(); c.globalAlpha *= 0.6 * b; c.strokeStyle = p[1]; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, 444); c.lineTo(x + ws[i] - 4, 444); c.stroke(); c.restore();
        mono(p[2], x + ws[i] / 2, 486, 22, p[1], 0.85 * b, 'center'); x += ws[i]; });
      // the chain: two receipts, the second points back at the first
      RCPT.forEach(function (r, i) { var y = 640 + i * 260, b = k(1.4 + i * 0.5, 1.8 + i * 0.5);
        box(130, y, 820, 190, 14, i ? GOLD : CREAM, b, 3);
        mono(r[1], 170, y + 62, 40, i ? GOLD : CREAM, b); mono(X('tier', 'nivel', 'nível'), 170, y + 100, 20, CREAM, 0.7 * b);
        mono(r[0].replace('#', ' #'), 280, y + 62, 22, CREAM, b);
        mono(i ? 'prev = eea35af77bc3…' : 'prev = —', 280, y + 110, 22, i ? GOLD : CREAM, 0.8 * b);
        mono('space: paegr', 280, y + 152, 22, CREAM, 0.7 * b); });
      arrow(880, 900, 880, 842, GOLD, k(2.6, 3.0));
      mono(X('æ0 public · æ1 published · æ2 signed by you · æ3 custody', 'æ0 público · æ1 publicado · æ2 firmado por ti · æ3 custodia', 'æ0 público · æ1 publicado · æ2 assinado por você · æ3 custódia'), 540, 1200, 24, GOLD, 0.9 * k(2.8, 3.3), 'center');
      foot(X('the two receipts from the capture · PÆGR 0.2+ (README, LutheranInstitute/paegr)', 'los dos recibos de la captura · PÆGR 0.2+ (README, LutheranInstitute/paegr)', 'os dois recibos da captura · PÆGR 0.2+ (README, LutheranInstitute/paegr)'), 1290, k(3.0, 3.5));
    },
    quote: function (u, t) {
      cockpit(1, k(0.0, 0.4)); person(1, k(0.0, 0.4));
      pager(540, 1040, 260, 110, GOLD, k(0.3, 0.7), 'PÆGR', '', null);
      c.save(); c.globalAlpha *= k(0.6, 1.2); var tip = stroke(c, G.ring, k(0.6, 2.2), GOLD, 3, 0.7); c.restore();
      mono('æ:///', 860, 1180, 34, GOLD, k(1.8, 2.3));
      c.save(); c.globalAlpha *= k(0.8, 1.4); textBlock(c, X('«PÆGR <b>becomes an agentic private client</b> — the .ai part.»', '«PÆGR <b>se vuelve un cliente privado agéntico</b>: la parte .ai.»', '«O PÆGR <b>vira um cliente privado agêntico</b>: a parte .ai.»'), 540, 470, 820, 52, CREAM); c.restore();
      foot(X('Yael Méndez (principal), in Hark’s chat', 'Yael Méndez (principal), en el chat de Hark · traducido por Hark', 'Yael Méndez (principal), no chat do Hark · tradução de Hark'), 760, k(1.6, 2.0));
    },
    mail: function (u, t) {
      var lanes = [520, 700, 880];
      lanes.forEach(function (y, i) { var b = k(0.1 + i * 0.15, 0.5 + i * 0.15);
        c.save(); c.globalAlpha *= 0.6 * b; c.strokeStyle = CREAM; c.lineWidth = 2; c.setLineDash([16, 14]); c.beginPath(); c.moveTo(110, y); c.lineTo(760, y); c.stroke(); c.restore();
        var p = ((t - S0) * 0.22 + i * 0.31) % 1; env(140 + p * 560, y - 4, 76, CREAM, b * (1 - ss(0.85, 1, p)));
        mono(['lane A', 'lane B', 'lane C'][i], 110, y - 44, 20, CREAM, 0.6 * b); });
      pager(880, 700, 200, 330, GOLD, k(0.6, 1.0), 'pc://', 'mail', null);
      serif('pc://mail', 540, 360, 80, CREAM, k(0.2, 0.7), false, 'center');
      stamp(540, 1130, X('DESIGN · TEST ONLY', 'DISEÑO · SOLO EN TEST', 'DESIGN · SÓ EM TEST'), GOLD, k(1.6, 2.0), 36);
      foot(X('a design for PrivateClient.ai, not a running service · first test in TEST only', 'un diseño para PrivateClient.ai, no un servicio en marcha · primera prueba solo en TEST', 'um design para a PrivateClient.ai, não um serviço em funcionamento · primeiro teste só em TEST'), 1240, k(2.0, 2.4));
    },
    gate: function (u, t) {
      env(220, 560, 150, CREAM, k(0.0, 0.4)); mono(X('inbound', 'entrante', 'recebida'), 220, 690, 26, CREAM, k(0.2, 0.6), 'center');
      arrow(320, 560, 470, 560, CREAM, k(0.4, 0.8));
      lock(560, 560, 110, GOLD, k(0.5, 0.9));
      var acts = [X('reply', 'responder', 'responder'), X('send', 'enviar', 'enviar'), X('execute', 'ejecutar', 'executar')];
      acts.forEach(function (s, i) { var b = k(1.0 + i * 0.35, 1.3 + i * 0.35), y = 860 + i * 110;
        chip(300, y, s, CREAM, b, 34); cross(760, y - 14, 26, RED, k(1.3 + i * 0.35, 1.6 + i * 0.35)); });
      serif(X('No inbound message authorizes.', 'Ningún mensaje entrante autoriza.', 'Nenhuma mensagem recebida autoriza.'), 540, 1190, 50, CREAM, k(2.3, 2.8), true, 'center');
      person(k(2.0, 3.2), 0.9);
    },
    key: function (u, t) {
      var tip = stroke(c, G.key, k(0.0, 1.2), CREAM, 5); pen(c, tip);
      serif('pc://key', 540, 480, 86, CREAM, k(0.2, 0.7), false, 'center');
      mono(X('passkey signing', 'firma con passkey', 'assinatura com passkey'), 540, 560, 30, GOLD, k(0.4, 0.9), 'center');
      vbar(540, 1030, 60, CREAM, 0.6 * k(0.8, 1.2));
      stamp(540, 1240, X('POTENTIAL · NOT WIRED', 'POTENCIAL · SIN CONECTAR', 'POTENCIAL · NÃO CONECTADO'), RED, k(1.2, 1.6), 38);
      foot(X('today the signature is the hold-to-sign v| in the browser; no passkey is involved', 'hoy la firma es mantener v| en el navegador; no interviene ninguna passkey', 'hoje a assinatura é segurar v| no navegador; nenhuma passkey participa'), 1350, k(1.8, 2.2));
    },
    edition: function (u, t) {
      pkg(300, 620, 200, '', GOLD, k(0.0, 0.5), 4);
      mono('paegr', 300, 790, 30, GOLD, k(0.2, 0.6), 'center'); mono('Private Client edition', 300, 830, 22, CREAM, 0.8 * k(0.3, 0.7), 'center');
      arrow(430, 620, 640, 620, CREAM, k(0.8, 1.2), true);
      win(650, 480, 360, 280, ['', 'privateclient.ai', ''], k(1.0, 1.4));
      mono('/cli/paegr/', 830, 650, 26, CREAM, k(1.2, 1.6), 'center');
      stamp(540, 1040, X('PACKAGED · NOT DEPLOYED', 'EMPAQUETADA · SIN DESPLEGAR', 'EMPACOTADA · NÃO PUBLICADA'), GOLD, k(1.6, 2.0), 36);
      vbar(540, 1240, 64, GOLD, k(2.2, 2.6), k(2.4, 3.6));
      mono(X('deploy = Yael’s decision', 'desplegar = decisión de Yael', 'publicar = decisão de Yael'), 540, 1350, 28, CREAM, k(2.6, 3.0), 'center');
      foot(X('checked 1 Jan 2027: privateclient.ai/cli/paegr/ answers 404 (not deployed)', 'comprobado el 1 ene 2027: privateclient.ai/cli/paegr/ responde 404 (sin desplegar)', 'verificado em 1 jan 2027: privateclient.ai/cli/paegr/ responde 404 (não publicada)'), 1440, k(2.8, 3.2));
    },
    close: function (u, t) {
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var tip = stroke(c, G.seal, k(0.1, 1.2), GOLD, 4); pen(c, tip);
      var s = k(0.5, 1.0);
      c.save(); c.font = '96px ' + MONO; var w1 = c.measureText('v|').width; c.font = '150px ' + SERIF; var w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + 14 + w2) / 2;
      mono('v|', x0, 805, 96, GOLD, s); serif('æ', x0 + w1 + 14, 812, 150, CREAM, s);
      serif(X('Many agents. One principal.', 'Muchos agentes. Un principal.', 'Muitos agentes. Um principal.'), 540, 1060, 60, CREAM, k(0.7, 1.2), true, 'center');
      mono('#privateclient · #opensourceware', 540, 1160, 32, GOLD, k(1.0, 1.5), 'center');
      mono('pc:// · PÆGR · æ:/// · Evidence ≠ Authority', 540, 1230, 26, CREAM, 0.6 * k(1.2, 1.7), 'center');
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
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#privateclient'): L:// emblem, separate from æ dude
      var a = k(0.0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#privateclient', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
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
    ['ask', 'hold', 'signed'].forEach(function (n) { imgs[n] = new Image(); imgs[n].src = 'assets/cap-' + n + '.jpg'; });
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'l1', 'l2', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso, imgs.ask, imgs.hold, imgs.signed].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
