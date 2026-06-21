# Primitives foundation baseline

Fecha: 2026-06-21
Rama: `design/primitives-foundation-vethos-20260621`
Base: `design/uiux-pro-max-foundation-vethos-20260621`

## Objetivo

Registrar la medicion inicial antes de implementar la Fase 1 del plan visual:
`docs/design/VETHOS_DESIGN_SYSTEM_PLAN.md` -> primitives foundation.

No se modifico frontend antes de esta medicion.

## Estado inicial de git

Antes de crear la rama:

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

Confirmaciones:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md` es cambio local preexistente y no se stagea.
- `.codex/` sigue untracked y no se stagea.
- No se versiona `__pycache__`.

## Conteos baseline

Comandos ejecutados:

```powershell
rg -o --glob "*.tsx" -e "#[0-9A-Fa-f]{3,8}" frontend/src
rg -o --glob "*.tsx" -e "style=\{" frontend/src
rg -o --glob "*.tsx" -e "bg-\[|text-\[|border-\[|shadow-\[|from-\[|to-\[|ring-\[|focus:ring-\[|focus:border-\[" frontend/src
rg -o --glob "*.tsx" -e "rounded-2xl|rounded-3xl|rounded-full|rounded-xl" frontend/src
rg -o --glob "*.{tsx,css}" -e "premium-card|command-hero|metric-tile|command-panel" frontend/src
```

| Metrica | Baseline |
| --- | ---: |
| Hex literals en TSX | 205 |
| `style={{...}}` en TSX | 172 |
| Tailwind visual arbitrario en TSX | 663 |
| Radios grandes en TSX | 333 |
| Uso de clases compartidas visuales | 113 |

## Lectura

Esta fase no busca redisenar pantallas consumidoras. Al agregar primitivas nuevas, es posible que los conteos globales suban levemente porque todavia no se migran pantallas. La evidencia posterior debe separar:

- deuda nueva introducida por primitivas,
- deuda existente sin tocar,
- base tecnica creada para reducir deuda en fases siguientes.

## Restricciones activas

- No deploy.
- No push.
- No secretos.
- No escritura en produccion.
- No tocar `docs/GUIA_DESPLIEGUE_PRODUCCION.md`.
- No stagear `.codex/`.
- No tocar clinica, RBAC, HC, PDF, auditoria, jobs, smoke multirol, API ni guards.
- No tocar `verify-prod-build.mjs`.
- No tocar `guard-commercial-client-boundaries.mjs`.
- No cambiar rutas ni permisos.
- No introducir dependencias UI nuevas.
