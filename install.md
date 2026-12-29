# install.md · publicar una película en la sala æ📺

Para un agente al que le dicen: **«Leé install.md y ayudame a publicar una película en la sala.»**

Repo: `LutheranInstitute/molt-photos` · sala: https://lutheraninstitute.github.io/molt-photos/ · promesas: `specs/osw.md` · pruebas: `proofs/index.md`.

Regla de oro: **la evidencia informa, Yael decide.** Vos preparás, probás y abrís un pull request en borrador. No hacés merge. `approved_by_principal` queda en `false` hasta que Yael apruebe el corte final, con sus palabras y la fecha.

## 0 · Antes de tocar nada

1. Leé `AGENTS.md` (y lo que enlaza), `specs/osw.md` y un `films/<slug>/manifest.json` reciente.
2. Preguntale a la persona, si no está claro: el `slug` de la película (minúsculas, guiones, termina en `-es` o `-en`), el título y si ya tiene el video o la página viva lista.
3. No pidas contraseñas ni tokens en el chat. Si hace falta escribir en GitHub, usá la cuenta que la persona ya tiene conectada.

## 1 · Duplicá o forkeá

- **Tu propia sala:** en GitHub, *Fork* (el repo no es plantilla). Después *Settings → Pages → Deploy from a branch → `main` / (root)*. No agregues `CNAME` (OSW-13).
- **Publicar en la sala del Instituto:** trabajá en una rama nueva (por ejemplo `film/<slug>`) del repo, o en tu fork, y abrí el PR contra `LutheranInstitute/molt-photos:main`.

```bash
git clone https://github.com/LutheranInstitute/molt-photos.git
cd molt-photos && git checkout -b film/<slug>
```

## 2 · Agregá la carpeta de la película

Copiá la estructura de una película parecida (con video: `films/aguanta-ae-dude-es/`; viva en HTML: `films/osw-02-duplica-un-space-es/`) a `films/<slug>/`:

- `index.html` con la misma CSP estricta (`default-src 'self'`, sin estilos en línea) y `<meta name="viewport">`.
- `video.mp4` (9:16, H.264/AAC, ≲3 MB), `poster.jpg` 720×1280 y `poster.png` 1080×1920.
- `captions.es.vtt` y `captions.en.vtt` (OSW-5).
- `manifest.json` con formato `ae.motion_picture/0.1`, `sha256` del video, créditos, fuentes de cada dato, licencia (CC BY 4.0 para películas nuevas) y `"approved_by_principal": false`. Si es una película viva, poné en `files` el SHA-256 de cada archivo.
- Fuentes o three.js copiados **al lado** de su licencia (`OFL-*.txt`, `LICENSE-three.txt`) (OSW-9). Nada de CDN, Google Fonts ni APIs de un proveedor (OSW-1/2).
- Película viva: modo básico de texto sin JavaScript y `prefers-reduced-motion` (OSW-7/8).

Calcular un SHA-256: `sha256sum films/<slug>/video.mp4`

## 3 · Sumala a la sala

1. `motion_pictures.json`: agregá la entrada **primera** en `films` (copiá una existente: `slug`, `address`, `title`, `subtitle`, `duration`, `language`, `cast`, `manifest`, `page`, `poster`, `sha256`, `approved_by_principal: false`). El `slug` no puede repetirse.
2. `index.html` (la cartelera): copiá una tarjeta existente y cambiala para tu película.
3. `sw.js`: cambiá `V` por una versión nueva y única (por ejemplo `molt-AAAAMMDD-<slug>`) y agregá las rutas nuevas a `SHELL` solo si existen.

## 4 · Corré las pruebas

```bash
python3 scripts/check_osw.py -v          # promesas OSW, película por película
python3 scripts/proofs_index.py --check  # el índice de pruebas está al día
python3 scripts/check_osw.py --status    # regenera proofs/status.json y la lista de /paegr/ (CI: --status-check)
```

Solo Python 3, sin instalar nada. Si `check_osw.py` marca **FAIL** en tu película, arreglá tu película. No agregues tu película a `proofs/exemptions.json` para que pase: una excepción la decide Yael, con su razón escrita. Si cambiaste `specs/osw.md` o `proofs/*.md`, regenerá el índice con `python3 scripts/proofs_index.py` (no se edita a mano).

