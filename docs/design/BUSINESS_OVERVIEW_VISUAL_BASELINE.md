# Business Overview Visual Baseline

Fecha: 2026-06-21  
Rama base: `design/role-command-centers-premium-polish-vethos-20260621`  
Rama de trabajo: `design/business-overview-visual-cleanup-vethos-20260621`

## Alcance

Baseline focalizada para migrar `BusinessOverview` a tokens y primitivas compartidas sin tocar logica de suscripcion, Wompi, pagos, consumo, API, RBAC, rutas, permisos, guards ni produccion.

## Archivos localizados

| Archivo | Relacion |
|---|---|
| `frontend/src/features/saas/BusinessOverview.tsx` | Componente visual principal. |
| `frontend/src/features/saas/BusinessOverview.test.tsx` | Tests existentes de render/contrato basico. |
| `frontend/src/features/saas/business.ts` | Helpers de estado, fechas y porcentaje; no se debe tocar para esta fase. |
| `frontend/src/features/saas/api.ts` | Fuente de `miSuscripcion`; no se debe tocar para esta fase. |
| `frontend/src/pages/Suscripcion.tsx` | Consume `BusinessOverview`. |
| `frontend/src/pages/AdminVeterinaria.tsx` | Consume `BusinessOverview`. |
| `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx` | Consume `BusinessOverview` en modo completo. |
| `frontend/src/pages/dashboards/AdminEntidadCommandCenter.tsx` | Consume `BusinessOverview` en modo `compact`. |

## Conteo de deuda visual inicial

Archivo medido: `frontend/src/features/saas/BusinessOverview.tsx`.

| Categoria | Conteo inicial | Evidencia |
|---|---:|---|
| Hex literals TSX | 7 | `#0F6E56` en CTA, icono, barra de progreso. |
| `style={{...}}` | 1 | Width dinamico del progress bar. Se conserva si sigue siendo necesario para porcentaje. |
| Tailwind visual arbitrario | 19 | `border-[color-mix(...)]`, `bg-[#0F6E56]`, etc. |
| Colores Tailwind fijos | 24 | `slate-*`, `red-*`, `amber-*`, `white`, etc. |
| Radios grandes | 6 | `rounded-xl`, `rounded-2xl`, `rounded-full`. |
| Badges/pills manuales | 2 | `rounded-full` usado manualmente en progress. |
| Uso `Badge` | 5 | Presente para estado de cuenta. |
| Uso `MetricTile` | 0 | No usado todavia para plan/ciclo/vigencia/asientos. |
| Uso `DataList` | 0 | No aplica inicialmente. |
| Uso `Button` | 0 | CTA actual es `Link` manual. |
| Uso `premium-card` | 3 | Panel principal, usage panel compact, footer compact. |
| Uso `ui-button` | 0 | CTA actual no usa primitiva/clase compartida. |

## Hallazgos

1. Las cuatro metricas de plan se renderizan con un helper local `dato`, no con `MetricTile`.
2. El CTA `Gestionar suscripcion` duplica estilos manuales y usa hex en modo no compacto.
3. El progress bar mezcla colores hardcodeados (`red`, `amber`, `#0F6E56`) en vez de tokens semanticos.
4. El panel no compacto usa `rounded-2xl`, `slate-*` y `border-slate-*`, visualmente menos integrado con los command centers.
5. El estado visible `Al dia` ya usa `Badge`; debe conservarse.
6. La alerta de consumo alto/bloqueado es funcionalmente correcta, pero visualmente usa clases manuales de color.

## Criterio de aceptacion para la migracion

- Mantener datos y llamadas API intactas: `miSuscripcion`, `obtenerConsumo`, `consumoPorcentaje`, `estadoCuentaVisual`, `formatBusinessDate`.
- Mantener visible plan actual, ciclo, vigencia, asientos, consumo del periodo, porcentaje, estado y CTA cuando aplica.
- Reducir deuda visual sin alterar reglas de seats, pagos, Wompi, planes ni consumo.
- No actualizar baseline visual si aparece overflow, fecha partida, texto ilegible o perdida de estado.

## Estado git al baseline

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
?? docs/design/BUSINESS_OVERVIEW_VISUAL_BASELINE.md
```
