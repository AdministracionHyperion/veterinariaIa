# Role command centers cleanup evidence

Fecha: 2026-06-21
Rama: `design/role-command-centers-cleanup-vethos-20260621`
Base: `design/command-center-metrics-cleanup-vethos-20260621`

## Resumen ejecutivo

Se ejecuto la segunda fase visual de bajo riesgo sobre los command centers por rol. La migracion llevo tarjetas, listas, pills, metricas y wrappers especificos hacia `Badge`, `MetricTile`, `DataList`, `ui-button`, `premium-card` y `ui-metric-tile-icon`.

No se cambiaron datos visibles por rol, rutas, permisos, RBAC, API, endpoints, flujos clinicos, PDF, jobs ni guards. No hubo deploy, push, secretos ni escrituras en produccion.

## Commits locales

- `86bffbd docs(design): record role command centers baseline`
- `03d998b refactor(design): clean veterinarian command center`
- `c6d0230 refactor(design): clean clinic admin command center`
- `5f632a5 refactor(design): clean entity admin command center`
- `fe76200 refactor(design): clean superadmin command center`
- Este documento se registra con `docs(design): record role command centers cleanup evidence`

## Archivos tocados

- `docs/design/ROLE_COMMAND_CENTERS_BASELINE.md`
- `docs/design/ROLE_COMMAND_CENTERS_EVIDENCE.md`
- `frontend/src/pages/dashboards/VeterinarioCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminEntidadCommandCenter.tsx`
- `frontend/src/pages/dashboards/SuperAdminCommandCenter.tsx`

No se modifico `frontend/src/pages/dashboards/CommandCenterShared.tsx`; no hizo falta crear wrapper nuevo.

## Conteos antes/despues por archivo

| Archivo | Hex | `style={{...}}` | Arbitrario | Colores fijos | Radios grandes | Pills manuales | Primitivas/shared |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `VeterinarioCommandCenter.tsx` | 0 -> 0 | 0 -> 0 | 9 -> 8 | 19 -> 0 | 6 -> 0 | 2 -> 0 | 0 -> 9 |
| `AdminVeterinariaCommandCenter.tsx` | 0 -> 0 | 0 -> 0 | 29 -> 34 | 23 -> 0 | 10 -> 0 | 1 -> 0 | 1 -> 15 |
| `AdminEntidadCommandCenter.tsx` | 0 -> 0 | 0 -> 0 | 19 -> 18 | 18 -> 0 | 7 -> 0 | 3 -> 0 | 1 -> 14 |
| `SuperAdminCommandCenter.tsx` | 0 -> 0 | 0 -> 0 | 3 -> 6 | 12 -> 0 | 2 -> 0 | 0 -> 0 | 4 -> 10 |

Lectura: la deuda de colores Tailwind fijos, radios grandes y pills manuales bajo a cero en los cuatro archivos. El conteo arbitrario sube en Admin Veterinaria y SuperAdmin por reemplazos tokenizados (`text-[var(...)]`) y uso explicito de primitives; no se agregaron hex, inline styles ni dependencias.

## Deuda reducida

- Veterinario:
  - pills documentales migradas a `ui-button`.
  - estado de consulta migrado a `Badge`.
  - agenda/pacientes recientes migrados a `DataList`.
  - consumo SOAP migrado a `MetricTile`.

- Admin Veterinaria:
  - stats compactos migrados a `MetricTile`.
  - badges de modulo migrados a `Badge`.
  - filas, shortcuts, priorities y signal cards normalizados con `premium-card`, `premium-card-hover` y `ui-metric-tile-icon`.

- Admin Entidad:
  - sedes y consumo por sede migrado a `DataList`.
  - vacunas vencidas, conteo de rutas y estados de modulo migrados a `Badge`.
  - cards de modulo normalizadas con `premium-card` y tokens.

- SuperAdmin:
  - estados de plataforma migrados a `DataList` y `Badge`.
  - sistema interno normalizado con `premium-card` y `ui-metric-tile-icon`.

## Deuda nueva

No se introdujeron rutas, endpoints, queries, dependencias, roles ni acciones nuevas. La unica deuda residual nueva aparente es numerica: mas clases arbitrarias tokenizadas en Admin Veterinaria y SuperAdmin. Se acepta como tradeoff de fase porque elimina colores fijos y mantiene tokens sin crear CSS global fuera del alcance.

## Primitivas usadas

- `Badge`
- `MetricTile`
- `DataList`
- `ui-button`
- `premium-card`
- `premium-card-hover`
- `ui-metric-tile-icon`

## Tests focalizados

- `npm run test:run --prefix frontend -- VeterinarioCommandCenter`: OK, 1 file / 3 tests.
- `npm run test:run --prefix frontend -- AdminVeterinariaCommandCenter`: OK, 1 file / 1 test.
- `npm run test:run --prefix frontend -- AdminEntidadCommandCenter`: OK, 1 file / 1 test.
- `npm run test:run --prefix frontend -- SuperAdminCommandCenter`: OK, 1 file / 1 test.
- `npm run test:run --prefix frontend -- Dashboard`: OK, 5 files / 11 tests.
- `npm run typecheck --prefix frontend`: OK.

No se agregaron tests nuevos porque no cambiaron rutas, permisos, datos visibles, llamadas API ni textos funcionales principales; los tests existentes cubren render y routing de los command centers.

## Validacion final

Frontend:

- `npm run guard:commercial-client-boundaries --prefix frontend`: OK.
- `npm run lint --prefix frontend`: OK con 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`.
- `npm run typecheck --prefix frontend`: OK.
- `npm run test:run --prefix frontend`: OK, 82 files / 361 tests.
- `npm run build --prefix frontend` con perfil live controlado seguro: OK. `verify-prod-build` OK. Warning residual: chunk `index-*.js` mayor a 500 kB.

API:

- `npm run typecheck --prefix api`: OK.
- `npm run lint --prefix api`: OK con 4 warnings preexistentes en SaaS/Tenant.
- `npm run build --prefix api`: OK.
- `npm run test:unit --prefix api`: OK, 44 suites / 473 tests.

## Evidencia visual

No se capturaron screenshots autenticados. Causa exacta: estos command centers dependen de contexto autenticado de `Dashboard`, `/v1/me`, Firebase/Auth y RBAC; no existe una ruta local publica/storybook/harness de fixtures para abrir los cuatro roles sin login ni emuladores. Crear ese harness seria codigo adicional fuera del alcance de esta fase. La verificacion visual queda limitada a revision por codigo, tests de render por rol y build final.

## Riesgos residuales

- Las clases arbitrarias tokenizadas siguen presentes; el siguiente paso debe mover patrones repetidos a CSS/primitives si se quiere bajar ese conteo sin volver a colores fijos.
- No hubo inspeccion visual real en navegador para 375/768/1440 por falta de harness autenticado local.
- El bundle frontend mantiene warning de chunk mayor a 500 kB.

## Siguiente fase recomendada

Crear un harness visual local/test-only o stories internas para renderizar los cuatro command centers con fixtures por rol y poder capturar screenshots 375/768/1440 sin produccion. Despues, migrar patrones tokenizados repetidos (`text-[var(...)]`, tone maps) a clases CSS del design system para reducir deuda arbitraria sin perder semantica.

## Git status final registrado

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

Confirmacion: ambos elementos son preexistentes/no versionados en esta tarea y no fueron stageados.
