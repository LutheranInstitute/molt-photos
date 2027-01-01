// llm.store · a loja para .llm — live HTML film · æ://motion_pictures/llm-store-pt · Português version (also llm-store-en / -es / -pt)
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + WebAudio (+ one self-hosted voice track).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Story (approved by Yael): a .llm package travels from the shelf at llm.store to your own machine, runs locally with its receipts,
// and the authority never leaves HUMAN://ROOT. The shelf → machine path is POTENTIAL (not wired); the LAB footage is a real capture.
// Facts: LutheranInstitute/osw-package (README, SPEC.md v0.2, proposed; 26 acceptance tests measured 2026-12-31) and the llm.store LAB
// (lutheraninstitute.github.io/aeee-lab/lab/llm-store/, README + llms.txt). See manifest.json receipt.sources.
// Voices: wætz = Kokoro-82M pm_alex (+2 st), Asimov = Kokoro-82M pf_dora (−1.5 st), pt-BR; synthetic, CPU, no cloning.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'llm-store-pt', PRIMARY = 'pt', ALTL = 'en';
  var NREC = 3;             // receipts in this version's LAB capture (guide-tour walk.step)
  var HTMLLANG = {"en": "en", "es": "es-419", "pt": "pt-BR"};
  // the voice track: [start, duration] of each spoken line (s), measured from assets/voz.m4a
  var VO = [[0.35, 2.667], [3.554, 4.8], [8.892, 3.179], [12.608, 5.952], [19.097, 2.949], [22.583, 4.748], [27.869, 5.424], [33.83, 4.709], [39.076, 5.124], [44.738, 6.027], [51.303, 2.197]];
  var UIS = {"pt": {"play": "reproduzir", "pause": "pausa", "son": "♪ som: sim", "soff": "♪ som: não", "norec": "Este navegador não consegue gravar. Baixe o MP4.", "dlrec": "⬇ baixe sua gravação (.", "rec": "● gravar", "stop": "■ parar", "srcfail": "Abra os arquivos diretamente: index.html · film.js · film.css (links abaixo)."}, "en": {"play": "play", "pause": "pause", "son": "♪ sound: on", "soff": "♪ sound: off", "norec": "This browser cannot record. Download the MP4 instead.", "dlrec": "⬇ download your recording (.", "rec": "● record", "stop": "■ stop", "srcfail": "Open the files directly: index.html · film.js · film.css (links below)."}};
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

  // ---- cue table [start, end, position, html] (Português): the spoken lines, burned in as subtitles ----
  var CUES = [
    [0.3, 3.47, "sub", "llm.store: <b>a loja para .llm.</b>"],
    [3.45, 8.81, "sub", "Um .llm é um pacote: um ZIP com seu manifest.json. <b>Inteligência portátil.</b>"],
    [8.79, 12.53, "sub", "<b>Sua autoridade não viaja:</b> a raiz fica num .æ, com a pessoa."],
    [12.51, 19.02, "sub", "Imagine na prateleira da llm.store: cada arquivo declarado, <b>cada um com seu SHA-256.</b>"],
    [19.0, 22.5, "sub", "Ele viaja até a sua própria máquina. <b>Abrir nunca executa nada.</b>"],
    [22.48, 27.79, "sub", "Hoje o LAB já roda modelos abertos pequenos <b>no seu navegador</b> com WebGPU, ou no seu nó Ollama."],
    [27.77, 33.75, "sub", "Toda execução grava um recibo SHA-256, <b>encadeado ao anterior.</b> Os prompts ficam como hash."],
    [33.73, 39.0, "sub", "Nada de chaves, nada de aluguel de nuvem. A inferência na nuvem <b>não está conectada, de propósito.</b>"],
    [38.98, 44.66, "sub", "O kit de referência confere: vinte e seis testes passam. <b>Ainda é uma proposta, não um padrão implantado.</b>"],
    [44.64, 51.22, "sub", "O potencial: da prateleira à sua máquina, fixado e verificável. A inteligência viaja; <b>a autoridade nunca sai de HUMAN://ROOT.</b>"],
    [51.2, 53.8, "sub", "<b>Evidência não é autoridade. Você decide.</b>"],
    [55.7, 57.9, "vtt", "#llmstore · #opensourceware · HUMAN://ROOT"]
  ];
  // ---- EN dictionary over the PT cues (no second file). ----
  var ALT = {
    "llm.store: <b>a loja para .llm.</b>": "llm.store: <b>the store for .llm.</b>",
    "Um .llm é um pacote: um ZIP com seu manifest.json. <b>Inteligência portátil.</b>": "A .llm is a package: a ZIP with its manifest.json. <b>Portable intelligence.</b>",
    "<b>Sua autoridade não viaja:</b> a raiz fica num .æ, com a pessoa.": "<b>Its authority does not travel:</b> the root stays in a .æ, with the human.",
    "Imagine na prateleira da llm.store: cada arquivo declarado, <b>cada um com seu SHA-256.</b>": "Picture it on the shelf at llm.store: every file declared, <b>each with its SHA-256.</b>",
    "Ele viaja até a sua própria máquina. <b>Abrir nunca executa nada.</b>": "It travels to your own machine. <b>Opening it never runs anything.</b>",
    "Hoje o LAB já roda modelos abertos pequenos <b>no seu navegador</b> com WebGPU, ou no seu nó Ollama.": "Today the LAB already runs small open models <b>in your browser</b> with WebGPU, or on your own Ollama node.",
    "Toda execução grava um recibo SHA-256, <b>encadeado ao anterior.</b> Os prompts ficam como hash.": "Every run writes a SHA-256 receipt, <b>chained to the one before.</b> Prompts are kept as hashes.",
    "Nada de chaves, nada de aluguel de nuvem. A inferência na nuvem <b>não está conectada, de propósito.</b>": "No keys, no cloud rent. Cloud inference is <b>not wired, on purpose.</b>",
    "O kit de referência confere: vinte e seis testes passam. <b>Ainda é uma proposta, não um padrão implantado.</b>": "The reference kit checks it: twenty-six acceptance tests pass. <b>Still a proposal, not a deployed standard.</b>",
    "O potencial: da prateleira à sua máquina, fixado e verificável. A inteligência viaja; <b>a autoridade nunca sai de HUMAN://ROOT.</b>": "The potential: shelf to machine, pinned and verifiable. Intelligence travels; <b>authority never leaves HUMAN://ROOT.</b>",
    "<b>Evidência não é autoridade. Você decide.</b>": "<b>Evidence is not authority. You decide.</b>"
  };
  var lang = PRIMARY;
  function tr(h) { return lang !== PRIMARY && Object.prototype.hasOwnProperty.call(ALT, h) ? ALT[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapter EN, ES, PT] ----
  // Built from this language's voice track (VO[i] = [start, dur] of spoken line i+1), so every version keeps the same cut.
  function sEnd(i) { return i + 1 < VO.length ? VO[i + 1][0] + 0.1 : 54.2; }
  var IDS = ['title', 'package', 'root', 'shelf', 'travel', 'lab', 'receipts', 'cloud', 'kit', 'potential', 'close'];
  var CH = {
    package: ['01 / THE PACKAGE', '01 / EL PAQUETE', '01 / O PACOTE'],
    root: ['02 / THE ROOT', '02 / LA RAÍZ', '02 / A RAIZ'],
    shelf: ['03 / THE SHELF · POTENTIAL', '03 / EL ESTANTE · POTENCIAL', '03 / A PRATELEIRA · POTENCIAL'],
    travel: ['04 / TO YOUR MACHINE', '04 / A TU MÁQUINA', '04 / ATÉ A SUA MÁQUINA'],
    lab: ['05 / TODAY · LAB, LIVE', '05 / HOY · LAB, EN VIVO', '05 / HOJE · LAB, AO VIVO'],
    receipts: ['06 / RECEIPTS', '06 / RECIBOS', '06 / RECIBOS'],
    cloud: ['07 / ZERO CLOUD RENT', '07 / CERO RENTA DE NUBE', '07 / ZERO ALUGUEL DE NUVEM'],
    kit: ['08 / THE REFERENCE KIT', '08 / EL KIT DE REFERENCIA', '08 / O KIT DE REFERÊNCIA'],
    potential: ['09 / THE POTENTIAL', '09 / EL POTENCIAL', '09 / O POTENCIAL']
  };
  var SCENES = IDS.map(function (id, i) { var ch = CH[id] || ['', '', '']; return [i ? VO[i][0] - 0.15 : 0, i === 10 ? 55.6 : sEnd(i) + 0.05, id, ch[0], ch[1], ch[2]]; });
  SCENES.push([55.45, 58.15, 'aedude', '', '', ''], [58.0, T, 'card', '', '', '']);
  var S0 = 0, T_now = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }     // ss() relative to the start of the scene being drawn
  function X(en, es, pt) { return lang === 'es' ? es : lang === 'pt' ? pt : en; }   // on-screen labels in the language on screen

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // the shelf: one continuous line (bracket, board, bracket)
    G.shelf = withLen([[120, 1040], [120, 1110], [960, 1110], [960, 1040], [960, 1110], [1000, 1110], [1000, 1130], [80, 1130], [80, 1110], [120, 1110]]);
    // the route from the shelf to your machine
    G.route = withLen(spline([[300, 560], [240, 760], [420, 900], [700, 880], [820, 1040], [700, 1180]], 16));
    G.route2 = withLen(spline([[250, 640], [420, 560], [640, 620], [820, 820]], 16));
    // the principal: head and shoulders in one line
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
  function pkg(x, y, s, label, color, a, lw) {   // a .llm package: a box with a zip line down its face
    if (a <= 0) return;
    box(x - s / 2, y - s / 2, s, s, s * 0.08, color, a, lw || 3);
    c.save(); c.globalAlpha *= a * 0.8; c.strokeStyle = color; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, y - s / 2); c.lineTo(x, y + s * 0.1); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 2; rrect(x - s * 0.06, y + s * 0.1, s * 0.12, s * 0.16, 4); c.stroke(); c.restore();
    if (label) mono(label, x, y + s / 2 + Math.max(22, s * 0.22), Math.max(18, s * 0.2), color, a, 'center');
  }
  function laptop(x, y, w, a) {    // your machine, in line
    if (a <= 0) return;
    var h = w * 0.62;
    box(x - w / 2, y - h, w, h, 16, CREAM, a, 3);
    c.save(); c.globalAlpha *= a; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * 0.62, y + 26); c.lineTo(x + w * 0.62, y + 26); c.lineTo(x + w * 0.52, y); c.lineTo(x - w * 0.52, y); c.closePath(); c.stroke(); c.restore();
    mono('>_', x - w / 2 + 30, y - h + 56, 30, GOLD, a);
  }
  function bars(x, y, w, a) {   // a digest we do not print: drawn as a bar, never an invented hash
    c.save(); c.globalAlpha *= a * 0.55; c.fillStyle = CREAM; for (var i = 0; i < 8; i++) c.fillRect(x + i * (w / 8), y - 14, w / 8 - 6, 14); c.restore();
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

  var DRAW = {
    title: function (u, t) {
      var a = k(0.2, 0.8);
      c.save(); c.font = '150px ' + SERIF; var w1 = c.measureText('llm').width, w2 = c.measureText('.store').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2;
      serif('llm', x0, 640, 150, CREAM, a); serif('.store', x0 + w1, 640, 150, GOLD, a);
      serif(X('the store for .llm', 'la tienda para .llm', 'a loja para .llm'), 540, 740, 62, CREAM, k(0.7, 1.3), true, 'center');
      var tip = stroke(c, G.shelf, k(0.4, 2.2), CREAM, 4); pen(c, tip);
      [230, 380, 540, 700, 850].forEach(function (x, i) { pkg(x, 1030 - (i === 2 ? 20 : 0), i === 2 ? 130 : 100, i === 2 ? '.llm' : '', i === 2 ? GOLD : CREAM, k(1.2 + i * 0.15, 1.6 + i * 0.15), i === 2 ? 4 : 3); });
      mono('æææ:///llm.store >_', 540, 1330, 30, GOLD, 0.8 * k(1.6, 2.2), 'center');
      foot('HUMAN://ROOT · æ://motion_pictures · #llmstore', 1400, k(1.8, 2.4));
    },
    package: function (u, t) {
      pkg(540, 470, 240, '', GOLD, k(0.1, 0.6), 4);
      mono('.llm = ZIP', 540, 680, 40, GOLD, k(0.4, 0.9), 'center');
      var rows = [['manifest.json', GOLD], ['prompts/', CREAM], ['models/', CREAM], ['recipes/', CREAM], ['evals/', CREAM], ['assets/', CREAM], ['receipts/', CREAM]];
      c.save(); c.globalAlpha *= k(0.6, 1.0); c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(380, 740); c.lineTo(380, 740 + 66 * 6 + 10); c.stroke(); c.restore();
      rows.forEach(function (r, i) { var b = k(0.7 + i * 0.18, 1.0 + i * 0.18), y = 790 + i * 66;
        c.save(); c.globalAlpha *= b; c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(380, y - 10); c.lineTo(420, y - 10); c.stroke(); c.restore();
        mono(r[0], 440, y, 34, r[1], b); });
      serif(X('portable intelligence', 'inteligencia portátil', 'inteligência portátil'), 540, 1300, 60, GOLD, k(2.6, 3.2), true, 'center');
      foot(X('OSW Package Spec v0.2 · proposed', 'OSW Package Spec v0.2 · propuesta', 'OSW Package Spec v0.2 · proposta'), 1390, k(2.8, 3.4));
    },
    root: function (u, t) {
      fileBox(170, 330, 740, 380, '.æ  ·  root.json', '', GOLD, k(0.1, 0.6));
      codeLine('"schema": "osw.ae/0.2",', 200, 460, CREAM);
      if (k(0.5, 0.9) > 0) { c.save(); c.globalAlpha *= k(0.5, 0.9); codeLine('"principal": { "ref": "…" },', 200, 520, CREAM); c.restore(); }
      if (k(0.9, 1.3) > 0) { c.save(); c.globalAlpha *= k(0.9, 1.3); codeLine('"grants_authority": false', 200, 580, GOLD); c.restore(); }
      mono(X('identity reference, never a credential', 'referencia de identidad, nunca una credencial', 'referência de identidade, nunca uma credencial'), 540, 670, 22, CREAM, 0.65 * k(1.2, 1.6), 'center');
      var tip = stroke(c, G.person, k(1.0, 2.2), CREAM, 4); pen(c, tip);
      c.save(); c.globalAlpha *= 0.5 * k(1.8, 2.4); c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); c.arc(540, 1350, 230, 0, 7); c.stroke(); c.restore();
      lock(760, 1250, 90, GOLD, k(2.0, 2.5));
      mono('HUMAN://ROOT', 540, 1000, 34, GOLD, k(1.8, 2.3), 'center');
      serif(X('portable intelligence, non-transferable authority', 'inteligencia portátil, autoridad intransferible', 'inteligência portátil, autoridade intransferível'), 540, 1080, 40, CREAM, k(2.4, 3.0), true, 'center');
    },
    shelf: function (u, t) {
      var tip = stroke(c, G.shelf, k(0.0, 1.0), CREAM, 4); pen(c, tip);
      var lift = k(1.2, 2.0);
      [230, 380, 540, 700, 850].forEach(function (x, i) { var hi = i === 2; pkg(x, 1030 - (hi ? 20 + 520 * lift : 0), hi ? 130 : 100, '.llm', hi ? GOLD : CREAM, k(0.3 + i * 0.12, 0.7 + i * 0.12) * (hi ? 1 : 1 - 0.5 * lift), hi ? 4 : 3); });
      // files[]: every payload declared with path, bytes, media_type, sha256 (SPEC §1)
      var ta = k(2.0, 2.6);
      box(150, 640, 780, 330, 18, CREAM, ta * 0.8, 2);
      mono('files[]  path · bytes · media_type · sha256', 180, 690, 24, GOLD, ta);
      ['prompts/…', 'models/…', 'recipes/…'].forEach(function (p, i) { var b = k(2.3 + i * 0.3, 2.7 + i * 0.3), y = 760 + i * 66; mono(p, 180, y, 28, CREAM, b); mono('sha256', 480, y, 24, CREAM, b * 0.7); bars(600, y - 2, 290, b); check(880, y - 8, 26, GREEN, b); });
      stamp(540, 1290, X('POTENTIAL · NOT WIRED', 'POTENCIAL · SIN CONECTAR', 'POTENCIAL · NÃO CONECTADO'), RED, k(3.0, 3.4), 34);
      foot(X('today the LAB shelf lists models, not .llm packages', 'hoy el estante del LAB lista modelos, no paquetes .llm', 'hoje a prateleira do LAB lista modelos, não pacotes .llm'), 1390, k(3.2, 3.6));
    },
    travel: function (u, t) {
      pkg(300, 470, 110, '', CREAM, k(0.0, 0.3) * (1 - k(0.4, 0.6)), 3);
      var p = k(0.3, 2.2), tip = stroke(c, G.route, p, GOLD, 3, 0.7);
      var poly = G.route, L0 = poly.L, tot = L0[L0.length - 1] * draw(p), j = 0; while (j < poly.length - 1 && L0[j + 1] < tot) j++;
      var pos = poly[Math.min(j, poly.length - 1)]; if (p > 0.02 && p < 1) pkg(pos[0], pos[1] - 40, 90, '', GOLD, 1, 4);
      laptop(640, 1230, 380, k(0.2, 0.8));
      if (p >= 1) pkg(640, 1090, 90, '.llm', GOLD, 1, 4);
      var y0 = 1370, xs = [90, 240, 420];
      [['OPEN', GREEN], ['INSPECT', GREEN], ['VERIFY', GREEN]].forEach(function (s, i) { chip(xs[i], y0, s[0], s[1], k(1.9 + i * 0.15, 2.2 + i * 0.15), 24); });
      chip(600, y0, X('HUMAN APPROVAL', 'APROBACIÓN HUMANA', 'APROVAÇÃO HUMANA'), GOLD, k(2.4, 2.7), 24);
      mono(X('opening never runs a model or recipe', 'abrirlo nunca ejecuta un modelo ni una receta', 'abrir nunca executa um modelo nem uma receita'), 540, 1450, 24, CREAM, 0.75 * k(2.5, 2.9), 'center');
    },
    lab: function (u, t) {
      var d = VO[5][1], sw = k(d * 0.5, d * 0.5 + 0.5);
      shot(imgs.hero, 250, 250, 580, 1100, 0, k(0.0, 0.5) * (1 - sw));
      shot(imgs.run, 250, 250, 580, 1100, 0, sw);
      chipC(540, 1440, X('LAB · DEMO, NOT PRODUCTION', 'LAB · DEMO, NO PRODUCCIÓN', 'LAB · DEMO, NÃO PRODUÇÃO'), GOLD, k(0.4, 0.8), 24);
      foot(X('real capture, 31 Dec 2026 · headless browser without a GPU: no model loaded here', 'captura real, 31 dic 2026 · navegador sin GPU: aquí no se cargó ningún modelo', 'captura real, 31 dez 2026 · navegador sem GPU: nenhum modelo carregado aqui'), 1500, k(0.8, 1.2));
    },
    receipts: function (u, t) {
      shot(imgs.rec, 250, 250, 580, 940, 0, k(0.0, 0.5));
      var nodes = ['GENESIS'].concat(Array.from({ length: NREC }, function (_, i) { return '#' + i; })), y = 1300, sp = NREC === 3 ? 250 : 330, x0 = NREC === 3 ? 170 : 210;
      nodes.forEach(function (s, i) { var x = x0 + i * sp, b = k(0.8 + i * 0.35, 1.1 + i * 0.35);
        node(x, y, 46, i ? GOLD : CREAM, b); mono(s, x, y + 9, i ? 28 : 18, i ? GOLD : CREAM, b, 'center');
        if (i) { c.save(); c.globalAlpha *= b; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.moveTo(x - sp + 52, y); c.lineTo(x - 56, y); c.moveTo(x - 70, y - 10); c.lineTo(x - 56, y); c.lineTo(x - 70, y + 10); c.stroke(); c.restore(); } });
      mono('prev → sha256', 540, 1395, 26, CREAM, 0.8 * k(2.0, 2.4), 'center');
      foot(X('ae.receipt/0.1 · guide-tour steps from this capture · stored only in the browser', 'ae.receipt/0.1 · pasos de la guía en esta captura · solo en el navegador', 'ae.receipt/0.1 · passos do guia nesta captura · só no navegador'), 1460, k(2.2, 2.6));
    },
    cloud: function (u, t) {
      shot(imgs.cat, 250, 250, 580, 900, 0, k(0.0, 0.5));
      stamp(540, 1290, X('CLOUD INFERENCE: NOT WIRED', 'NUBE: SIN CONECTAR', 'NUVEM: NÃO CONECTADA'), RED, k(1.6, 2.0), 32);
      chipC(540, 1400, X('NO KEYS · $0 CLOUD RENT', 'SIN LLAVES · $0 DE NUBE', 'SEM CHAVES · $0 DE NUVEM'), GOLD, k(0.6, 1.0), 26);
      foot(X('catalog: OpenRouter public API, no key · captured 31 Dec 2026', 'catálogo: API pública de OpenRouter, sin llave · captura 31 dic 2026', 'catálogo: API pública da OpenRouter, sem chave · captura 31 dez 2026'), 1470, k(1.0, 1.4));
    },
    kit: function (u, t) {
      win(110, 330, 860, 640, ['github.com/', 'LutheranInstitute/osw-package', ''], k(0.0, 0.5));
      var lines = [['$ python tests/test_acceptance.py', CREAM, 0.4], ['..........................', CREAM, 0.9], ['Ran 26 tests in 0.076s', CREAM, 1.5], ['OK', GREEN, 1.9]];
      lines.forEach(function (l, i) { var b = k(l[2], l[2] + 0.3); if (b > 0) { c.save(); c.globalAlpha *= b; codeLine(l[0], 150, 480 + i * 70, l[1]); c.restore(); } });
      mono(X('measured 31 Dec 2026 · commit b9a3d66', 'medido 31 dic 2026 · commit b9a3d66', 'medido 31 dez 2026 · commit b9a3d66'), 150, 900, 22, CREAM, 0.6 * k(2.0, 2.4));
      stamp(540, 1120, X('PROPOSED · NOT A DEPLOYED STANDARD', 'PROPUESTA · NO ES UN ESTÁNDAR', 'PROPOSTA · NÃO É UM PADRÃO'), GOLD, k(2.4, 2.8), 30);
      mono(X('inspection never executes · importing grants no authority', 'inspeccionar nunca ejecuta · importar no da autoridad', 'inspecionar nunca executa · importar não dá autoridade'), 540, 1250, 24, CREAM, 0.75 * k(2.8, 3.2), 'center');
    },
    potential: function (u, t) {
      c.save(); c.translate(0, -560); [230, 380, 540, 700, 850].forEach(function (x, i) { pkg(x, 1030, 80, '', i === 2 ? GOLD : CREAM, k(0.2, 0.6) * (i === 2 ? 1 : 0.5), 3); }); c.restore();
      c.save(); c.translate(0, -560); stroke(c, G.shelf, k(0.0, 0.6), CREAM, 3, 0.5); c.restore();
      var p = k(0.6, 2.0); stroke(c, G.route2, p, GOLD, 3, 0.8);
      laptop(820, 960, 260, k(0.8, 1.2));
      if (p >= 1) pkg(820, 860, 70, '.llm', GOLD, 1, 4);
      mono(X('pinned · verifiable', 'fijado · verificable', 'fixado · verificável'), 330, 860, 30, GOLD, k(1.6, 2.0), 'center');
      var tp = stroke(c, G.person, k(2.0, 3.0), CREAM, 4); pen(c, tp);
      lock(760, 1260, 90, GOLD, k(2.8, 3.2));
      c.save(); c.globalAlpha *= 0.5 * k(2.8, 3.4); c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); c.arc(540, 1350, 230, 0, 7); c.stroke(); c.restore();
      mono('HUMAN://ROOT', 540, 1110, 34, GOLD, k(3.0, 3.4), 'center');
      stamp(540, 330, X('POTENTIAL', 'POTENCIAL', 'POTENCIAL'), RED, k(0.3, 0.7), 30);
    },
    close: function (u, t) {
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var tip = stroke(c, G.seal, k(0.1, 1.2), GOLD, 4); pen(c, tip);
      var s = k(0.5, 1.0);
      c.save(); c.font = '96px ' + MONO; var w1 = c.measureText('>_').width; c.font = '150px ' + SERIF; var w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + 10 + w2) / 2;
      mono('>_', x0, 805, 96, GOLD, s); serif('æ', x0 + w1 + 10, 812, 150, CREAM, s);
      serif(X('Evidence ≠ Authority', 'Evidencia ≠ Autoridad', 'Evidência ≠ Autoridade'), 540, 1060, 64, CREAM, k(0.7, 1.2), true, 'center');
      mono('#llmstore · #opensourceware', 540, 1160, 34, GOLD, k(1.0, 1.5), 'center');
      mono('HUMAN://ROOT · æ:///', 540, 1230, 26, CREAM, 0.6 * k(1.2, 1.7), 'center');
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
    card: function (u, t) {    // Biblia del Oso final card (tools/oso_card.py '#llmstore'): L:// emblem, separate from æ dude
      var a = k(0.0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#llmstore', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  function fileBox(x, y, w, h, name, sub, color, a) {
    if (a <= 0) return;
    box(x, y, w, h, 14, color, a, 3);
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w - 40, y); c.lineTo(x + w, y + 40); c.stroke(); c.restore();
    mono(name, x + 30, y + 64, 34, color, a);
    if (sub) mono(sub, x + 22, y + h - 22, 20, CREAM, a * 0.7);
  }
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
    SCENES.slice(1, 11).forEach(function (s, k) { events.push([s[0] + 0.3, 74 + (k % 3) * 3, 0.06]); });   // one bell per chapter
    events.push([SCENES[4][0] + 2.3, 83, 0.05], [SCENES[8][0] + 1.9, 86, 0.05], [SCENES[10][0] + 0.6, 79, 0.05]);   // the package lands, the tests say OK, the seal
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
    ['hero', 'run', 'rec', 'cat'].forEach(function (n) { imgs[n] = new Image(); imgs[n].src = 'assets/lab-' + n + '.jpg'; });
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'l1', 'l2', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso, imgs.hero, imgs.run, imgs.rec, imgs.cat].map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
