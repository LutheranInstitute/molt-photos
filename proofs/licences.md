# Prueba · licencias
promises: OSW-9
method: static
checks: OSW-9 licence beside vendored

`scripts/check_osw.py` busca cada fuente (`.woff2`, `.woff`, `.ttf`, `.otf`) y cada `three*.js` copiado, en la sala (`fonts/`, `assets/`) y en cada película, y exige un archivo `OFL*`/`LICENSE*` en la misma carpeta (para three.js, uno que nombre `three`).
