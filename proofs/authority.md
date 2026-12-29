# Prueba · autoridad
promises: OSW-11, OSW-14
method: static + browser + none
checks: OSW-11 approval honest; OSW-14 approval sealed by Pægr

- OSW-11 (static): `approved_by_principal` es `false`, o es `true` con evidencia (`approval`, `approved_by`, `approved_at` o un archivo `approvals/<slug>.json` que verifica) en el manifiesto, y el índice dice lo mismo.
- OSW-14 (static, parcial): `check_osw.py` acepta `approved_by_principal: true` solo si `approvals/<slug>.json` verifica: formato `ae.osw.approval/0.1`, recibo PÆGR con `tier` æ2 y `authority` «principal · human hold», `film` y `manifest_sha256` iguales al manifiesto tal como está (sin las claves de autoridad), palabras no vacías y selladas en el recibo, y `sha256(prev|JSON.stringify(recibo))` igual a `hash`. Un archivo que no verifica, o de una película que no existe, es FAIL. Las películas aprobadas antes de Pægr figuran en `proofs/exemptions.json` con la cita de su aprobación.
- OSW-14 (browser, 2026-12-29): `/paegr/` en Chromium headless: lista de estado, v| 2 s → recibo que verifica con WASM y con el respaldo JS, el archivo descargado pasa `check_osw.py` dentro de `approvals/`, cero pedidos a otros orígenes. Corrida local, todavía no en CI.
- OSW-14 (none): el control de pantalla de solo lectura para agentes y el recibo por paso (`specs/viewport.md`) siguen sin implementar.
- `proofs/status.json` (por película: estado, checks, excepciones, fallas, `approved_by_principal`, `manifest_sha256`) lo genera `check_osw.py --status`; CI falla si está viejo.
