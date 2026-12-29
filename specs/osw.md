# OSW · las promesas de la sala, una por una

`æ📺` · æ://motion_pictures · repo `LutheranInstitute/molt-photos` · Pages https://lutheraninstitute.github.io/molt-photos/

> «Lo nuestro funciona con todos los sistemas OSW.» — Yael Méndez, 2026-12-28
> Measured, not declared. Evidence ≠ authority: la evidencia informa, Yael decide.

Cada promesa es una frase que se puede probar. Cada una tiene un id (`OSW-n`), cómo se prueba y dónde vive la prueba (`proofs/`). El índice `proofs/index.md` se genera con `scripts/proofs_index.py`; no se edita a mano.

Métodos de prueba:
- **static** · lo prueba `scripts/check_osw.py` en cada commit (GitHub Actions, `.github/workflows/osw-proofs.yml`).
- **browser** · lo prueba una corrida en navegador real (Playwright) que deja un recibo; todavía no corre en CI.
- **none** · declarado, sin prueba todavía. Se dice así, sin maquillaje.

Idea tomada de telepath-computer/television (MIT): cada promesa con su prueba escrita, un índice generado, revisiones en cada commit y una guía de instalación que un agente puede leer. Solo la idea; no se copió código.

Alcance: la sala (`index.html`, `assets/`, `fonts/`, `sw.js`, `motion_pictures.json`) y cada película listada en `motion_pictures.json` (`films/<slug>/`). Las excepciones viven en `proofs/exemptions.json`, cada una con su razón. **Fuera del alcance: `mundo/`** (ver «Fuera de la sala» abajo): una zona aparte, no una película, que no se cuenta en `motion_pictures.json` ni en `proofs/status.json`.

## Integridad

- **OSW-0** · Cada película listada en `motion_pictures.json` tiene su carpeta `films/<slug>/` (o la `page` que declara). — static
- **OSW-10** · Cada película trae `manifest.json` que parsea como JSON. Cada archivo listado en `files` y el video local (`video.file`) tienen el SHA-256 que declara el manifiesto; el `sha256` del índice `motion_pictures.json` es el mismo que el del manifiesto. Un video enlazado (no copiado) se declara como tal y no se hashea localmente. — static
- **OSW-12** · `motion_pictures.json` es JSON válido, `films` es una lista, cada entrada tiene `slug` y `page`, y no hay dos `slug` iguales. — static
- **OSW-13** · No existe `CNAME`: no hay dominio propio hasta que Yael apunte el DNS de molt.photos. — static

## Autoalojada

- **OSW-1** · Cero pedidos a otros orígenes: ninguna página, CSS o JS de la sala ni de una película carga algo desde otro origen (scripts, hojas de estilo, fuentes, imágenes, video, `fetch`, `import`, workers). Las CSP piden solo `'self'` (más `blob:` para grabar). Los enlaces de texto (citas, créditos, fuentes de los hechos) sí pueden apuntar afuera: se leen, no se cargan. — static
- **OSW-2** · Sin CDN, sin Google Fonts, sin APIs de un proveedor (por ejemplo, nada de claude.ai): three.js y las fuentes van copiadas al lado de la película; la descarga es un enlace común. — static (cubierto por la misma revisión que OSW-1)

## Fuera de línea

- **OSW-4** · La sala funciona sin red después de la primera visita: `assets/sala.js` registra `sw.js`, y cada ruta de `SHELL` en `sw.js` existe en el repo. Los videos no se precargan; un video ya visto queda en caché. — static (rutas y registro); browser (recarga sin red: recibo de osw-02, 2026-12-28)

## Para cualquiera

- **OSW-3** · Corre en cualquier navegador moderno y en cualquier sistema operativo: solo estándares web (HTML, CSS, canvas 2D/WebGL, WebAudio, MediaRecorder con caída a WebM), sin plugins ni APIs de un solo proveedor. — none (no hay matriz de navegadores en CI; la parte "sin APIs de proveedor" la cubre OSW-1/2)
- **OSW-5** · Español e inglés: cada película con video local trae `captions.es.vtt` y `captions.en.vtt`; las películas vivas cambian ES/EN en la misma página. La traducción al inglés es de Hark y espera la revisión de Yael. — static (VTT); la serie Zacapamericana no trae VTT por diseño (video enlazado, sin video local)
- **OSW-6** · Se lee en un teléfono de 390 px de ancho sin scroll horizontal. Cada página declara `<meta name="viewport">`. — static (viewport); browser (captura a 390 px por película al publicar)
- **OSW-7** · Modo básico: cada película viva (HTML con `film.js`) trae una versión de texto completa que se lee con JavaScript apagado. — static
- **OSW-8** · Movimiento reducido: cada película viva respeta `prefers-reduced-motion`; la sala también. — static

## Licencias

- **OSW-9** · Al lado de cada biblioteca o fuente copiada hay un archivo de licencia en la misma carpeta (`LICENSE-three.txt` para three.js, `OFL-*.txt` para fuentes OFL). Las películas nuevas van CC BY 4.0 y el código bajo la licencia del repo (GPL-3.0-or-later). — static

## Autoridad

- **OSW-11** · `approved_by_principal` es `false` hasta que Yael apruebe el corte final. Si es `true`, el manifiesto trae la evidencia (`approval`, `approved_by` o `approved_at`) y el índice dice lo mismo que el manifiesto. — static
- **OSW-14** · Pægr sella cada aprobación: `approved_by_principal: true` vale solo si `approvals/<slug>.json` verifica (recibo PÆGR æ2 «principal · human hold», SHA-256 recalculado en Python, mismo `manifest_sha256`, las palabras de Yael selladas). La página `/paegr/` lee `proofs/status.json`, pasa cada película por el pager y, al mantener v| 2 s sobre una que espera firma, da el recibo y el archivo de aprobación; no cambia nada por sí sola, el archivo entra por PR. Sin control remoto en ninguna parte. Las aprobadas antes de Pægr quedan como excepción con la cita de su manifiesto. — static (sello + recibo por aprobación, `check_osw.py`); browser (`/paegr/`: recibo con WASM y sin WASM, descarga, 0 pedidos a otros orígenes, 2026-12-29); none (control de pantalla de solo lectura para agentes, recibo por paso de `specs/viewport.md`: sin implementar)

## Fuera de la sala

- **OSW-15** · `mundo/` es una zona explícita fuera de la sala (Yael, «Si», 2026-12-29): una guía de señales públicas en español (datos de iptv-org, The Unlicense) que vive dentro del væwport, pero las señales no. No es una película: no está en `motion_pictures.json` ni en `proofs/status.json`. La sala y las películas nunca cargan nada de `/mundo/` (solo un enlace de texto «🌎 mundo · externo» en el encabezado de la sala). Su CSP es `'self'` salvo `media-src`/`connect-src`, abiertos a `https:` (y `blob:` para MediaSource), documentado como excepción a OSW-1. Cero pedidos a otros orígenes hasta que tocás un canal y aceptás el aviso «Señal externa»; sin autoplay, sin control remoto; logos solo como texto; hls.js 1.7.5 copiado y fijado por SHA-256 con su LICENSE (Apache-2.0); `sw.js` guarda solo la página y `channels.json`, nunca señales. — static (`check_osw.py`, zona `(mundo)`); browser (0 pedidos antes del toque, aviso, solo el origen de la señal después; 2026-12-29)
