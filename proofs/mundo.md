# Prueba · mundo, fuera de la sala
promises: OSW-15
method: static + browser
checks: OSW-15 mundo stays outside the sala; OSW-15 sala and films never load /mundo/; OSW-15 sw.js caches only the mundo shell; OSW-15 mundo CSP widened only for media; OSW-15 mundo page promises

Static: `scripts/check_osw.py` revisa la zona `(mundo)` aparte de las películas: que ninguna entrada de `motion_pictures.json` apunte a `mundo/`; que ningún archivo de la sala ni de una película cargue algo de `/mundo/` (los enlaces `<a href>` no cuentan); que `sw.js` guarde de `mundo/` solo `index.html`, `mundo.css`, `mundo.js` y `channels.json`; que la CSP de `mundo/` sea `'self'`/`'none'` en todo salvo `media-src`/`connect-src` (`https:`, `blob:`); y que la página no tenga autoplay, traiga la lista básica sin JS con tantos ítems como `channels.json`, respete `prefers-reduced-motion`, no lea logos y lleve hls.js 1.7.5 con su SHA-256 fijado y su LICENSE. La apertura de la CSP aparece como hallazgo OSW-1 de `(mundo)`, exento con su razón en `proofs/exemptions.json`.

Browser (Playwright, 2026-12-29, local): la página carga con 0 pedidos a otros orígenes antes de tocar; la búsqueda y los filtros funcionan; tocar muestra el aviso y recién al aceptar se pide solo el origen de esa señal; sin violaciones de CSP en la sala ni en las películas. No corre en CI.

Límite honesto: las señales son de terceros (enlaces enviados por usuarios a iptv-org). Muchas no responden, están bloqueadas por región o no permiten CORS (hls.js); la página lo dice y ofrece copiar la URL o abrirla en otro reproductor.
