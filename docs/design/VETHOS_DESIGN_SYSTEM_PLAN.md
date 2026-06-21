# Vethos design system foundation plan

Fecha: 2026-06-21
Estado: plan documental; sin implementacion funcional

## Objetivo

Crear una base de sistema de diseno para VetIA que permita elevar calidad visual sin cambiar contratos clinicos, RBAC, PDF, jobs, auditoria, smoke ni fronteras API.

## Fuente de verdad propuesta

| Capa | Archivo objetivo | Responsabilidad |
| --- | --- | --- |
| Tokens globales | `frontend/src/index.css` | Color, spacing, radius, shadow, focus, motion |
| Primitivas React | `frontend/src/components/ui/Primitives.tsx` | Componentes base accesibles y tokenizados |
| Patrones de dashboard | `frontend/src/pages/dashboards/CommandCenterShared.tsx` | Heros, modules, stats, action cards |
| Patrones data/form | Nuevo modulo futuro bajo `frontend/src/components/ui/` | Field, table, list, form row, metric tile |
| Reglas documentales | `docs/design/*` | Gate, auditoria, inventario y evidencia |

## Tokens

### Color

Mantener semantica, no nombres por apariencia:

```text
--bg
--bg-subtle
--surface
--surface-2
--surface-elevated
--border
--border-strong
--text
--text-secondary
--muted
--accent
--accent-strong
--accent-soft
--accent-contrast
--success / --success-soft
--warn / --warn-soft
--danger / --danger-soft
--info / --info-soft
--whatsapp / --whatsapp-soft
```

Tokens a evaluar:

```text
--surface-glass
--surface-hover
--text-inverse
--border-accent
--focus-ring-danger
--chart-1 ... --chart-8
--clinical-critical
--clinical-neutral
```

Regla: componentes nuevos no deben introducir hex literals. Excepcion: logos externos oficiales y valores dinamicos documentados.

### Radius

```text
--radius-xs: controles densos
--radius-sm: inputs, botones, select
--radius: cards normales
--radius-lg: panels destacados
--radius-xl: heros/unicos
```

Regla: no usar `rounded-2xl` por defecto en formularios o tablas. Debe mapearse a token o primitiva.

### Spacing

Conservar escala actual:

```text
--space-1: 4px
--space-2: 8px
--space-3: 12px
--space-4: 16px
--space-5: 20px
--space-6: 24px
--space-8: 32px
--space-10: 40px
```

Agregar solo si hay necesidad real:

```text
--space-12: 48px
--space-16: 64px
```

### Motion

```text
--transition-fast: 150ms
--transition-base: 220ms
```

Regla: evitar transformaciones que muevan layout. Respetar `prefers-reduced-motion` si se agregan animaciones nuevas.

### Tipografia

Mantener system stack en la fase foundation. No adoptar Fira Code/Fira Sans sin prueba.

Reglas:

- Body minimo 14px en tablas densas y 16px cuando sea texto principal.
- Labels compactos pueden usar 10-12px si son metadata y hay contraste suficiente.
- No usar letter spacing negativo.
- No escalar font-size con viewport width.

## Componentes a consolidar

### Foundation P1

| Componente | Estado actual | Propuesta |
| --- | --- | --- |
| `Button` | Existe en `Primitives.tsx` | Expandir variantes, icon-only, loading, destructive |
| `Card` | Existe + `premium-card` CSS | Unificar API y evitar `Card` dentro de `premium-card` salvo excepcion |
| `Badge` | Existe, pero hay badges manuales | Centralizar estados y tonos |
| `Skeleton` | Existe | Agregar patterns para list/table/card |
| `EmptyState` | Existe | Usar en rutas sin datos |
| `SectionHeader` | Existe | Usar en panels y listas |
| `MetricTile` | CSS + funciones locales | Crear primitiva React |
| `Field` | Repetido como `inputClass` | Crear input/select/textarea con label/error/help |
| `DataList` | Repetido con `listStyle/itemStyle` | Crear lista responsive |
| `DataTable` | Manual en auditoria/metricas | Crear tabla tokenizada con mobile fallback |
| `Modal/Dialog` | Modal PDF simple | Crear foco, overlay, close y responsive |
| `Popover` | NotificationBell/CommandPalette | Crear primitive accesible |
| `Progress` | Repetido en metricas/consumo | Tokenizar estados |

### No hacer todavia

- No introducir shadcn/radix/motion library sin RFC.
- No migrar todo el frontend en un solo PR.
- No cambiar copy clinico legal sin revision funcional.
- No cambiar flujo PDF ni estados de aprobacion.
- No tocar scripts de smoke/guards.

