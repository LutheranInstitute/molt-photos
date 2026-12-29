# Prueba · autoalojada
promises: OSW-1, OSW-2
method: static
checks: OSW-1 no other-origin loads

`scripts/check_osw.py` recorre cada `.html`, `.css`, `.js` de la sala y de cada película y busca solo referencias **que el navegador carga**: `src`/`srcset`/`poster`/`data` de `script`, `img`, `source`, `video`, `audio`, `track`, `iframe`, `embed`, `object`; `<link rel=stylesheet|preload|icon|manifest|…>`; `url()` y `@import` en CSS (también en `<style>` y `style=`); `fetch`, `import`, `importScripts`, `new Worker/EventSource/WebSocket/Audio`, `.src =`/`.href =` en JS; y cualquier origen extra en la CSP. Los enlaces `<a href>` (citas, créditos, fuentes) no cuentan: se leen, no se cargan. Orígenes propios permitidos: `lutheraninstitute.github.io`, `molt.photos`.

Límite honesto: es una revisión estática. Una URL armada en tiempo de ejecución (concatenando texto) no se ve; la CSP `'self'` de cada página es la segunda barrera.
