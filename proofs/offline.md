# Prueba · fuera de línea
promises: OSW-4
method: static + browser
checks: OSW-4 sw.js SHELL paths exist; OSW-4 sala registers sw.js

Static: `scripts/check_osw.py` extrae el arreglo `SHELL` de `sw.js` y confirma que cada ruta existe en el repo, y que `assets/sala.js` registra el service worker.

Browser: la recarga sin red se probó con Playwright al publicar osw-02-duplica-un-space-es (2026-12-28: sala a 390 px, service worker activo, recarga offline). Esa prueba no corre en CI todavía.
