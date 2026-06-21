# Role command centers baseline

Fecha: 2026-06-21
Rama: `design/role-command-centers-cleanup-vethos-20260621`
Base: `design/command-center-metrics-cleanup-vethos-20260621`

## Preparacion

Comandos iniciales ejecutados:

```text
git status --short
git branch --show-current
git log --oneline -10
```

Estado inicial confirmado:

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

Confirmaciones:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md` es cambio local preexistente y no se stagea.
- `.codex/` sigue untracked y no se stagea.
- No se versiona `__pycache__`.
- No se hizo deploy, push, escritura en produccion ni manejo de secretos.

## Gobernanza UI

Se consulto `ui-ux-pro-max` para el perfil `healthcare SaaS clinical command center dashboard accessible`. La lectura aplicable para esta fase es: SaaS clinico accesible, alto contraste, navegacion por teclado, lucide/icons consistentes, evitar neon, gradientes AI genericos, glassmorphism decorativo y motion pesado.

## Alcance medido

- `frontend/src/pages/dashboards/VeterinarioCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminEntidadCommandCenter.tsx`
- `frontend/src/pages/dashboards/SuperAdminCommandCenter.tsx`

## Regex usadas

```powershell
#[0-9A-Fa-f]{3,8}
style=\{\{
bg-\[|text-\[|border-\[|shadow-\[|from-\[|to-\[|ring-\[|focus:ring-\[|focus:border-\[
(?:text|bg|border|ring)-(?:slate|amber|red|emerald|blue|green|zinc|gray)-[0-9]{2,3}(?:/[0-9]{1,3})?
rounded-xl|rounded-2xl|rounded-3xl|rounded-full
rounded-full\s+bg-|rounded-full[^\n]*(?:text-|bg-|border-)
\bBadge\b|\bMetricTile\b|\bDataList\b|ui-button|premium-card|command-panel|command-hero
```

## Conteos baseline por archivo

| Archivo | Hex | `style={{...}}` | Arbitrario | Colores fijos | Radios grandes | Pills manuales | Primitivas/shared |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `frontend/src/pages/dashboards/VeterinarioCommandCenter.tsx` | 0 | 0 | 9 | 19 | 6 | 2 | 0 |
| `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx` | 0 | 0 | 29 | 23 | 10 | 1 | 1 |
| `frontend/src/pages/dashboards/AdminEntidadCommandCenter.tsx` | 0 | 0 | 19 | 18 | 7 | 3 | 1 |
| `frontend/src/pages/dashboards/SuperAdminCommandCenter.tsx` | 0 | 0 | 3 | 12 | 2 | 0 | 4 |

## Lectura inicial

- La deuda visual restante esta concentrada en wrappers especificos por rol, no en el shared base.
- `AdminVeterinariaCommandCenter.tsx` concentra mas deuda por tarjetas operativas y accesos clinicos.
- `AdminEntidadCommandCenter.tsx` concentra pills manuales y tarjetas de modulo/sede.
- `VeterinarioCommandCenter.tsx` conserva listas clinicas compactas con colores fijos.
- `SuperAdminCommandCenter.tsx` ya usa `StatStrip`, pero mantiene alertas/tarjetas manuales que pueden migrar a tokens/primitivas sin tocar acciones.

## Restricciones activas

- No tocar clinica, RBAC, roles, rutas, permisos ni `roleNavigation`.
- No tocar HC, SOAP, PDF, sharing, auditoria, jobs, smoke multirol ni API.
- No tocar `verify-prod-build.mjs` ni `guard-commercial-client-boundaries.mjs`.
- No introducir dependencias.
- No cambiar endpoints, llamadas API ni datos visibles por rol.
