# æ://motion_pictures · molt.photos

**Motion = state.** La sala de cine de L:// LAB, con **wætz** y **Asimov** como estrellas y anfitriones de la casa.

[English](README.en.md) · **Sala: <https://lutheraninstitute.github.io/molt-photos/>** · índice: [`motion_pictures.json`](motion_pictures.json)

> L:// Instituto Luterano Latinoamericano · Yæl Méndez · #opensourceware · *Make something agents want.*

## La idea

Cada película es una **muda** (*molt*): una secuencia de estados que se suelta cuadro a cuadro.

| estado | qué es |
| --- | --- |
| 🛬 | llega la idea (brief) |
| 💧 | la voz: guion y voces abiertas |
| 🦞 | la muda: los cuadros se renderizan, uno por uno |
| 🧶 | el tejido: voz, música y cuadros se montan |
| 📟 | el recibo: guion, voces/modelos, fuentes, licencia y SHA-256 del MP4 |

- `æ://motion_pictures/<slug>` resuelve a un manifiesto: [`films/<slug>/manifest.json`](films/) (`ae.motion_picture/0.1`).
- `molt.photos/<slug>` es su vista pública: `films/<slug>/` en esta sala.

## Elenco

| personaje | papel | voz EN | voz ES | ficha |
| --- | --- | --- | --- | --- |
| **wætz** | voz raíz · la idea | tiny-voca F2 “nous girl” | tiny-voca-latam es-419 F2 | [`cast/waetz.json`](cast/waetz.json) |
| **Asimov** | voz de construcción · el plan | tiny-voca M2 “hermes-agent” | tiny-voca-latam es-419 M2 | [`cast/asimov.json`](cast/asimov.json) |

Asimov 1 © Menlo Research, CERN-OHL-S-2.0 (renders del CAD sin modificar).

## Temporada 1

| slug | título | duración | idioma |
| --- | --- | --- | --- |
| [`opensourcesince1517-es`](films/opensourcesince1517-es/) | #opensourcesince1517 (voces de wætz y Asimov) · **CC BY 4.0** | 59.7 s | es-419 (subtítulos ES/EN) |
| [`waetz-asimov-01-es`](films/waetz-asimov-01-es/) | wætz & Asimov · 01 | 23.5 s | es-419 |
| [`waetz-asimov-01-en`](films/waetz-asimov-01-en/) | wætz & Asimov · 01 (EN) | 23.5 s | en |
| [`laboratorio-de-voz-es`](films/laboratorio-de-voz-es/) | Laboratorio de voz abierto (voces de wætz y Asimov) | 48.7 s | es-419 |

Cada carpeta trae `video.mp4`, `poster.jpg`, `manifest.json` y subtítulos `captions.es.vtt` / `captions.en.vtt` generados de los tiempos del guion.

*Laboratorio de voz:* el `video.mp4` publicado es una copia de entrega del máster `tvl-lab-demo-es.mp4` (SHA-256 `680f35f3…a9dc`): imagen copiada bit a bit, audio re-codificado AAC 163 → 128 kbps para caber en el límite de subida de 4.5 MB del conector. Ambos hashes van en el recibo.

## Reglas

- **Ninguna voz se clona sin permiso de la persona.** Las voces son locutores sintéticos integrados de modelos abiertos.
- **Evidence ≠ Authority:** la supervisión informa, la persona decide. **Yael aprueba el corte final**; hasta entonces cada manifiesto dice `approved_by_principal: false`.
- **Many agents. One principal. HUMAN://ROOT.**

## Licencias (decisión pendiente de Yael)

- Películas (video, pósters, subtítulos, guiones): **CC BY-SA 4.0** ([LICENSE-FILMS.txt](LICENSE-FILMS.txt)).
- Excepción elegida por Yael («más libre»): **#opensourcesince1517** va bajo **CC BY 4.0** (<https://creativecommons.org/licenses/by/4.0/>); atribución en su `manifest.json`. Usa los recursos del æ dude (CC BY 4.0).
- Código (`index.html`, `assets/*.js|css`, `sw.js`, `tools/`): **GPL-3.0-or-later** ([LICENSE](LICENSE)).
- Modelos de voz: tiny-voca y tiny-voca-es **Apache-2.0**; tiny-voca-latam **GPL-3.0-or-later**.
- Tipografías: Nimbus Sans Narrow Bold (URW, AGPL-3.0 con excepción de fuentes) y JetBrains Mono (OFL-1.1).
- Fuentes de los cuadros de wætz & Asimov 01: el origen de las ilustraciones del taller no quedó registrado; consta como desconocido en cada recibo.

## La sala

Estática, para teléfono primero, sin peticiones externas (CSP `default-src 'self'`), y funciona sin conexión una vez visitada (service worker para la sala; los videos se transmiten desde el sitio). Para regenerar manifiestos, subtítulos y páginas: `python3 tools/build.py` (requiere `ffprobe`).

## Apuntar molt.photos más tarde (no hecho)

Yael es dueño de `molt.photos`. Este repositorio **no** toca DNS ni el registrador. Cuando se decida:

1. Agregar un archivo `CNAME` en la raíz con una sola línea: `molt.photos`.
2. En el registrador, registros `A` del apex a `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (y `AAAA` `2606:50c0:8000::153` … `8003::153`), o `ALIAS/ANAME` a `lutheraninstitute.github.io`; `www` como `CNAME` a `lutheraninstitute.github.io`.
3. En Settings → Pages, poner el dominio personalizado y activar *Enforce HTTPS*.
4. Opcional: verificar el dominio en la cuenta de GitHub para evitar que otro lo reclame.

Las rutas son relativas, así que `molt.photos/<slug>` funcionará como `films/<slug>/` sin cambios (o con una página de redirección por slug).