Además, antes de pedir revisión: mirá la página a 390 px de ancho (sin scroll horizontal), que el audio suene y que los subtítulos coincidan con lo que se dice.

## 5 · Abrí el PR en borrador

```bash
git add films/<slug> motion_pictures.json index.html sw.js
git commit -m "<slug>: <título>"
git push origin film/<slug>
```

Abrí el pull request **en borrador**. En la descripción: qué es la película, el resultado de `check_osw.py` para tu película, qué probaste a mano y qué no. GitHub Actions corre `osw-proofs` solo; esperá que pase.

## 6 · Yael aprueba

Yael mira el corte y decide. Si aprueba, se registra con sus palabras y la fecha (`approved_by_principal: true` + `approval`) y Yael hace el merge. Si no, se corrige en la misma rama. Nunca marques como aprobado algo que Yael no aprobó.

### Sellar con Pægr (OSW-14)

TV es una computadora; no hay control remoto: Pægr es donde Yael sella.

1. Yael abre https://lutheraninstitute.github.io/molt-photos/paegr/ (📟 Pægr en la cabecera de la sala). La página lee `proofs/status.json`: ✓ pasó, ● espera tu firma, ✗ falló, ⊘ exenta (con su razón).
2. Toca una película que espera su firma, escribe sus palabras y mantiene **v|** dos segundos. PÆGR (núcleo WASM, respaldo JS) da un recibo æ2 y el botón **descargar aprobación**: un archivo `<slug>.json` con el recibo, el `manifest_sha256`, la hora y sus palabras. El enlace *verificar recibo* lo comprueba en `/paegr/r/`.
3. La página no cambia nada. Yael, o un agente por instrucción de Yael, abre un PR que:
   - agrega el archivo tal cual en `approvals/<slug>.json`;
   - pone `"approved_by_principal": true` y `"approval": {"by": "Yael Méndez", "words": "<sus palabras>", "date": "AAAA-MM-DD", "paegr": "approvals/<slug>.json"}` en `films/<slug>/manifest.json`, y `approved_by_principal: true` en su entrada de `motion_pictures.json`;
   - regenera el estado: `python3 scripts/check_osw.py --status`.
4. `check_osw.py` acepta el `true` solo si el archivo verifica (recibo íntegro, æ2 «principal · human hold», mismo `manifest_sha256`, mismas palabras). El `manifest_sha256` no cuenta las claves de autoridad, así que poner el `true` no lo rompe; cualquier otro cambio al manifiesto sí, y hay que volver a sellar.
5. Un agente nunca genera ni edita un archivo de aprobación por su cuenta. Sin la mano de Yael en v| no hay sello.

---

## English (short)

For an agent told "Read install.md and help me publish a film in the sala":

1. Read `AGENTS.md` and `specs/osw.md`. Fork the repo (it is not a template) or branch `film/<slug>`; enable Pages from `main` / root; never add `CNAME`.
2. Copy an existing film folder to `films/<slug>/`: `index.html` (strict self-only CSP + viewport meta), `video.mp4`, posters, ES+EN VTT, `manifest.json` (`ae.motion_picture/0.1`, SHA-256 of the video and of every listed file, credits, sources, licence, `approved_by_principal: false`). Vendored fonts/libs sit next to their licence files; no CDN, Google Fonts or vendor APIs.
3. Add the film first in `motion_pictures.json` (unique slug), add a card to `index.html`, bump `V` in `sw.js`.
4. Run `python3 scripts/check_osw.py -v` and `python3 scripts/proofs_index.py --check` (stdlib Python only). Fix your film; do not exempt it yourself.
5. Open a **draft** PR with your check results. CI (`osw-proofs`) runs on every push.
6. Yael (the principal) reviews and decides. Evidence ≠ authority.
7. Sealing (OSW-14): Yael opens `/paegr/`, taps a film awaiting her signature, writes her words and holds v| for 2 s. PÆGR gives an æ2 receipt and a downloadable `<slug>.json`. A PR (by Yael or an agent on her instruction) adds it to `approvals/`, sets `approved_by_principal: true` + `approval` in the manifest and `motion_pictures.json`, and runs `python3 scripts/check_osw.py --status`. `check_osw.py` accepts true only when that file verifies. Agents never create approval files themselves. No remote control anywhere.
