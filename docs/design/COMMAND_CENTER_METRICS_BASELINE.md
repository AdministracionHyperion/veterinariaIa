# Command center metrics baseline

Fecha: 2026-06-21
Rama: `design/command-center-metrics-cleanup-vethos-20260621`
Base: `design/primitives-foundation-vethos-20260621`

## Alcance focalizado

Archivos medidos:

- `frontend/src/pages/dashboards/CommandCenterShared.tsx`
- `frontend/src/pages/dashboards/*CommandCenter.tsx`
- `frontend/src/features/metricas/MetricsPanel.tsx`

No se modifico frontend antes de esta medicion.

## Estado inicial de git

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

Confirmaciones:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md` es cambio local preexistente y no se stagea.
- `.codex/` sigue untracked y no se stagea.
- No se versiona `__pycache__`.

## Conteos baseline

Comandos equivalentes ejecutados con lista focalizada de archivos:

```powershell
rg -o -e "#[0-9A-Fa-f]{3,8}" -- $files
rg -o -e "style=\{" -- $files
rg -o -e "bg-\[|text-\[|border-\[|shadow-\[|from-\[|to-\[|ring-\[|focus:ring-\[|focus:border-\[" -- $files
rg -o -e "(?:text|bg|border|ring)-(?:slate|amber|red|emerald|blue)-[0-9]{2,3}(?:\/[0-9]{1,3})?" -- $files
rg -o -e "rounded-xl|rounded-2xl|rounded-3xl|rounded-full" -- $files
rg -o -e "metric-tile|ui-metric-tile|premium-card|command-panel|command-hero" -- $files
rg -o -e "rounded-full\s+bg-|rounded-full[^\n]*(?:text-|bg-|border-)" -- $files
```

| Metrica focalizada | Baseline |
| --- | ---: |
| Hex literals TSX | 0 |
| `style={{...}}` | 1 |
| Tailwind visual arbitrario | 115 |
| Colores Tailwind fijos (`slate`, `amber`, `red`, `emerald`, `blue`) | 123 |
| Radios grandes (`rounded-xl/2xl/3xl/full`) | 43 |
| Badges/pills manuales | 12 |
| Uso de clases compartidas visuales | 26 |

## Lectura

La superficie no tiene hex literals directos, pero depende mucho de Tailwind visual fijo y clases arbitrarias. La oportunidad principal es:

- usar `MetricTile` en stats y KPIs;
- centralizar pills/status con `Badge`;
- reemplazar `slate-*`, `amber-*`, `red-*` por tokens/tones;
- reducir duplicacion visual en listas simples con `DataList` cuando no cambie datos ni layout funcional.

## Restricciones activas

- No deploy.
- No push.
- No secretos.
- No escritura en produccion.
- No tocar `docs/GUIA_DESPLIEGUE_PRODUCCION.md`.
- No stagear `.codex/`.
- No tocar clinica, RBAC, roles, rutas, permisos, HC, SOAP, PDF, sharing, auditoria, jobs, smoke multirol, API ni guards.
- No tocar `verify-prod-build.mjs`.
- No tocar `guard-commercial-client-boundaries.mjs`.
- No introducir dependencias.
