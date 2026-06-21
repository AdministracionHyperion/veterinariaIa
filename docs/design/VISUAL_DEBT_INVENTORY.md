# Visual debt inventory

Fecha: 2026-06-21
Alcance: `frontend/src`
Tipo: inventario informativo; no bloquea CI.

## Metodo

Comandos ejecutados para inventario:

```powershell
rg -o --glob "*.tsx" -e "#[0-9A-Fa-f]{3,8}" frontend/src
rg -o --glob "*.tsx" -e "style=\{" frontend/src
rg -o --glob "*.{tsx,css}" -e "linear-gradient|radial-gradient|bg-gradient" frontend/src
rg -o --glob "*.tsx" -e "bg-\[|text-\[|border-\[|shadow-\[|from-\[|to-\[|ring-\[|focus:ring-\[|focus:border-\[" frontend/src
rg -o --glob "*.tsx" -e "rounded-2xl|rounded-3xl|rounded-full|rounded-xl" frontend/src
rg -o --glob "*.{tsx,css}" -e "premium-card|command-hero|metric-tile|command-panel" frontend/src
```

## Totales

| Patron | Total | Lectura |
| --- | ---: | --- |
| Hex literals en TSX | 205 | Deuda alta; `#0F6E56` concentra 176 ocurrencias |
| `style={{...}}` en TSX | 172 | Parcialmente aceptable en primitivas, riesgoso en pantallas |
| Gradientes CSS/Tailwind | 38 | Aceptable en tokens/hero, revisar repeticion |
| Tailwind visual arbitrario | 663 | Deuda alta de consistencia |
| Radios grandes (`rounded-xl/2xl/3xl/full`) | 333 | Visual demasiado redondeado si no se normaliza |
| Clases compartidas visuales | 113 | Base positiva: `premium-card`, `command-hero`, `metric-tile` ya existen |

## Hex literals

Top literals en TSX:

| Literal | Ocurrencias | Accion |
| --- | ---: | --- |
| `#0F6E56` | 176 | Reemplazar gradualmente por `var(--accent)` o token semantico |
| `#0c5945` | 10 | Reemplazar por `var(--accent-strong)` |
| `#64748b` | 4 | Reemplazar por `var(--muted)` |
| `#334155` | 2 | Reemplazar por `var(--text-secondary)` |
| `#185FA5` | 2 | Crear token si sigue siendo marca/estado |
| Colores Google SVG | 4 | Excepcion permitida si queda encapsulada como logo externo |

## Hotspots por patron visual

Ranking combinado de hex, rgba, gradientes, inline styles, valores arbitrarios y radios:

| Archivo | Hits | Riesgo | Accion recomendada |
| --- | ---: | --- | --- |
| `frontend/src/index.css` | 119 | Medio | Es fuente de tokens; separar tokens de utilidades decorativas |
| `frontend/src/pages/AdminEntidad.tsx` | 48 | Alto | Migrar tabs, formularios, listados y cards a primitivas |
| `frontend/src/components/ui/Primitives.tsx` | 44 | Medio | Aceptable si se mantiene tokenizado; revisar inline styles publicos |
| `frontend/src/pages/DetallePaciente.tsx` | 41 | Alto | Pantalla clinica critica; migracion P1 antes de demo clinica |
| `frontend/src/features/vacunas/VacunasPanel.tsx` | 37 | Alto | Inline styles y forms; migrar sin tocar ciclo de vida |
| `frontend/src/pages/Login.tsx` | 26 | Medio | Revisar mobile, iconos y mensajes de entorno |
| `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx` | 26 | Medio | Reemplazar slate/hardcoded por tokens |
| `frontend/src/pages/NuevaConsulta.tsx` | 24 | Alto | Flujo clinico critico; migracion gradual |
| `frontend/src/pages/NuevosPaciente.tsx` | 21 | Alto | Forms legacy con hex |
| `frontend/src/pages/Brigadas.tsx` | 20 | Medio | Visual fuerte, pero con input classes propias |

## Inline styles

Top archivos por `style={{...}}`:

| Archivo | Hits | Lectura |
| --- | ---: | --- |
| `frontend/src/components/ui/Primitives.tsx` | 36 | Aceptable como encapsulacion de tokens, pero conviene reducir API de estilos |
| `frontend/src/features/vacunas/VacunasPanel.tsx` | 34 | Deuda P1 |
| `frontend/src/components/NotificationBell.tsx` | 15 | Popover debe migrar a primitiva |
| `frontend/src/pages/superadmin/EntidadesPanel.tsx` | 12 | Usa helpers compartidos de superadmin, pero todavia inline |
| `frontend/src/pages/superadmin/VeterinariasPanel.tsx` | 11 | Igual que entidades |
| `frontend/src/pages/superadmin/PlanesPanel.tsx` | 8 | Form/list legacy |
| `frontend/src/components/CommandPalette.tsx` | 6 | Necesita componente accesible y tokenizado |
| `frontend/src/components/PdfPreviewModal.tsx` | 6 | Revisar focus trap, overlay y responsive |

