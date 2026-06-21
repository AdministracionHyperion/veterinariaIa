# Command center metrics cleanup evidence

Fecha: 2026-06-21
Rama: `design/command-center-metrics-cleanup-vethos-20260621`
Base: `design/primitives-foundation-vethos-20260621`

## Resumen ejecutivo

Se implemento la primera migracion visual de bajo riesgo sobre command centers y `/metricas` usando primitivas ya existentes. El cambio reduce deuda medible sin tocar datos, roles, rutas, permisos, API, clinical flows, PDF, jobs ni guards.

No hubo deploy, push, secretos ni escrituras en produccion.

## Commits locales

- `87d1974 docs(design): record command center metrics baseline`
- `6080f81 refactor(design): tokenise shared command center patterns`
- `d8a2d7f refactor(design): migrate metrics panel to primitives`
- Este documento se registra con `docs(design): record command center metrics cleanup evidence`

## Archivos tocados

- `docs/design/COMMAND_CENTER_METRICS_BASELINE.md`
- `frontend/src/pages/dashboards/CommandCenterShared.tsx`
- `frontend/src/features/metricas/MetricsPanel.tsx`
- `docs/design/COMMAND_CENTER_METRICS_EVIDENCE.md`

No se editaron directamente `frontend/src/pages/dashboards/*CommandCenter.tsx` por rol. El impacto en esos dashboards entra solo por `CommandCenterShared.tsx`.

## Conteos focalizados

Alcance medido:

- `frontend/src/pages/dashboards/CommandCenterShared.tsx`
- `frontend/src/pages/dashboards/*CommandCenter.tsx`
- `frontend/src/features/metricas/MetricsPanel.tsx`

| Metrica focalizada | Antes | Despues | Delta |
| --- | ---: | ---: | ---: |
| Hex literals TSX | 0 | 0 | 0 |
| `style={{...}}` | 1 | 1 | 0 |
| Tailwind visual arbitrario | 115 | 108 | -7 |
| Colores Tailwind fijos (`slate`, `amber`, `red`, `emerald`, `blue`) | 123 | 72 | -51 |
| Radios grandes (`rounded-xl/2xl/3xl/full`) | 43 | 30 | -13 |
| Badges/pills manuales | 12 | 8 | -4 |
| Uso de clases compartidas visuales | 26 | 27 | +1 |

El aumento de clases compartidas es esperado: hay mas uso de primitives/shared visual APIs y menos clases locales manuales.

## Deuda reducida

- `CommandCenterShared.tsx`: `StatStrip` migro a `MetricTile`.
- `CommandCenterShared.tsx`: badges/status repetidos migraron a `Badge`.
- `CommandCenterShared.tsx`: link primario migro a `ui-button`.
- `CommandCenterShared.tsx`: textos y superficies fallback migraron a tokens.
- `MetricsPanel.tsx`: loading y KPIs migraron a `MetricTile`.
- `MetricsPanel.tsx`: listas simples migraron a `DataList`.
- `MetricsPanel.tsx`: colores de progreso/alerta y textos migraron a tokens semanticos.

## Deuda no reducida

- Persisten tarjetas y pills manuales en command centers especificos por rol (`AdminVeterinaria`, `AdminEntidad`, `Veterinario`, `SuperAdmin`). Se dejaron fuera porque la fase pidio tocarlos solo si era estrictamente necesario.
- Persiste `style={{ width: ... }}` en la barra de progreso de consumo IA. Es estado dinamico accesible via `role="progressbar"` y no conviene reemplazarlo por clases generadas.
- Persisten clases arbitrarias basadas en tokens (`text-[var(...)]`, `border-[color-mix(...)]`). Son deuda menor frente a colores fijos, pero el siguiente paso debe empujarlas hacia primitives/CSS.

## Deuda nueva

No se introdujeron dependencias, hex literals, llamadas API nuevas, cambios de routing ni cambios de negocio. No se detecto deuda funcional nueva.

## Responsive

Revision por codigo:

- Se preservaron grids responsive existentes (`sm`, `xl`, `2xl`).
- `MetricTile` mantiene dimensiones estables para KPIs/loading.
- `DataList` conserva `min-w-0` en contenido y acciones separadas, reduciendo riesgo de overflow horizontal.
- No se ejecuto screenshot local autenticado porque la fase no requirio levantar sesion ni modificar fixtures de auth.

## Pruebas focalizadas

- `npm run test:run --prefix frontend -- MetricsPanel`: OK, 1 file / 1 test.
- `npm run test:run --prefix frontend -- Dashboard`: OK, 5 files / 11 tests.
- `npm run test:run --prefix frontend -- CommandCenter`: OK, 4 files / 6 tests.
- `npm run typecheck --prefix frontend`: OK.

No se agregaron tests nuevos porque no cambio contrato de datos, labels principales, rutas, permisos ni endpoints. Las suites existentes cubren render de los paneles tocados.

## Validacion final

Frontend:

- `npm run guard:commercial-client-boundaries --prefix frontend`: OK.
- `npm run lint --prefix frontend`: OK con 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`.
- `npm run typecheck --prefix frontend`: OK.
- `npm run test:run --prefix frontend`: OK, 82 files / 361 tests.
- `npm run build --prefix frontend` con perfil live controlado seguro: OK. `verify-prod-build` OK. Warning residual: chunk `index-*.js` mayor a 500 kB.

API:

- `npm run lint --prefix api`: OK con 4 warnings preexistentes en SaaS/Tenant.
- `npm run typecheck --prefix api`: OK.
- `npm run build --prefix api`: OK.
- `npm run test:unit --prefix api`: OK, 44 suites / 473 tests.

## Riesgos residuales

- La deuda visual restante esta concentrada en command centers especificos por rol; requiere una segunda fase con cambios directos por archivo.
- El bundle principal frontend sigue por encima de 500 kB minificado; no fue objetivo de esta fase.
- No hubo verificacion visual con screenshot autenticado, solo revision por codigo y pruebas/build.

## Siguiente fase recomendada

Migrar tarjetas/listas/pills especificas de `AdminVeterinariaCommandCenter.tsx`, `AdminEntidadCommandCenter.tsx`, `VeterinarioCommandCenter.tsx` y `SuperAdminCommandCenter.tsx` a primitives o a nuevos wrappers compartidos, manteniendo un commit por rol y conteos por archivo.

## Git status final registrado

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

Confirmacion: ambos elementos son preexistentes/no versionados en esta tarea y no fueron stageados.
