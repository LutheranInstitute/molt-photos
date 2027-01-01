// scoræ · partitura hecha de código — live HTML film · æ://motion_pictures/scorae-es · Español (EN subtitles with the button)
// This file IS the film: one deterministic clock, one scene table, one cue table, one frame(t).
// Same t → same frame. No network, no CDN, no vendor APIs. Plain Canvas 2D + two self-hosted audio files aligned to t = 0:
// assets/voz.m4a (wætz + Asimov) and assets/score.m4a (scoræ: cues/scorae_es.py → numpy + Pedalboard + ffmpeg).
// Code: GPL-3.0-or-later · Content: CC BY 4.0 · Yael Méndez · Lutheran Institute. Fork it: change the tables, make yours.
// Story (from Yael's brief): a hit's structure (Titanium, 2011: 126 BPM, E♭ major verse, C minor chorus; studied as structure only,
// never its melody, lyrics or audio) → the recipe → «Alloy», original → Orbit Score 0.1 (braille cells as 16ths; NOT braille music
// for blind musicians) → the same text drives sound and animation → first soundtrack: the æ.store film. See manifest.json receipt.sources.
// Real footage: titanium-engine.js and Yael's «Titanium Engine · Alloy» page, captured headless frame-exact with a virtual clock.
// Voices: wætz = tiny-voca-latam M2 (+2 st), Asimov = F2 (−1.5 st), es-419; synthetic, CPU, no cloning.
'use strict';
(function () {
  var T = 60.5;                       // fixed length (s)
  var W = 1080, H = 1920;           // virtual stage (9:16)
  var GOLD = '#E8B53A', CREAM = '#EFE6D2', INK = '#0E0E0C', GREEN = '#9FD39A', RED = '#E0604E';
  var SERIF = '"EBG", Georgia, "Times New Roman", serif';
  var MONO = '"JBM", ui-monospace, Menlo, Consolas, monospace';
  var SLUG = 'scorae-es', PRIMARY = 'es', ALTL = 'en';
  var HTMLLANG = {"en": "en", "es": "es-419"};
  // the voice track: [start, duration] of each spoken line (s), measured from assets/voz.m4a
  var VO = [[0.35, 6.415], [6.904, 5.314], [12.356, 2.105], [14.6, 6.425], [21.164, 4.972], [26.275, 4.902], [31.315, 4.331], [35.785, 6.584], [42.507, 4.507], [47.152, 4.555], [51.845, 3.555]];
  // scorae.orbit — the exact text that rendered bars 18–25 of assets/score.m4a (also shipped as scorae.orbit in this folder)
  var ORBIT_TEXT = "orbit 0.1\n// scoræ · film cue for «scoræ · partitura hecha de código» (scorae-es) · Yæl Méndez · #opensourceware\n// grooves copied from alloy.orbit (Alloy, Orbit Score demo); «build» here has its kick dots removed (the spring holds)\ntempo 124.2148\noffset 34.7785\ngroove build = ⡌⠌⠌⠌⡌⠌⠌⠌⡎⠎⠎⠎⡎⠎⠎⠎\ngroove drop  = ⡕⠀⠤⡀⠇⠀⠤⠀⡅⠀⠴⡀⠇⠀⡤⠀\ngroove dropx = ⡑⠀⠤⡀⠇⠀⠤⠀⡁⠀⢤⡀⠇⠀⡤⢀\n\nGm build\nBb build\nF  build\nDm build\nGm drop\nBb drop\nF  drop\nDm dropx\n";
  // grooves of alloy.orbit (Yael's Alloy in Orbit Score), shown cell by cell
  var ORB_SRC = {"intro": ["⠘", "⠀", "⠈", "⠀", "⠈", "⠀", "⠈", "⠀", "⠈", "⠀", "⠈", "⠀", "⠈", "⠀", "⠈", "⠀"], "verse": ["⡍", "⠀", "⠌", "⡀", "⠏", "⠀", "⠌", "⠀", "⡍", "⠀", "⠌", "⡀", "⠏", "⠀", "⡌", "⠀"], "build": ["⡍", "⠌", "⠌", "⠌", "⡍", "⠌", "⠌", "⠌", "⡏", "⠎", "⠎", "⠎", "⡏", "⠎", "⠎", "⠎"], "drop": ["⡕", "⠀", "⠤", "⡀", "⠇", "⠀", "⠤", "⠀", "⡅", "⠀", "⠴", "⡀", "⠇", "⠀", "⡤", "⠀"], "dropx": ["⡑", "⠀", "⠤", "⡀", "⠇", "⠀", "⠤", "⠀", "⡁", "⠀", "⢤", "⡀", "⠇", "⠀", "⡤", "⢀"], "outro": ["⡰", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀", "⠀"]};
  // measured: band energy of «Alloy Sub Mix» (alloy_v2.mp3), 240 points, 0–1; level of the æ.store cue, 200 points
  var BANDS = {"sub": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.948, 0.954, 0.952, 0.924, 0.948, 0.955, 0.954, 0.027, 0.066, 0.0, 0.102, 0.948, 0.945, 0.938, 0.947, 0.987, 0.997, 0.98, 0.929, 0.957, 0.955, 0.88, 0.688, 0.799, 0.923, 0.983, 0.958, 0.95, 0.943, 0.898, 0.889, 0.893, 0.821, 0.875, 0.863, 0.842, 0.882, 0.884, 0.883, 0.89, 0.028, 0.0, 0.082, 0.88, 0.892, 0.895, 0.895, 0.88, 0.861, 0.876, 0.858, 0.887, 0.888, 0.883, 0.0, 0.0, 0.0, 0.113, 0.958, 0.912, 0.906, 0.88, 0.876, 0.94, 0.858, 0.985, 0.935, 0.924, 0.902, 0.651, 0.632, 0.615, 0.839, 0.862, 0.993, 0.955, 0.954, 0.908, 0.908, 0.902, 0.931, 0.946, 0.896, 0.808, 0.825, 0.841, 0.79, 0.927, 0.944, 0.951, 0.933, 0.948, 0.946, 0.945, 0.0, 0.041, 0.092, 0.048, 0.938, 0.946, 0.949, 0.81, 0.836, 0.92, 0.961, 0.97, 0.973, 0.93, 0.966, 0.791, 0.739, 0.687, 0.84, 0.965, 0.951, 0.965, 0.898, 0.879, 0.879, 0.883, 0.876, 0.87, 0.84, 0.877, 0.895, 0.888, 0.886, 0.0, 0.0, 0.0, 0.588, 0.887, 0.888, 0.896, 0.878, 0.877, 0.871, 0.854, 0.885, 0.887, 0.889, 0.694, 0.0, 0.0, 0.077, 0.97, 0.857, 0.933, 0.952, 0.881, 0.954, 0.846, 0.913, 0.938, 1.0, 0.939, 0.744, 0.704, 0.649, 0.657, 0.909, 0.907, 0.946, 0.992, 0.91, 0.957, 0.865, 0.933, 0.969, 0.946, 0.856, 0.678, 0.797, 0.851, 0.982, 0.775, 0.966, 0.955, 0.885, 0.966, 0.854, 0.848, 0.912, 0.973, 0.957, 0.791, 0.739, 0.756, 0.683, 0.944, 0.944, 0.888, 0.958, 0.945, 0.958, 0.886, 0.888, 0.931, 0.944, 0.899, 0.577, 0.692, 0.833, 0.965, 0.826, 0.988, 0.989, 0.94, 0.928, 0.911, 0.876, 0.921, 0.928, 0.925, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], "low": [0.0, 0.128, 0.013, 0.0, 0.207, 0.105, 0.0, 0.0, 0.0, 0.23, 0.109, 0.0, 0.0, 0.0, 0.0, 0.751, 0.752, 0.752, 0.729, 0.752, 0.759, 0.755, 0.978, 0.963, 0.974, 0.975, 0.818, 0.813, 0.803, 0.886, 0.72, 0.655, 0.67, 0.726, 0.723, 0.729, 0.815, 0.98, 0.994, 0.889, 0.693, 0.743, 0.757, 0.755, 0.685, 0.679, 0.682, 0.718, 0.742, 0.729, 0.704, 0.686, 0.689, 0.685, 0.693, 0.903, 0.909, 0.895, 0.677, 0.679, 0.682, 0.682, 0.746, 0.722, 0.741, 0.745, 0.692, 0.687, 0.684, 0.908, 0.91, 0.906, 0.867, 0.853, 0.835, 0.817, 0.901, 0.918, 0.897, 0.899, 0.733, 0.858, 0.781, 0.808, 0.977, 1.0, 0.966, 0.939, 0.893, 0.758, 0.847, 0.855, 0.812, 0.886, 0.861, 0.829, 0.862, 0.911, 0.975, 0.96, 0.97, 0.935, 0.717, 0.75, 0.752, 0.733, 0.752, 0.753, 0.748, 0.982, 0.972, 0.976, 0.966, 0.804, 0.812, 0.816, 0.927, 0.944, 0.889, 0.727, 0.699, 0.685, 0.729, 0.712, 0.948, 0.969, 0.976, 0.969, 0.879, 0.79, 0.738, 0.684, 0.675, 0.673, 0.669, 0.744, 0.742, 0.702, 0.682, 0.695, 0.689, 0.689, 0.906, 0.907, 0.91, 0.853, 0.676, 0.672, 0.689, 0.745, 0.748, 0.736, 0.719, 0.686, 0.689, 0.691, 0.838, 0.908, 0.907, 0.878, 0.836, 0.8, 0.821, 0.808, 0.905, 0.88, 0.889, 0.894, 0.845, 0.719, 0.851, 0.994, 0.978, 0.964, 0.94, 0.886, 0.9, 0.881, 0.781, 0.917, 0.836, 0.934, 0.813, 0.787, 0.775, 0.892, 0.963, 0.989, 0.926, 0.711, 0.934, 0.713, 0.812, 0.928, 0.845, 0.872, 0.924, 0.878, 0.771, 0.751, 0.973, 0.97, 0.906, 0.948, 0.807, 0.859, 0.909, 0.882, 0.887, 0.825, 0.88, 0.866, 0.798, 0.758, 0.854, 0.98, 1.0, 0.925, 0.67, 0.703, 0.602, 0.646, 0.741, 0.767, 0.828, 0.717, 0.727, 0.728, 0.723, 0.948, 0.948, 0.948, 0.948, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], "mid": [0.745, 0.824, 0.771, 0.837, 0.806, 0.793, 0.769, 0.798, 0.831, 0.806, 0.853, 0.764, 0.836, 0.834, 0.802, 0.764, 0.763, 0.789, 0.813, 0.803, 0.72, 0.706, 0.765, 0.833, 0.751, 0.717, 0.704, 0.771, 0.808, 0.715, 0.733, 0.654, 0.732, 0.766, 0.757, 0.722, 0.765, 0.75, 0.73, 0.764, 0.684, 0.746, 0.78, 0.753, 0.82, 0.878, 0.874, 0.859, 0.901, 0.936, 1.0, 0.899, 0.889, 0.896, 0.848, 0.892, 0.823, 0.923, 0.868, 0.865, 0.872, 0.833, 0.846, 0.944, 0.882, 0.92, 0.882, 0.91, 0.909, 0.858, 0.819, 0.85, 0.928, 0.834, 0.876, 0.954, 0.846, 0.783, 0.786, 0.884, 0.727, 0.896, 0.881, 0.927, 0.815, 0.763, 0.855, 0.855, 0.818, 0.763, 0.839, 0.757, 0.951, 0.859, 0.927, 0.879, 0.78, 0.814, 0.771, 0.831, 0.711, 0.932, 0.844, 0.791, 0.773, 0.772, 0.784, 0.795, 0.793, 0.75, 0.802, 0.766, 0.815, 0.775, 0.729, 0.71, 0.739, 0.758, 0.715, 0.769, 0.658, 0.708, 0.761, 0.747, 0.703, 0.686, 0.74, 0.771, 0.711, 0.709, 0.746, 0.772, 0.906, 0.907, 0.901, 0.886, 0.896, 0.971, 0.909, 0.841, 0.881, 0.875, 0.873, 0.869, 0.85, 0.895, 0.897, 0.875, 0.836, 0.843, 0.889, 0.905, 0.951, 0.875, 0.905, 0.872, 0.883, 0.843, 0.85, 0.938, 0.746, 0.964, 0.89, 0.898, 0.894, 0.741, 0.882, 0.819, 0.806, 0.749, 0.867, 0.78, 0.851, 0.884, 0.974, 0.862, 0.822, 0.766, 0.646, 0.86, 0.887, 0.838, 0.868, 0.853, 0.917, 0.894, 0.8, 0.715, 0.879, 0.723, 0.872, 0.925, 0.89, 0.851, 0.749, 0.901, 0.842, 0.771, 0.824, 0.925, 0.777, 0.85, 0.965, 0.951, 0.906, 0.803, 0.812, 0.673, 0.848, 0.848, 0.878, 0.877, 0.907, 0.9, 0.9, 0.801, 0.755, 0.877, 0.805, 0.755, 0.721, 0.734, 0.751, 0.688, 0.691, 0.766, 0.833, 0.783, 0.832, 0.591, 0.422, 0.403, 0.303, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], "dur": 127.87, "aest": [0.007, 0.015, 0.018, 0.023, 0.022, 0.017, 0.01, 0.008, 0.015, 0.018, 0.023, 0.019, 0.013, 0.1, 0.081, 0.067, 0.117, 0.111, 0.092, 0.072, 0.07, 0.085, 0.054, 0.156, 0.113, 0.064, 0.172, 0.491, 0.666, 0.518, 0.479, 0.598, 0.469, 0.309, 0.468, 0.477, 0.471, 0.496, 0.621, 0.337, 0.408, 0.457, 0.453, 0.521, 0.508, 0.441, 0.261, 0.476, 0.593, 0.491, 0.471, 0.48, 0.705, 0.849, 0.762, 0.125, 0.324, 0.676, 0.531, 0.717, 0.84, 0.567, 0.172, 0.536, 0.678, 0.466, 0.925, 0.839, 0.189, 0.183, 0.689, 0.611, 0.754, 0.857, 0.658, 0.152, 0.629, 0.733, 0.396, 0.888, 0.898, 0.345, 0.112, 0.806, 0.798, 0.55, 0.831, 0.757, 0.161, 0.385, 0.766, 0.634, 0.744, 0.812, 0.481, 0.116, 0.704, 0.777, 0.493, 0.813, 0.777, 0.149, 0.37, 0.671, 0.535, 0.69, 0.881, 0.673, 0.123, 0.519, 0.713, 0.539, 0.84, 0.829, 0.266, 0.149, 0.776, 0.623, 0.559, 0.753, 0.812, 0.766, 0.761, 0.847, 0.825, 0.71, 0.789, 0.781, 0.735, 0.801, 0.879, 0.691, 0.779, 0.775, 0.782, 0.779, 0.768, 0.797, 0.843, 0.809, 0.783, 0.785, 0.769, 0.798, 0.819, 0.903, 0.887, 0.886, 0.915, 0.841, 0.892, 0.857, 0.9, 0.857, 0.93, 0.898, 0.847, 0.874, 0.933, 0.884, 0.92, 0.829, 0.823, 0.935, 0.925, 0.918, 0.881, 0.915, 0.893, 0.885, 0.874, 0.916, 0.88, 0.886, 0.916, 0.885, 0.835, 0.73, 0.936, 0.991, 0.99, 1.0, 0.997, 0.996, 0.646, 0.991, 0.984, 0.98, 0.986, 0.977, 0.985, 0.965, 0.903, 0.929, 0.934, 0.882, 0.654, 0.347, 0.136, 0.025], "aest_T": 60.5};
  var CAPS = ["v0", "c0", "c1", "c2", "c3", "z0", "z1", "z2", "z3", "aest"];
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

  // ---- cue table [start, end, position, html] (Español): the spoken lines, burned in as subtitles ----
  var CUES = [
    [0.3, 6.82, "sub", "Un éxito mundial esconde un código: Titanium, de David Guetta con Sia, 2011, a <b>126 BPM.</b>"],
    [6.8, 12.28, "sub", "La estrofa, en mi bemol mayor; el estribillo, en su gemela, <b>do menor.</b> Solo estudiamos la forma."],
    [12.26, 14.52, "sub", "Las mismas siete notas, <b>otro centro de gravedad.</b>"],
    [14.5, 21.08, "sub", "El estribillo es un bucle cerrado: más dos, menos tres, más cinco, menos cuatro. <b>Suma cero:</b> no hay costura."],
    [21.06, 26.2, "sub", "Lo modelamos como un resorte: sin bombo en el estribillo, la energía se guarda y <b>se suelta en el drop.</b>"],
    [26.17, 31.24, "sub", "Con esa receta escribimos algo nuevo: <b>Alloy</b>, en re menor. Otra órbita que suma cero."],
    [31.21, 35.7, "sub", "<b>Todo es código abierto:</b> numpy sintetiza, Pedalboard mezcla, ffmpeg exporta."],
    [35.68, 42.43, "sub", "Orbit Score: un carácter braille, una semicorchea; cada punto, una voz. <b>No es braille musical para músicos ciegos.</b>"],
    [42.41, 47.07, "sub", "Las personas lo leen, los agentes lo escriben, y <b>el mismo texto</b> mueve el sonido y la animación."],
    [47.05, 51.77, "sub", "Primera banda sonora: la película de æ.store. El golpe cae en <b>«Dos tiendas».</b>"],
    [51.74, 55.6, "sub", "scoræ: código original hecho partitura. <b>El corte final lo decides tú.</b>"],
    [55.7, 58.0, "vtt", "scoræ · Yæl Méndez · #opensourceware (numpy, Pedalboard GPLv3, ffmpeg)"],
    [58.0, 60.4, "vtt", "#scoræ · #opensourceware · Lutheran Institute · æ://motion_pictures"]
  ];
  // ---- EN dictionary over the ES cues (no second file). ----
  var ALT = {
    "Un éxito mundial esconde un código: Titanium, de David Guetta con Sia, 2011, a <b>126 BPM.</b>": "A global hit hides a code: Titanium, by David Guetta featuring Sia, 2011, at <b>126 BPM.</b>",
    "La estrofa, en mi bemol mayor; el estribillo, en su gemela, <b>do menor.</b> Solo estudiamos la forma.": "The verse, in E-flat major; the chorus, in its twin, <b>C minor.</b> We only studied the form.",
    "Las mismas siete notas, <b>otro centro de gravedad.</b>": "The same seven notes, <b>a different centre of gravity.</b>",
    "El estribillo es un bucle cerrado: más dos, menos tres, más cinco, menos cuatro. <b>Suma cero:</b> no hay costura.": "The chorus is a closed loop: plus two, minus three, plus five, minus four. <b>It sums to zero:</b> there is no seam.",
    "Lo modelamos como un resorte: sin bombo en el estribillo, la energía se guarda y <b>se suelta en el drop.</b>": "We modelled it as a spring: no kick in the chorus, so the energy is stored and <b>released in the drop.</b>",
    "Con esa receta escribimos algo nuevo: <b>Alloy</b>, en re menor. Otra órbita que suma cero.": "With that recipe we wrote something new: <b>Alloy</b>, in D minor. Another orbit that sums to zero.",
    "<b>Todo es código abierto:</b> numpy sintetiza, Pedalboard mezcla, ffmpeg exporta.": "<b>All open source:</b> numpy synthesizes, Pedalboard mixes, ffmpeg exports.",
    "Orbit Score: un carácter braille, una semicorchea; cada punto, una voz. <b>No es braille musical para músicos ciegos.</b>": "Orbit Score: one braille character, one sixteenth note; each dot, one voice. <b>It is not braille music for blind musicians.</b>",
    "Las personas lo leen, los agentes lo escriben, y <b>el mismo texto</b> mueve el sonido y la animación.": "People read it, agents write it, and <b>the same text</b> drives the sound and the animation.",
    "Primera banda sonora: la película de æ.store. El golpe cae en <b>«Dos tiendas».</b>": "First soundtrack: the æ.store film. The hit lands on <b>«Two stores».</b>",
    "scoræ: código original hecho partitura. <b>El corte final lo decides tú.</b>": "scoræ: original code turned into a score. <b>You decide the final cut.</b>"
  };
  var lang = PRIMARY;
  function tr(h) { return lang !== PRIMARY && Object.prototype.hasOwnProperty.call(ALT, h) ? ALT[h] : h; }
  function plain(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''); }

  // ---- the one place that knows when: scene table [start, end, id, chapter ES, chapter EN] ----
  // Built from the voice track (VO[i] = [start, dur] of spoken line i+1).
  var CYAN = '#7FD6E8';
  function sEnd(i) { return i + 1 < VO.length ? VO[i + 1][0] + 0.1 : 55.5; }
  var IDS = ['title', 'keys', 'gravity', 'loop', 'spring', 'alloy', 'oss', 'orbit', 'anim', 'aestore', 'close'];
  var CH = {
    keys: ['01 / TITANIUM · SOLO LA FORMA', '01 / TITANIUM · THE FORM ONLY'],
    gravity: ['02 / TONALIDADES RELATIVAS', '02 / RELATIVE KEYS'],
    loop: ['03 / UN BUCLE CERRADO', '03 / A CLOSED LOOP'],
    spring: ['04 / EL RESORTE', '04 / THE SPRING'],
    alloy: ['05 / ALLOY · ORIGINAL', '05 / ALLOY · ORIGINAL'],
    oss: ['06 / CÓDIGO ABIERTO', '06 / OPEN SOURCE'],
    orbit: ['07 / ORBIT SCORE 0.1', '07 / ORBIT SCORE 0.1'],
    anim: ['08 / EL MISMO TEXTO', '08 / THE SAME TEXT'],
    aestore: ['09 / PRIMERA BANDA SONORA', '09 / FIRST SOUNDTRACK']
  };
  var SCENES = IDS.map(function (id, i) { var ch = CH[id] || ['', '']; return [i ? VO[i][0] - 0.15 : 0, i === 10 ? 55.6 : sEnd(i) + 0.05, id, ch[0], ch[1]]; });
  SCENES.push([55.45, 58.15, 'aedude', '', ''], [58.0, T, 'card', '', '']);
  var S0 = 0, T_now = 0, SI = 0;
  function k(a, b) { return ss(S0 + a, S0 + b, T_now); }     // ss() relative to the start of the scene being drawn
  function kd(a, b) { var d = VO[SI] ? VO[SI][1] : 3; return ss(S0 + 0.15 + a * d, S0 + 0.15 + b * d, T_now); }   // fractions of the line being spoken
  function X(es, en) { return lang === 'en' ? en : es; }     // on-screen labels in the language on screen

  // ---- Orbit Score 0.1: the spec's reference parser (§7), run on the same scorae.orbit text that rendered the score ----
  function parseOrbit(text) {
    var score = { tempo: 0, offset: 0, bars: [] }, grooves = {}, cells = /^[\u2800-\u28FF]{16}$/, lines = text.split(/\r?\n/);
    if (lines[0].trim() !== 'orbit 0.1') throw Error('line 1: header');
    lines.forEach(function (raw, n) {
      var line = raw.trim(), m; if (!n || !line || line.indexOf('//') === 0) return;
      function fail(why) { throw Error('line ' + (n + 1) + ': ' + why); }
      if ((m = line.match(/^(tempo|offset) +([\d.]+)$/))) score[m[1]] = Number(m[2]);
      else if ((m = line.match(/^groove +(\w+) *= *(\S+)$/))) { if (!cells.test(m[2])) fail('need 16 cells'); grooves[m[1]] = m[2]; }
      else if ((m = line.match(/^([A-G][b#]?m?) +(\S+)$/))) { var g = grooves[m[2]] || m[2]; if (!cells.test(g)) fail('unknown groove'); score.bars.push({ chord: m[1], cells: Array.from(g) }); }
      else fail('unknown line');
    });
    if (!(score.tempo >= 40 && score.tempo <= 240)) throw Error('tempo');
    score.step = 60 / score.tempo / 4; return score;
  }
  var ORB = parseOrbit(ORBIT_TEXT);
  function orbAt(t) {             // which bar and step of scorae.orbit is playing at film time t
    var x = (t - ORB.offset) / ORB.step, i = Math.floor(x);
    if (i < 0 || i >= ORB.bars.length * 16) return null;
    return { bar: Math.floor(i / 16), step: i % 16, frac: x - i, phase: (x / 16) % 1 };
  }
  function bits(ch) { return ch.codePointAt(0) - 0x2800; }
  var DOTXY = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]];   // bit i → braille dot (col, row): dots 1 2 3 4 5 6 7 8
  function cell(ch, x, y, s, color, a, faint) {   // one braille cell drawn from its bits (no braille font needed)
    if (a <= 0) return; var b = bits(ch); c.save(); c.globalAlpha *= a;
    DOTXY.forEach(function (p, i) { var on = b >> i & 1; if (!on && !faint) return;
      c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, on ? s * 0.32 : s * 0.12, 0, 7); c.fillStyle = on ? color : 'rgba(239,230,210,0.25)'; c.fill(); });
    c.restore();
  }
  function flatW(size) { return size * 0.42; }
  function flat(x, y, size, color) {   // ♭ drawn as a path (not in the bundled fonts)
    c.save(); c.strokeStyle = color; c.lineWidth = Math.max(2, size * 0.07); c.lineCap = 'round'; c.beginPath();
    var h = size * 0.78, w = size * 0.26; c.moveTo(x + size * 0.08, y - h); c.lineTo(x + size * 0.08, y);
    c.bezierCurveTo(x + size * 0.08 + w * 1.6, y - size * 0.18, x + size * 0.08 + w * 1.1, y - size * 0.5, x + size * 0.08, y - size * 0.3); c.stroke(); c.restore();
  }
  function txtF(s, x, y, size, color, a, align, fam) {   // text that may contain ♭
    if (a <= 0) return; fam = fam || MONO; var parts = s.split('♭'); c.save(); c.globalAlpha *= a; c.font = size + 'px ' + fam; c.fillStyle = color; c.textAlign = 'left';
    var w = parts.reduce(function (acc, p) { return acc + c.measureText(p).width; }, 0) + flatW(size) * (parts.length - 1);
    var x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    parts.forEach(function (p, i) { c.fillText(p, x0, y); x0 += c.measureText(p).width; if (i < parts.length - 1) { flat(x0, y, size, color); x0 += flatW(size); } });
    c.restore();
  }

  // ---- static geometry, built once (deterministic) ----
  var G = {};
  function build() {
    // five staff lines drawn as ONE continuous line out of a prompt >_ (code becoming a score)
    var st = [[150, 1030]], r;
    for (r = 0; r < 5; r++) { var y = 960 + r * 34; if (r % 2 === 0) st.push([170, y], [930, y]); else st.push([930, y], [170, y]); }
    G.staff = withLen(st);
    // a coil spring (the energy spring) — points generated for any compression
    G.grain = [];
    var g = mulberry32(42), i;
    for (i = 0; i < 1400; i++) G.grain.push([g() * W, g() * H, g() * 0.05 + 0.015]);
  }
  function coil(x, y0, y1, turns, wid, color, a, lw) {   // spring from y0 (top) to y1 (bottom)
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = lw || 4; c.lineJoin = 'round'; c.beginPath();
    var n = turns * 24, i; for (i = 0; i <= n; i++) { var f = i / n, yy = y0 + (y1 - y0) * f, xx = x + Math.sin(f * turns * Math.PI * 2) * wid; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
    c.stroke(); c.restore();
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
  function chip(x, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); box(x, y - size - 4, w, size + 20, (size + 20) / 2, color, a, 2); mono(s, x + 14, y + 2, size, color, a); return w; }
  function chipC(cx, y, s, color, a, size) { size = size || 24; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 28; c.restore(); return chip(cx - w / 2, y, s, color, a, size); }
  function stamp(cx, y, s, color, a, size) {   // a rectangular stamp: what a thing is NOT says so on screen
    if (a <= 0) return; size = size || 30; c.save(); c.font = size + 'px ' + MONO; var w = c.measureText(s).width + 44; c.restore();
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = 4; c.strokeRect(cx - w / 2, y - size - 12, w, size + 30); c.restore();
    mono(s, cx, y + 2, size, color, a, 'center');
  }
  function shot(img, x, y, w, h, sy, a) {   // real capture (Playwright, 390 px @2x) inside a phone drawn in line
    if (a <= 0) return;
    box(x - 14, y - 14, w + 28, h + 28, 46, CREAM, a, 3);
    if (img && img.complete && img.naturalWidth) {
      var sw = img.naturalWidth, sh = Math.min(img.naturalHeight - sy, sw * h / w);
      c.save(); c.globalAlpha *= a; rrect(x, y, w, h, 34); c.clip(); c.drawImage(img, 0, sy, sw, sh, x, y, w, w * sh / sw); c.restore();
    }
  }
  function foot(s, y, a) { if (a <= 0) return; c.save(); c.globalAlpha *= 0.6 * a; textBlock(c, s, 540, y, 900, 22, CREAM, 'center', true); c.restore(); }   // wraps
  var PH = { x: 262, y: 250, w: 556, h: 988 };   // the phone frame for 390 × 693 captures
  function seq(names, p, a) {   // step through real captures: p in [0,1) picks the frame, with a short crossfade
    var n = names.length, f = clamp(p, 0, 0.9999) * n, i = Math.floor(f), u = f - i, x = 0.12;
    shot(imgs[names[i]], PH.x, PH.y, PH.w, PH.h, 0, a);
    if (i + 1 < n && u > 1 - x) { var b = (u - (1 - x)) / x; c.save(); c.globalAlpha *= b; shot(imgs[names[i + 1]], PH.x, PH.y, PH.w, PH.h, 0, a); c.restore(); }
  }
  var NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  function clockXY(cx, cy, r, pc) { return [cx + r * Math.sin(pc / 12 * Math.PI * 2), cy - r * Math.cos(pc / 12 * Math.PI * 2)]; }

  var DRAW = {
    title: function (u, t) {
      var a = k(0.2, 0.8);
      c.save(); c.font = '170px ' + SERIF; var w1 = c.measureText('scor').width, w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2;
      serif('scor', x0, 560, 170, CREAM, a); serif('æ', x0 + w1, 560, 170, GOLD, a);
      serif(X('partitura hecha de código', 'a score made of code'), 540, 650, 50, CREAM, k(0.6, 1.1), true, 'center');
      mono('>_', 90, 1045, 44, GOLD, k(0.9, 1.3));
      c.save(); var tip = stroke(c, G.staff, draw(k(1.0, 2.6)), CREAM, 3, 0.85); pen(c, tip); c.restore();
      // the hit, as data only: no cover, no melody, no audio
      box(170, 1230, 740, 250, 18, GOLD, k(2.6, 3.1), 3);
      mono('TITANIUM', 540, 1300, 52, GOLD, k(2.7, 3.2), 'center');
      mono('David Guetta ft. Sia · 2011', 540, 1360, 30, CREAM, k(3.0, 3.5), 'center');
      mono('126 BPM · 4/4', 540, 1430, 40, CREAM, k(3.6, 4.1), 'center');
      foot(X('estructura de Wikipedia y Hooktheory · sin melodía, letra ni audio', 'structure from Wikipedia and Hooktheory · no melody, lyrics or audio'), 1530, k(4.0, 4.6));
    },
    keys: function (u, t) {
      var sw = kd(0.42, 0.5);
      shot(imgs.v0, PH.x, PH.y, PH.w, PH.h, 0, k(0.0, 0.4) * (1 - sw));
      shot(imgs.c0, PH.x, PH.y, PH.w, PH.h, 0, sw);
      chipC(540, 1330, X('ESTROFA · MI BEMOL MAYOR', 'VERSE · E-FLAT MAJOR'), CREAM, kd(0.05, 0.2) * (1 - sw * 0.6), 26);
      chipC(540, 1400, X('ESTRIBILLO · DO MENOR', 'CHORUS · C MINOR'), GOLD, sw, 26);
      stamp(540, 1500, X('SOLO LA FORMA · SIN MELODÍA, LETRA NI AUDIO', 'FORM ONLY · NO MELODY, LYRICS OR AUDIO'), RED, kd(0.75, 0.88), 26);
      foot(X('captura real · titanium-engine.js (p5.js) · reloj virtual, sin sonido', 'real capture · titanium-engine.js (p5.js) · virtual clock, no sound'), 1570, k(0.6, 1.0));
    },
    gravity: function (u, t) {
      var cx = 540, cy = 820, r = 330, SC = [0, 2, 3, 5, 7, 8, 10];
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.restore();
      for (var pc = 0; pc < 12; pc++) {
        var p = clockXY(cx, cy, r, pc), q = clockXY(cx, cy, r + 62, pc), on = SC.indexOf(pc) >= 0;
        c.save(); c.globalAlpha *= k(0.1 + pc * 0.02, 0.4 + pc * 0.02); c.fillStyle = on ? GOLD : 'rgba(239,230,210,0.3)'; c.beginPath(); c.arc(p[0], p[1], on ? 13 : 8, 0, 7); c.fill(); c.restore();
        txtF(NAMES[pc], q[0], q[1] + 12, 34, on ? GOLD : 'rgba(239,230,210,0.45)', k(0.1, 0.5), 'center');
      }
      var m = kd(0.35, 0.75), ang = (3 - 3 * m) / 12 * Math.PI * 2, gx = cx + r * 0.55 * Math.sin(ang), gy = cy - r * 0.55 * Math.cos(ang);   // centre of gravity: E♭ → C
      c.save(); c.globalAlpha *= k(0.2, 0.6); c.strokeStyle = CREAM; c.lineWidth = 2; c.setLineDash([8, 10]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(gx, gy); c.stroke(); c.restore();
      c.save(); c.globalAlpha *= k(0.2, 0.6); c.fillStyle = CREAM; c.beginPath(); c.arc(gx, gy, 20, 0, 7); c.fill(); c.restore();
      txtF(m < 0.5 ? X('centro: E♭', 'centre: E♭') : X('centro: C (do)', 'centre: C'), 540, 1290, 44, CREAM, k(0.3, 0.7), 'center', SERIF);
      mono(X('7 NOTAS · LAS MISMAS', '7 NOTES · THE SAME'), 540, 1370, 30, GOLD, k(0.4, 0.8), 'center');
    },
    loop: function (u, t) {
      seq(['c0', 'c1', 'c2', 'c3'], kd(0.0, 1.0) * 0.999 + 0.0001, k(0.0, 0.4));
      var iv = ['+2', '−3', '+5', '−4'], xs = [250, 410, 570, 730];
      iv.forEach(function (s, i) { mono(s, xs[i], 1355, 56, i % 2 ? CREAM : GOLD, kd(0.3 + i * 0.1, 0.38 + i * 0.1), 'center'); });
      mono('= 0', 880, 1355, 56, GOLD, kd(0.72, 0.8), 'center');
      chipC(540, 1450, X('SE REPITE SIN COSTURA', 'REPEATS WITH NO SEAM'), GOLD, kd(0.82, 0.92), 26);
      foot(X('captura real · estribillo Ab – Bb – Gm – Cm · pasos mínimos con signo', 'real capture · chorus Ab – Bb – Gm – Cm · minimal signed steps'), 1530, k(0.6, 1.0));
    },
    spring: function (u, t) {
      var sq = kd(0.15, 0.5), rel = kd(0.72, 0.82);          // compress in the chorus (no kick), release in the drop
      var top = 360 + sq * 300 - rel * 360, bottom = 1130;
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = CREAM; c.lineWidth = 4; c.beginPath(); c.moveTo(380, bottom + 6); c.lineTo(700, bottom + 6); c.stroke(); c.restore();
      coil(540, Math.max(top, 160), bottom, 9, 90, rel > 0 ? GOLD : CREAM, k(0.0, 0.4), 5);
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = CREAM; c.lineWidth = 4; c.beginPath(); c.moveTo(420, Math.max(top, 160) - 6); c.lineTo(660, Math.max(top, 160) - 6); c.stroke(); c.restore();
      var rows = [[X('ESTROFA · bombo a mitad', 'VERSE · kick halfway'), CREAM, 0.0], [X('ESTRIBILLO · sin bombo · energía guardada', 'CHORUS · no kick · energy stored'), CREAM, 0.2], [X('DROP · se suelta', 'DROP · released'), GOLD, 0.72]];
      rows.forEach(function (r, i) { mono(r[0], 540, 1250 + i * 64, 28, r[1], kd(r[2], r[2] + 0.08), 'center'); });
      foot(X('el modelo del estudio (titanium-engine.js): energía 0.20 → 0.35, bombo OUT → 1.00, bombo ON', 'the study\u2019s model (titanium-engine.js): energy 0.20 → 0.35, kick OUT → 1.00, kick ON'), 1500, k(0.8, 1.2));
    },
    alloy: function (u, t) {
      seq(['z0', 'z1', 'z2', 'z3'], kd(0.0, 1.0) * 0.999 + 0.0001, k(0.0, 0.4));
      chipC(540, 1330, X('ALLOY · RE MENOR · 124 BPM', 'ALLOY · D MINOR · 124 BPM'), GOLD, kd(0.1, 0.25), 26);
      mono('+3  −5  −3  +5  = 0', 540, 1420, 46, CREAM, kd(0.55, 0.7), 'center');
      foot(X('captura real · «Titanium Engine · Alloy», página de Yæl Méndez · Gm – Bb – F – Dm', 'real capture · «Titanium Engine · Alloy», Yæl Méndez\u2019s page · Gm – Bb – F – Dm'), 1520, k(0.6, 1.0));
    },
    oss: function (u, t) {
      var B3 = [['numpy', X('sintetiza', 'synthesizes'), ''], ['Pedalboard', X('mezcla', 'mixes'), 'Spotify · GPLv3'], ['ffmpeg', X('exporta', 'exports'), '']];
      B3.forEach(function (b, i) { var x = 90 + i * 310, a = kd(0.15 + i * 0.22, 0.25 + i * 0.22);
        box(x, 290, 280, 190, 16, i === 1 ? GOLD : CREAM, a, 3);
        mono(b[0], x + 140, 365, 36, i === 1 ? GOLD : CREAM, a, 'center'); mono(b[1], x + 140, 420, 26, CREAM, a * 0.85, 'center'); if (b[2]) mono(b[2], x + 140, 458, 20, GOLD, a * 0.8, 'center');
        if (i < 2) { c.save(); c.globalAlpha *= a; c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 284, 385); c.lineTo(x + 306, 385); c.moveTo(x + 298, 377); c.lineTo(x + 306, 385); c.lineTo(x + 298, 393); c.stroke(); c.restore(); }
      });
      // measured band energy of «Alloy Sub Mix» (alloy_v2.mp3): sub 20–60 Hz (gold), low 60–250 Hz (cream)
      var x0 = 110, x1 = 970, y0 = 1120, hh = 420, p = draw(k(0.6, 2.6));
      box(x0 - 20, y0 - hh - 40, x1 - x0 + 40, hh + 90, 14, CREAM, 0.6 * k(0.5, 0.9), 2);
      [['low', CREAM, 0], ['sub', GOLD, 60]].forEach(function (L) {
        var v = BANDS[L[0]], n = Math.max(2, Math.floor(v.length * p));
        c.save(); c.strokeStyle = L[1]; c.lineWidth = 3; c.globalAlpha *= k(0.6, 1.0); c.beginPath();
        for (var i = 0; i < n; i++) { var xx = x0 + (x1 - x0) * i / (v.length - 1), yy = y0 - L[2] - v[i] * (hh - 80); if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
        c.stroke(); c.restore();
      });
      mono(X('sub mono · 20–60 Hz', 'mono sub · 20–60 Hz'), x0, y0 + 36, 24, GOLD, k(1.2, 1.6));
      mono(X('bajo Reese · 60–250 Hz: el teléfono lo oye', 'Reese bass · 60–250 Hz: a phone hears it'), x0, 590, 24, CREAM, k(1.6, 2.0));
      foot(X('Alloy Sub Mix · energía por banda medida del archivo · 0 – 128 s', 'Alloy Sub Mix · band energy measured from the file · 0 – 128 s'), 1290, k(1.8, 2.2));
    },
    orbit: function (u, t) {
      serif('Orbit Score 0.1', 540, 310, 76, CREAM, k(0.0, 0.5), false, 'center');
      mono(X('borrador de Yæl Méndez · 1 ene 2027', 'draft by Yæl Méndez · 1 Jan 2027'), 540, 360, 24, GOLD, 0.8 * k(0.2, 0.6), 'center');
      // the real groove line from alloy.orbit, typed cell by cell
      var g = ORB_SRC.drop, n = Math.floor(16 * draw(kd(0.02, 0.3)));
      mono('groove drop =', 92, 450, 26, CREAM, k(0.3, 0.6));
      for (var i = 0; i < 16; i++) { if (i >= n) break; cell(g[i], 108 + i * 56, 482, 13, i % 4 ? CREAM : GOLD, 1, true); }
      mono(X('1 carácter = 1 semicorchea', '1 character = 1 sixteenth'), 540, 610, 28, GOLD, kd(0.12, 0.25), 'center');
      // one cell, enlarged: each dot is one voice
      var VOI = X(['bombo', 'caja', 'hat', 'guitarra', 'campana', 'stab', 'bajo', 'yunque'], ['kick', 'snare', 'hat', 'guitar', 'bell', 'stab', 'bass', 'anvil']);
      var bx = 330, by = 720, s = 110, la = kd(0.3, 0.5);
      DOTXY.forEach(function (p, i) { var x = bx + p[0] * s, y = by + p[1] * s, on = (0xFF >> i) & 1;
        c.save(); c.globalAlpha *= la; c.fillStyle = i === 0 || i === 2 || i === 6 ? GOLD : CREAM; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); c.restore();
        mono((i + 1) + ' · ' + VOI[i], p[0] ? x + 50 : x - 50, y + 10, 28, CREAM, la * 0.9, p[0] ? 'left' : 'right');
      });
      mono(X('cada punto = una voz · U+2800–28FF', 'each dot = one voice · U+2800–28FF'), 540, 1180, 26, CREAM, 0.8 * kd(0.45, 0.6), 'center');
      stamp(540, 1320, X('NO ES BRAILLE MUSICAL PARA MÚSICOS CIEGOS', 'NOT BRAILLE MUSIC FOR BLIND MUSICIANS'), RED, kd(0.66, 0.78), 27);
      foot(X('Orbit Score 0.1 §1: «It is not braille music, the existing notation for blind musicians.» · alloy.orbit', 'Orbit Score 0.1 §1: «It is not braille music, the existing notation for blind musicians.» · alloy.orbit'), 1420, kd(0.75, 0.9));
    },
    anim: function (u, t) {   // Orbit Score §9, driven by scorae.orbit — the same text that rendered this score
      var o = orbAt(t), cx = 540, cy = 830;
      serif('æ', cx, cy + 62, 190, CREAM, k(0.0, 0.4), false, 'center');   // centre æ: stays still
      if (!o) return;
      var bar = ORB.bars[o.bar], cur = bar.cells[o.step], hat = bits(cur) & 0x04;
      // green inner ring: flickers on hat steps
      var ga = RM ? 0.5 : (hat ? 1 - o.frac * 0.75 : 0.18);
      c.save(); c.globalAlpha *= k(0.0, 0.4) * ga; c.strokeStyle = GREEN; c.lineWidth = 7; c.beginPath(); c.arc(cx, cy, 175, 0, 7); c.stroke(); c.restore();
      // gold middle ring: the 16 cells of the current bar, lit at the playing step
      for (var i = 0; i < 16; i++) { var an = -Math.PI / 2 + i * Math.PI / 8, x = cx + 300 * Math.cos(an), y = cy + 300 * Math.sin(an), lit = i === o.step;
        if (lit) { c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 48, 0, 7); c.stroke(); c.restore(); }
        cell(bar.cells[i], x - 10, y - 30, 20, GOLD, k(0.0, 0.4) * (lit ? 1 : 0.5), true);
      }
      // cyan outer ring: one sweep per bar
      var ph = RM ? 1 : o.phase;
      c.save(); c.globalAlpha *= k(0.0, 0.4) * 0.35; c.strokeStyle = CYAN; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 420, 0, 7); c.stroke(); c.restore();
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = CYAN; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, 420, -Math.PI / 2, -Math.PI / 2 + ph * Math.PI * 2); c.stroke(); c.restore();
      // the same bar as a line of text with a moving highlight (what reduced motion shows)
      txtF(bar.chord.replace(/^([A-G])b/, '$1♭'), 96, 1385, 34, GOLD, k(0.0, 0.4));
      for (i = 0; i < 16; i++) cell(bar.cells[i], 190 + i * 50, 1348, 10, i === o.step ? GOLD : CREAM, k(0.0, 0.4) * (i === o.step ? 1 : 0.55), true);
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(190 + o.step * 50 - 14, 1330, 38, 66); c.restore();
      mono('scorae.orbit · ' + X('compás ', 'bar ') + (o.bar + 1) + '/' + ORB.bars.length + ' · ' + ORB.tempo.toFixed(2) + ' BPM', 540, 1470, 24, CREAM, 0.75 * k(0.2, 0.6), 'center');
      mono(X('la misma partitura que suena ahora', 'the same score you hear now'), 540, 280, 30, GOLD, k(0.3, 0.7), 'center');
    },
    aestore: function (u, t) {
      shot(imgs.aest, 330, 230, 420, 747, 0, k(0.0, 0.4));
      mono('æ.store · agency://intention', 540, 1050, 28, GOLD, k(0.3, 0.7), 'center');
      // the æ.store cue (cues/ae_store_es.py), its level over 60.5 s; the hit at 43.79 s lands on «Dos tiendas.»
      var v = BANDS.aest, x0 = 110, x1 = 970, yc = 1260, hh = 110, p = draw(k(0.4, 2.2)), n = Math.max(2, Math.floor(v.length * p));
      c.save(); c.globalAlpha *= k(0.4, 0.8); c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath();
      for (var i = 0; i < n; i++) { var xx = x0 + (x1 - x0) * i / (v.length - 1); c.moveTo(xx, yc - v[i] * hh); c.lineTo(xx, yc + v[i] * hh); }
      c.stroke(); c.restore();
      var hx = x0 + (x1 - x0) * 43.79 / BANDS.aest_T, ha = kd(0.5, 0.62);
      c.save(); c.globalAlpha *= ha; c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(hx, yc - hh - 30); c.lineTo(hx, yc + hh + 30); c.stroke(); c.restore();
      mono(X('golpe · 43,79 s', 'hit · 43.79 s'), hx, yc - hh - 46, 26, GOLD, ha, 'center');
      serif('«' + X('Dos tiendas.', 'Two stores.') + '»', hx, yc + hh + 80, 44, GOLD, ha, true, 'center');
      foot(X('cue ae_store_es.py · 120,6 BPM · el golpe cae en el compás 22', 'cue ae_store_es.py · 120.6 BPM · the hit lands on bar 22'), 1520, k(1.0, 1.4));
    },
    close: function (u, t) {
      c.save(); c.globalAlpha *= k(0.0, 0.4); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      var s = k(0.3, 0.9);
      c.save(); c.font = '190px ' + SERIF; var w1 = c.measureText('scor').width, w2 = c.measureText('æ').width; c.restore();
      var x0 = 540 - (w1 + w2) / 2; serif('scor', x0, 760, 190, CREAM, s); serif('æ', x0 + w1, 760, 190, GOLD, s);
      mono(X('código original → partitura', 'original code → score'), 540, 860, 34, GOLD, k(0.6, 1.1), 'center');
      serif(X('Evidencia ≠ Autoridad', 'Evidence ≠ Authority'), 540, 1040, 64, CREAM, k(1.0, 1.5), true, 'center');
      mono('#scoræ · #opensourceware', 540, 1140, 32, GOLD, k(1.3, 1.8), 'center');
      foot(X('scoræ · Yæl Méndez · #opensourceware (numpy, Pedalboard GPLv3, ffmpeg)', 'scoræ · Yæl Méndez · #opensourceware (numpy, Pedalboard GPLv3, ffmpeg)'), 1230, k(1.5, 2.0));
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
    card: function (u, t) {    // Biblia del Oso final card (oso_card.py '#scoræ'): L:// emblem, separate from æ dude
      var a = k(0.0, 0.55), img = imgs.oso;
      if (img && img.complete && img.naturalWidth) { c.save(); c.globalAlpha *= a; c.drawImage(img, 0, 0, W, H); c.restore(); }
      else { c.save(); c.globalAlpha *= a; c.fillStyle = '#F3EADB'; c.fillRect(0, 0, W, H); c.restore(); serif('L://', 540, 860, 200, INK, a, false, 'center'); serif('#scoræ', 540, 1702, 62, '#9B1C1C', a, false, 'center'); serif('LUTHERAN INSTITUTE', 540, 1782, 58, INK, a, false, 'center'); serif('æ://motion_pictures', 540, 1850, 46, INK, a, true, 'center'); }
    }
  };
  function frame(t) {
    t = clamp(t, 0, T);
    c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.textAlign = 'left';
    bg(t);
    SCENES.forEach(function (s, i) {
      var a = fade(t, s[0], s[1]);
      if (a <= 0) return;
      c.globalAlpha = a; S0 = s[0]; T_now = t; SI = i;
      DRAW[s[2]](a, t);
      chapter(lang === 'en' ? s[4] : s[3], a);
    });
    c.globalAlpha = 1;
    cue(t);
  }

  // ---- score: «scoræ» itself (cues/scorae_es.py: osw_score Rack + scorae.orbit, numpy + Pedalboard + ffmpeg), one self-hosted file
  //      assets/score.m4a aligned to t = 0 and played in sync with t, exactly like the voice track. No synthesis in the page.
  // ---- player ----
  var t = 0, playing = false, last = 0, ac = null, bus = null, soundOn = false, live = null;
  var params = new URLSearchParams(location.search), EXPORT = params.has('export');
  var voice = null, music = null;  // wætz + Asimov (assets/voz.m4a) and the score (assets/score.m4a), both aligned to t = 0
  // Sync (player fix 2027-01-01): while sound plays, the VOICE element is the master clock and t follows it
  // (fallback: score, then rAF). Media are seeked only on play / pause-resume / sound toggle, never per frame;
  // the score is nudged to the voice only when they drift > 0.25 s, and the master is never seeked.
  // (iOS Safari: rAF and media clocks drift and seeks are slow and audible, so the old "seek when |drift| > 0.12 s"
  // loop seeked constantly → choppy sound.)
  var DRIFT = 0.25, lastFix = 0, hold = 0;
  function stopSound() { [voice, music].forEach(function (m) { if (m) m.pause(); }); }
  function seekTo(m, x) { try { if (Math.abs(m.currentTime - x) > 0.04) m.currentTime = x; } catch (e) {} }
  function startSound() { stopSound(); if (!soundOn || !playing) return; hold = 0; [voice, music].forEach(function (m) { if (!m) return; seekTo(m, Math.min(t, T - 0.05)); var p = m.play(); if (p && p.catch) p.catch(function () {}); }); }
  function isOn(m) { return m && !m.paused && !m.ended; }
  function master() { return !soundOn ? null : isOn(voice) ? voice : isOn(music) ? music : null; }
  function resync(now) {          // score follows the voice, rarely
    if (!soundOn || !playing || !isOn(voice) || !isOn(music) || voice.seeking || music.seeking || now - lastFix < 1000) return;
    if (Math.abs(music.currentTime - voice.currentTime) > DRIFT) { lastFix = now; try { music.currentTime = voice.currentTime; } catch (e) {} }
  }
  function tick(now) {
    if (playing) {
      var dt = Math.min(Math.max((now - last) / 1000, 0), 0.25), m = master();
      if (m && (m.seeking || m.readyState < 3) && hold < 1.5) hold += dt;        // media loading/seeking: picture waits (≤ 1.5 s)
      else if (m && !m.seeking && m.readyState >= 2) {
        var mt = m.currentTime, pr = t + dt;                                     // follow the media clock, smoothed
        t = Math.abs(mt - pr) > 0.05 ? mt : pr + (mt - pr) * 0.2; hold = 0;
      } else t += dt;
      if (t >= T) { t = T; playing = false; stopSound(); ui(); }
    }
    last = now; frame(t); syncLive(); resync(now); if (bar) bar.style.setProperty('--p', (t / T).toFixed(4));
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
        rec.onstop = function () {
      srcs.forEach(function (x) { try { x.disconnect(dest); } catch (e) {} });
      var type = rec.mimeType || mime || 'video/webm', ext = /mp4/.test(type) ? 'mp4' : 'webm';
      var url = URL.createObjectURL(new Blob(chunks, { type: type })), a = document.getElementById('dl');
      a.href = url; a.download = SLUG + '.' + ext; a.textContent = U('dlrec') + ext + ')'; a.hidden = false;
      rec = null; btn.rec.textContent = U('rec');
    };
    if (ac.resume) ac.resume(); t = 0; rec.start(1000); srcs.forEach(function (x) { x.connect(dest); }); soundOn = true; play(); btn.rec.textContent = U('stop');
    setTimeout(function () { if (rec) rec.stop(); }, T * 1000 + 400);
  }
  var srcs = [];
  // WebAudio only for record(): the <audio> elements are routed through the graph lazily when a recording starts,
  // so normal playback (iOS especially) uses the plain media elements.
  function initAudio() { var A = window.AudioContext || window.webkitAudioContext; ac = new A(); bus = ac.createGain(); bus.connect(ac.destination);
    if (location.protocol !== 'file:') [voice, music].forEach(function (m) { if (!m) return; try { var x = ac.createMediaElementSource(m); x.connect(ac.destination); srcs.push(x); } catch (e) {} }); }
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
    CAPS.forEach(function (n) { imgs[n] = new Image(); imgs[n].src = 'assets/cap-' + n + '.jpg'; });
    if (!EXPORT && window.Audio) { voice = new Audio('assets/voz.m4a'); voice.preload = 'auto'; music = new Audio('assets/score.m4a'); music.preload = 'auto'; }
    liveEl = document.getElementById('cues'); bar = document.getElementById('bar');
    ['play', 'sound', 'l1', 'l2', 'src', 'rec', 'basic'].forEach(function (k) { btn[k] = document.getElementById('b-' + k); });
    window.addEventListener('resize', fit);
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('64px "EBG"'), document.fonts.load('italic 64px "EBG"'), document.fonts.load('34px "JBM"')]).catch(function () {}) : Promise.resolve();
    var imgReady = Promise.all([imgs.ae, imgs.oso].concat(CAPS.map(function (n) { return imgs[n]; })).map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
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
    window.OSW = { T: T, W: W, H: H, SCENES: SCENES, CUES: CUES, ALT: ALT, LANG: PRIMARY, ALT_LANG: ALTL, VO: VO, frame: function (x) { t = x; frame(x); }, setLang: function (l) { lang = l; frame(t); }, ORBIT: ORB, ready: Promise.all([fontsReady, imgReady]) };
    fit();
    if (EXPORT) { window.OSW.ready.then(function () { fit(); window.OSW.isReady = true; }); return; }
    window.OSW.ready.then(fit);
    document.getElementById('stage').addEventListener('click', function () { playing ? pause() : play(); });
    btn.play.addEventListener('click', function () { playing ? pause() : play(); });
    btn.sound.addEventListener('click', function () { soundOn = !soundOn; if (ac && ac.resume) ac.resume(); soundOn ? startSound() : stopSound(); ui(); });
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
