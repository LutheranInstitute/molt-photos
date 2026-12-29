# mundo · fuente y atribución

Datos: **iptv-org** · API https://github.com/iptv-org/api · base de datos https://github.com/iptv-org/database.
Licencia de los datos: The Unlicense (dominio público). Igual damos crédito: gracias, iptv-org.

- Descargado: 2026-12-29T10:19:15+00:00 (UTC) por `scripts/mundo_build.py`.
- Canales en `channels.json`: 400 (coincidieron 569; tope 400).
- Filtro: con señal https que no pide Referer/User-Agent; is_nsfw falso; no cerrado ni reemplazado; fuera de la blocklist de iptv-org;
  idioma español (spa), o país GT, MX, SV, HN, NI, CR, PA, CO, AR, CL, PE sin idioma declarado; EE. UU. solo en español;
  categorías: news, education, kids, culture, music, religious, documentary.
- Logos: solo el texto de la URL; la página no los carga (cero pedidos a otros orígenes hasta que tocás un canal).

Aviso de iptv-org (README de iptv-org/iptv, «Legal»): los enlaces son URLs de señales públicas enviadas por usuarios;
iptv-org no controla el destino del enlace. La sala tampoco: **mundo está fuera de la sala**, no es una película,
no entra en las pruebas OSW y no hay garantía ni derechos de la sala sobre ninguna señal.
