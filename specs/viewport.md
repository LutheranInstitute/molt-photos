# Viewport · la superficie que un agente puede usar

Solo lo que existe en el código de `main` (999dc8f, 2026-12-28). Lo que no existe se dice abajo, en «No existe todavía».

Aplica a las **películas vivas** (HTML que es la película): `films/osw-01-hombros-de-gigantes-es/`, `films/osw-02-duplica-un-space-es/` (API `window.OSW`) y `films/attentionisallyouneed-en/` (API `window.ATT`). Las demás películas son `<video>` con subtítulos y no exponen API.

## Parámetros de URL

| Parámetro | Películas | Qué hace |
|---|---|---|
| `?export=1` | OSW-01, OSW-02 (`params.has('export')`, basta `?export`), ATT (`/[?&]export=1/`) | Modo exportación: agrega la clase `export` a `<html>`, no conecta los controles ni arranca la reproducción. Expone la API de abajo para dibujar cuadro por cuadro. |
| `?lang=en` | OSW-01, OSW-02 | Arranca con los carteles en inglés; cualquier otro valor deja español. ATT no lee `lang`. |

## Verbos en `window`

**`window.OSW`** (OSW-01, OSW-02; existe con o sin `?export`):
- `T`, `W`, `H` · duración en segundos (60) y lienzo 1080×1920.
- `SCENES`, `CUES`, `EN` · la tabla de escenas, la de carteles `[inicio, fin, posición, html]` y el diccionario de inglés.
- `frame(t)` · dibuja el instante `t` (segundos). Determinista: el mismo `t` da el mismo cuadro.
- `setLang('es' | 'en')` · cambia el idioma y redibuja el instante actual.
- `renderAudio(rate = 48000)` · devuelve una promesa con el `AudioBuffer` de toda la banda sonora (OfflineAudioContext).
- `ready` · promesa que resuelve cuando cargaron fuentes e imágenes. En exportación, después de `ready` se pone `isReady = true`.

**`window.ATT`** (attentionisallyouneed-en; solo con `?export=1`):
- `T` · duración (38 s); `frame(t)` · dibuja el instante `t`; `renderAudio(sr)` · banda sonora con OfflineAudioContext; `ready: true`.

## Cómo se usa para exportar (recibo real)

Playwright abre `index.html?export=1`, espera `OSW.isReady` (o `ATT.ready`), llama `frame(i/30)` por cada cuadro, captura el canvas y arma el MP4 con ffmpeg; el audio sale de `renderAudio()`. Así se renderizaron los videos de osw-01, osw-02 y attentionisallyouneed-en.

## Controles humanos (no son API de agente)

Botones de la página: reproducir/pausa (también tocando el escenario o la barra espaciadora), sonido, ES/EN, `{ } fuente` (descarga el código de la página), grabar (MediaRecorder, MP4 o WebM) y modo básico.

## No existe todavía

- `?agent` · no existe ningún parámetro de agente.
- Control de solo lectura para agentes (mostrar y señalar, nunca hacer clic) y recibo por paso · no implementado (ver OSW-14 en `specs/osw.md`). Hoy hay un recibo por película (`<section id="recibo">` en las páginas con video), no por paso.
- Ninguna película además de las tres de arriba expone API en `window`.
