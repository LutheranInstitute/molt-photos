# Prueba · autoridad
promises: OSW-11, OSW-14
method: static + none
checks: OSW-11 approval honest

- OSW-11 (static): `approved_by_principal` es `false`, o es `true` con evidencia (`approval`, `approved_by` o `approved_at`) en el manifiesto, y el índice dice lo mismo.
- OSW-14 (none): el control de pantalla de solo lectura para agentes y el recibo por paso no existen en el código (ver `specs/viewport.md`). No hay prueba porque no hay implementación.