## Tailwind arbitrario

Top archivos por clases visuales arbitrarias (`text-[...]`, `bg-[...]`, `shadow-[...]`, etc.):

| Archivo | Hits | Accion |
| --- | ---: | --- |
| `AdminEntidad.tsx` | 35 | Extraer tokens/componentes |
| `DetallePaciente.tsx` | 28 | Prioridad clinica |
| `Login.tsx` | 22 | Normalizar hero/form |
| `AdminVeterinariaCommandCenter.tsx` | 21 | Tokenizar command cards |
| `CommandCenterShared.tsx` | 20 | Mejorar fuente compartida para reducir deuda aguas abajo |
| `NuevaConsulta.tsx` | 19 | Migracion controlada |
| `NuevosPaciente.tsx` | 18 | Migracion controlada |
| `Pacientes.tsx` | 17 | Normalizar listados |
| `PanelMedicamentos.tsx` | 17 | Mantener clinico, tokenizar tabla |
| `ConfiguracionPanel.tsx` | 17 | Tokenizar subpaneles |

## Radios y cards

Se detectan 333 ocurrencias de radios grandes. Esto no es automaticamente malo, pero VetIA debe evitar que todo sea `rounded-2xl`.

Regla propuesta:

- `--radius-xs` para inputs densos y table controls.
- `--radius-sm` para botones/campos.
- `--radius` para cards normales.
- `--radius-lg` solo para heros/panels principales.
- `rounded-full` solo para avatar, pills, badges y indicadores.

Top archivos por `rounded-2xl/rounded-3xl`:

| Archivo | Hits | Accion |
| --- | ---: | --- |
| `AdminEntidad.tsx` | 18 | Reducir radios en formularios/listas |
| `AdminVeterinariaCommandCenter.tsx` | 9 | Normalizar metric cards |
| `DetallePaciente.tsx` | 8 | Revisar densidad clinica |
| `Brigadas.tsx` | 8 | Revisar formularios |
| `MetricsPanel.tsx` | 7 | Normalizar metric tile |

## Formularios, tablas, cards y badges duplicados

Hallazgos:

- `inputClass` se repite en `Agenda.tsx`, `AdminEntidad.tsx`, `Brigadas.tsx`, `Login.tsx`, `Vacunas.tsx`.
- `inputStyle`, `listStyle`, `itemStyle`, `lineStyle` viven en `pages/superadmin/utils.ts`, pero no son primitivas globales.
- `VacunasPanel.tsx` tiene su propio `inputStyle` y listas inline.
- `CommandCenterShared.tsx` ya concentra parte del sistema, pero todavia usa `slate-*`, `amber-*` y clases arbitrarias.
- `Badge` existe en `Primitives.tsx`, pero tambien hay badges manuales con `rounded-full bg-slate-100`, `bg-amber-50`, etc.
- `Card` existe, pero convive con `premium-card`, `metric-tile`, `command-panel`, `Card` + `premium-card` simultaneo y cards manuales.

## Responsive inventory

Top archivos por patrones responsive (`sm:`, `md:`, `lg:`, `xl:`, `overflow-x`, `min-w`, `max-w`, `grid-cols`):

| Archivo | Hits | Lectura |
| --- | ---: | --- |
| `AdminEntidad.tsx` | 24 | Pantalla compleja; necesita responsive QA |
| `CommandCenterShared.tsx` | 14 | Punto positivo: centraliza responsive de dashboards |
| `Navbar.tsx` | 13 | Debe verificarse en mobile |
| `Brigadas.tsx` | 13 | Pantalla densa |
| `AdminVeterinaria.tsx` | 12 | Panel con varias secciones |
| `Pacientes.tsx` | 11 | Listados/cards |

## Priorizacion

### P0

No hay P0 visual actual documentado. P0 solo aparece si una migracion futura toca seguridad, RBAC, HC, PDF, jobs, secretos, prod o rompe build.

### P1 antes de demo

1. Extraer `Field`, `Select`, `TextArea`, `FormRow`, `DataList`, `DataTable`, `Panel`, `MetricTile`.
2. Migrar `CommandCenterShared.tsx` para reducir deuda en todos los dashboards.
3. Migrar `/metricas` porque es visible en demo y no toca logica clinica sensible.
4. Migrar `/entidad` por ser el hotspot principal.
5. Migrar `VacunasPanel` y pantallas clinicas con commits pequenos.
6. Revisar `NotificationBell`, `CommandPalette`, `PdfPreviewModal` como estados de sistema.

### P2 posterior

- Retirar assets default si no se usan.
- Dark mode completo.
- Fuente de marca.
- Graficos y data viz.
- Motion polish.

## Regla de medicion futura

Cada cambio visual debe reportar:

```text
hex literals TSX antes/despues
style attrs TSX antes/despues
tailwind arbitrary visual antes/despues
rounded-xl/2xl/3xl antes/despues
shared visual class usage antes/despues
```

El objetivo inicial no es cero absoluto. El objetivo es que cada fase reduzca deuda en su superficie sin crear deuda nueva.