## Reglas de implementacion

1. Cada componente nuevo debe tener tests si encapsula comportamiento.
2. Cada migracion debe reducir deuda visual medible en su pantalla.
3. No mezclar refactor visual con cambios de datos/API.
4. Mantener compatibilidad con Tailwind existente.
5. Evitar estilos inline en pantallas; permitirlos en primitivas si son tokenizados o dinamicos.
6. No usar `style` para color fijo cuando existe token.
7. Los roles y rutas no se modifican desde tareas visuales.
8. Cada pantalla tocada debe conservar tests existentes o agregar cobertura si el riesgo sube.

## Orden de implementacion recomendado

### Fase 1: primitives foundation

Archivos objetivo:

- `frontend/src/components/ui/Primitives.tsx`
- `frontend/src/index.css`
- Tests nuevos bajo `frontend/src/components/ui/`

Trabajo:

- Agregar `Field`, `SelectField`, `TextAreaField`.
- Agregar `MetricTile`.
- Agregar `DataList` simple.
- Normalizar `Button` loading/icon-only.
- Definir excepciones de `style`.

Riesgo: bajo si no se migra pantalla clinica en el mismo commit.

### Fase 2: command center cleanup

Archivos objetivo:

- `frontend/src/pages/dashboards/CommandCenterShared.tsx`
- `frontend/src/pages/dashboards/*CommandCenter.tsx`
- `frontend/src/features/metricas/MetricsPanel.tsx`

Trabajo:

- Reemplazar `slate-*`, `amber-*`, `red-*` por tokens.
- Crear `MetricTile` compartido.
- Revisar `/metricas` responsive.

Riesgo: medio; visible en demo, pero baja sensibilidad clinica.

### Fase 3: admin/entity surfaces

Archivos objetivo:

- `frontend/src/pages/AdminEntidad.tsx`
- `frontend/src/pages/AdminVeterinaria.tsx`
- `frontend/src/pages/superadmin/*`

Trabajo:

- Migrar forms y data lists.
- Reemplazar `inputStyle/listStyle/itemStyle`.
- Mantener copy de seguridad Wompi/superadmin.

Riesgo: medio; no tocar API ni mutations.

### Fase 4: clinical surfaces

Archivos objetivo:

- `frontend/src/pages/DetallePaciente.tsx`
- `frontend/src/pages/NuevosPaciente.tsx`
- `frontend/src/pages/NuevaConsulta.tsx`
- `frontend/src/features/vacunas/VacunasPanel.tsx`
- `frontend/src/features/consultas/components/*`

Trabajo:

- Solo migracion visual.
- Mantener aprobacion, PDF, SOAP, sharing y ciclos de vida.
- Snapshot/smoke adicional si se toca PDF o acciones clinicas.

Riesgo: alto; requiere commits pequenos y evidencia.

### Fase 5: system states

Archivos objetivo:

- `frontend/src/components/NotificationBell.tsx`
- `frontend/src/components/CommandPalette.tsx`
- `frontend/src/components/PdfPreviewModal.tsx`
- `frontend/src/components/OfflineIndicator.tsx`
- `frontend/src/pages/RouteFallback.tsx`

Trabajo:

- Popover/modal accesible.
- Focus management.
- Responsive overlays.

Riesgo: medio; afecta experiencia global.

## Metricas de salida por fase

Cada fase debe reportar:

```text
hex literals TSX antes/despues
style attrs TSX antes/despues
tailwind arbitrary visual antes/despues
rounded-xl/2xl/3xl antes/despues
lint/typecheck/test/build
screenshots o inspeccion responsive
```

## Proxima tarea recomendada

Prompt sugerido:

```text
Actua como Design Systems Architect senior para VetIA. En la rama actual, implementa solo Fase 1 del plan `docs/design/VETHOS_DESIGN_SYSTEM_PLAN.md`: primitives foundation. No toques logica clinica, RBAC, PDF, jobs, API ni guards. Crea `Field`, `SelectField`, `TextAreaField`, `MetricTile`, `DataList` y mejora `Button` solo si mantiene compatibilidad. Agrega tests focalizados. Ejecuta lint/typecheck/test/build frontend. Documenta deuda reducida y no hagas deploy/push.
```

## Criterio de exito

La foundation estara lista cuando:

- Nuevas primitivas existen y compilan.
- No se rompen tests actuales.
- Al menos una pantalla de bajo riesgo puede migrarse sin inventar estilos nuevos.
- El inventario visual puede medir reduccion en la fase siguiente.
- No hay cambios en clinica/RBAC/PDF/jobs.
