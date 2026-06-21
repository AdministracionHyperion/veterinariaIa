# Primitives foundation evidence

Fecha: 2026-06-21
Rama: `design/primitives-foundation-vethos-20260621`
Base: `design/uiux-pro-max-foundation-vethos-20260621`

## Resumen ejecutivo

Se implemento un foundation tecnico de primitivas UI accesibles para VetIA sin redisenar pantallas completas. La fase crea componentes reutilizables para migraciones visuales posteriores y mantiene compatibilidad con consumidores existentes.

No se tocaron rutas, permisos, API, guards, logica clinica, RBAC, HC, PDF, auditoria, jobs ni smoke multirol.

## Commits locales

```text
73df8eb docs(design): record primitives foundation baseline
4bb58df feat(design): add accessible ui primitives foundation
```

Este documento se commitea como:

```text
docs(design): record primitives foundation evidence
```

## Archivos tocados

```text
A docs/design/PRIMITIVES_FOUNDATION_BASELINE.md
A docs/design/PRIMITIVES_FOUNDATION_EVIDENCE.md
A frontend/src/components/ui/Primitives.test.tsx
M frontend/src/components/ui/Primitives.tsx
M frontend/src/index.css
```

Exclusiones respetadas:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md` no se stageo ni se edito.
- `.codex/` no se stageo.
- `__pycache__` no se versiono.
- `verify-prod-build.mjs` no se toco.
- `guard-commercial-client-boundaries.mjs` no se toco.

## Primitivas creadas o mejoradas

### Tokens CSS

Se agregaron tokens semanticos minimos en `frontend/src/index.css`:

- `--surface-hover`
- `--surface-disabled`
- `--border-accent`
- `--placeholder`
- `--focus-ring-danger`

Se agregaron tambien equivalentes para dark theme sin cambiar la estetica global ni reemplazar la paleta existente.

### Button

Mejoras:

- Mantiene `variant`, `size`, `fullWidth`, `style`, `className` y props nativas.
- Agrega alias `destructive` hacia `danger`.
- Agrega `loading`, `loadingLabel`, `iconOnly`.
- `loading` deshabilita el boton y expone `aria-busy`.
- `iconOnly` exige `aria-label` en runtime.
- Los estilos base pasan a clases tokenizadas `ui-button`.

### Field / SelectField / TextAreaField

Nuevas primitivas con:

- Label real asociado por `htmlFor`.
- `helpText`.
- `errorText`.
- `requiredIndicator` visual sin contaminar el label accesible.
- `id` estable via prop o `React.useId`.
- `aria-invalid`.
- `aria-describedby` combinando help/error y valores externos.
- Clases tokenizadas `ui-field` / `ui-control`.

### MetricTile

Nueva primitiva para metricas:

- `label`, `value`, `helper`.
- `icon` opcional.
- `tone` opcional.
- `status` opcional via `Badge`.
- `loading` simple via `Skeleton`.
- Reusa `metric-tile` y agrega `ui-metric-tile`.

### DataList

Nueva primitiva para listas responsivas:

- Items con `title`, `subtitle`, `metadata`, `actions`, `leading`.
- Estado `loading`.
- Estado empty via `EmptyState`.
- Sin logica de negocio.

### Revisados sin reescritura

- `Card`
- `Badge`
- `Skeleton`
- `EmptyState`
- `SectionHeader`

Se conservaron para no romper compatibilidad.

## Tests agregados

Archivo:

```text
frontend/src/components/ui/Primitives.test.tsx
```

Cobertura nueva:

- `Field` asocia label, help y error con el input.
- `Field` marca `aria-invalid` cuando hay error.
- `SelectField` asocia label/control.
- `TextAreaField` asocia label/error.
- `Button` loading queda disabled y conserva nombre accesible.
- `Button iconOnly` respeta/exige `aria-label`.
- `MetricTile` renderiza label/value/helper/status sin colores inline hardcodeados.
- `DataList` renderiza items, loading y empty.

Resultado suite frontend completa:

```text
82 test files passed
361 tests passed
```

## Metricas visuales antes/despues

| Metrica | Antes | Despues | Delta |
| --- | ---: | ---: | ---: |
| Hex literals en TSX | 205 | 205 | 0 |
| `style={{...}}` en TSX | 172 | 172 | 0 |
| Tailwind visual arbitrario en TSX | 663 | 663 | 0 |
| Radios grandes en TSX | 333 | 333 | 0 |
| Uso de clases compartidas visuales | 113 | 128 | +15 |

Lectura:

- No se agrego deuda TSX de hex, inline styles, Tailwind arbitrario ni radios grandes.
- El aumento de clases compartidas viene de la nueva foundation `MetricTile` y clases `ui-metric-tile`, medido por regex de substring `metric-tile`.
- La fase crea capacidad tecnica; la reduccion de deuda empieza cuando se migren pantallas consumidoras.

## Comandos ejecutados

Preparacion:

```bash
git status --short
git branch --show-current
git log --oneline -10
git checkout -b design/primitives-foundation-vethos-20260621
```

Medicion inicial y posterior:

```powershell
rg -o --glob "*.tsx" -e "#[0-9A-Fa-f]{3,8}" frontend/src
rg -o --glob "*.tsx" -e "style=\{" frontend/src
rg -o --glob "*.tsx" -e "bg-\[|text-\[|border-\[|shadow-\[|from-\[|to-\[|ring-\[|focus:ring-\[|focus:border-\[" frontend/src
rg -o --glob "*.tsx" -e "rounded-2xl|rounded-3xl|rounded-full|rounded-xl" frontend/src
rg -o --glob "*.{tsx,css}" -e "premium-card|command-hero|metric-tile|command-panel" frontend/src
```

Validacion focalizada:

```bash
npm run typecheck --prefix frontend
npm run test:run --prefix frontend -- Primitives
npm run lint --prefix frontend
```

Validacion final frontend:

```bash
npm run guard:commercial-client-boundaries --prefix frontend
npm run lint --prefix frontend
npm run typecheck --prefix frontend
npm run test:run --prefix frontend
npm run build --prefix frontend
```

Validacion final API:

```bash
npm run typecheck --prefix api
npm run lint --prefix api
npm run build --prefix api
npm run test:unit --prefix api
```

## Resultados de validacion

| Comando | Resultado |
| --- | --- |
| `npm run guard:commercial-client-boundaries --prefix frontend` | OK, 24 imports allowlist |
| `npm run lint --prefix frontend` | OK con 3 warnings preexistentes en `SuperAdmin.tsx` |
| `npm run typecheck --prefix frontend` | OK |
| `npm run test:run --prefix frontend` | OK, 82 files, 361 tests |
| `npm run build --prefix frontend` | OK, `verify-prod-build` OK live |
| `npm run typecheck --prefix api` | OK |
| `npm run lint --prefix api` | OK con 4 warnings preexistentes |
| `npm run build --prefix api` | OK |
| `npm run test:unit --prefix api` | OK, 44 suites, 473 tests |

Build frontend:

```text
[verify-prod-build] OK (live) - Firebase project is vethosia-production.
Warning: chunk principal > 500 kB.
```

Perfil de build:

- `VITE_API_BASE_URL=https://vetia-api-cwepwj6irq-uc.a.run.app`
- Flags API live en `true`
- `VITE_USE_FIREBASE_EMULATORS=false`
- Firebase public IDs requeridos por `verify-prod-build`
- Web API key sintetica con formato valido para el regex del gate, no clave real versionada

