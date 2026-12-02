# tools/dots · dot-lattice loops

Photo or drawing → two-tone dot lattice → seamless loop. A building block for
æ://motion_pictures films (intros, transitions, finales); the loops themselves are
not films and are not listed in the sala.

**Engine and method: [0xSero/ascii-art](https://github.com/0xSero/ascii-art) (MIT).**
`assets/engine.js` is the upstream engine with our additions; `assets/engine.orig.js`
is the unmodified upstream copy (commit 0968699); `assets/lattice.json` is the
upstream lattice; `scripts/*.py` are the upstream scripts. Upstream license:
[`LICENSE-ascii-art`](LICENSE-ascii-art) (MIT, © 2026 Sherif (0xSero)).

## Our two added effects (in `assets/engine.js`)

- **`scatter`** — whole-figure dissolve / reassemble: the figure breaks into dust as a
  sweeping front, rides the wind out, and flies back home along the same path to
  re-form. One cycle per loop, so the loop is seamless.
- **`trail`** — contrail that keeps the figure: weighted emitters (e.g. engine
  exhausts, wing tips) stream dust off the downwind edge, widening downstream,
  while every dot of the figure stays in place.

## Pieces

| Scene | Source | Output |
|---|---|---|
| `scenes/ae/ae.scene.json` + `ae.map.txt` | æ dude, LutheranInstitute/ae-dude `picasso/ae-logo-picasso.png` (`seg.py` → `mkmap3.py`) | [`dots/ae-dude-dots.*`](../../dots/) · `scatter`, 10 s |
| `scenes/jet/jet.scene.json` + `jet.map.txt` | ORIGIN🛩️ jet, `jet3d.py` (simple 3D model from the game's `drawJet()`, rear-above chase view) → `jet_src.png` | [`dots/origin-jet-dots.*`](../../dots/) · `trail`, 9 s |

## Run

Requirements: Python 3.10+ with `numpy scipy pillow scikit-image playwright`
(`python -m playwright install chromium`), and `ffmpeg`.

```sh
cd tools/dots
# 1. image -> dot map (rows, bright / mid percentiles)
python scripts/photo_dots.py photo.png scenes/x/x.map.txt 52 58 86
# 2. look at the still before anything moves
python scripts/render_map.py scenes/x/x.map.txt still 0.6
# 3. scene JSON -> self-contained HTML loop (map paths are relative to the scene file)
python scripts/build_scene.py scenes/ae/ae.scene.json ae-dude-dots.html
# 4. frames (fps, seconds = the scene's loop length)
python scripts/grab_frames.py ae-dude-dots.html frames 30 10
# 5. encode 9:16
ffmpeg -framerate 30 -i frames/f%04d.png -vf scale=1080:1920 -c:v libx264 -crf 22 \
       -pix_fmt yuv420p -movflags +faststart ae-dude-dots.mp4
```

`grab_frames.py page.html sheet.png sheet` writes a contact sheet instead of frames.
The two scenes here rebuild byte-identical to `dots/*.html`.

Look: ground `#161616`, tall-cell lattice ≈19.3 × 36.4 px, bright `#f2f2f0` + dim
`#70706e`, crimson `#dc143c` only on moving specks. 1080 × 1920, 30 fps.

Our additions and scene files follow the repo's license (GPL-3.0); the upstream
engine, lattice and scripts remain MIT under `LICENSE-ascii-art`.
