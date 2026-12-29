# Prueba · integridad
promises: OSW-0, OSW-10, OSW-12, OSW-13
method: static
checks: OSW-0 folder exists; OSW-10 manifest parses; OSW-10 sha256 match; OSW-12 motion_pictures.json valid; OSW-12 unique ids; OSW-13 no CNAME

`scripts/check_osw.py` lee `motion_pictures.json`, confirma que cada `slug` es único y tiene `page`, abre cada `films/<slug>/manifest.json`, recalcula el SHA-256 de cada archivo listado en `files` y del video local (`video.file`) y lo compara con lo declarado (también los bytes y el `sha256` del índice). Un video enlazado desde otro sitio se informa como «linked, not hashed locally». Falla si existe `CNAME`.

Cómo correrla: `python3 scripts/check_osw.py -v`
