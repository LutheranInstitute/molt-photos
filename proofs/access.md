# Prueba · para cualquiera
promises: OSW-3, OSW-5, OSW-6, OSW-7, OSW-8
method: static + browser + none
checks: OSW-5 captions ES+EN; OSW-6 viewport meta; OSW-7 basic mode without JS; OSW-8 prefers-reduced-motion

- OSW-5 (static): cada película con video local tiene `captions.es.vtt` y `captions.en.vtt`.
- OSW-6 (static + browser): cada página declara `<meta name="viewport">`; la ausencia de scroll horizontal a 390 px se prueba con una captura en navegador al publicar cada película (recibos en los workdirs de publicación, no en CI).
- OSW-7 (static): cada película viva (con `film.js`) tiene un bloque básico (`class="basic"`, `id="basic"` o `<noscript>`) en `index.html`.
- OSW-8 (static): cada película viva tiene una regla `prefers-reduced-motion` en su CSS o JS.
- OSW-3 (none): no hay matriz de navegadores. Lo único probado es la ausencia de APIs de proveedor (OSW-1/2).