## Deuda no tocada

- Pantallas consumidoras no fueron migradas.
- `AdminEntidad.tsx`, `DetallePaciente.tsx`, `VacunasPanel.tsx`, `NuevaConsulta.tsx` y `NuevosPaciente.tsx` siguen como hotspots.
- `NotificationBell`, `CommandPalette` y `PdfPreviewModal` siguen con deuda de system states.
- Warnings lint existentes no se corrigen en esta fase para no mezclar scope.
- Chunk principal grande queda como P2 de code splitting.

## Riesgos residuales

| Riesgo | Severidad | Estado |
| --- | --- | --- |
| Nuevas primitivas aun no migradas en pantallas | P1 | Esperado para fase foundation |
| Conteo de clases compartidas sube por `MetricTile` | P2 | Documentado; no es deuda funcional |
| `Button iconOnly` lanza error si se usa sin `aria-label` | P1 preventivo | Intencional para accesibilidad |
| CSS foundation aumenta bundle CSS | P2 | Build OK; revisar cuando se migren pantallas |
| Warnings lint preexistentes | P2 | Fuera de scope |

## Git status antes de evidencia

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```

## Proxima fase recomendada

Migrar una superficie de bajo riesgo usando estas primitivas:

1. `frontend/src/pages/dashboards/CommandCenterShared.tsx`
2. `frontend/src/features/metricas/MetricsPanel.tsx`

Objetivo de la siguiente fase: reducir deuda medible sin tocar clinica/RBAC/PDF/jobs/API/guards.
