# Vethos visual audit

Fecha: 2026-06-21
Tipo: auditoria por codigo, sin screenshots y sin cambios funcionales

## Resumen ejecutivo

VetIA ya tiene una base visual por encima de MVP: tokens globales en `frontend/src/index.css`, command centers por rol, uso de lucide icons y clases compartidas como `premium-card`, `command-hero`, `metric-tile` y `command-panel`.

La deuda principal no es ausencia total de diseno. Es fragmentacion: muchos componentes usan tokens, otros usan `#0F6E56`, `slate-*`, `rounded-2xl`, sombras arbitrarias e inline styles. Para demo comercial controlada, el riesgo P1 es que pantallas criticas parezcan de generaciones distintas.

## Evidencia inspeccionada

- Rutas: `frontend/src/App.tsx`
- Tokens globales: `frontend/src/index.css`
- Primitivas UI: `frontend/src/components/ui/Primitives.tsx`
- Layout/nav: `frontend/src/components/Layout.tsx`, `frontend/src/components/Navbar.tsx`
- Command centers: `frontend/src/pages/dashboards/*`
- Superadmin V2: `frontend/src/pages/SuperAdmin.tsx`, `frontend/src/pages/superadmin/*`
- Metricas: `frontend/src/pages/Metricas.tsx`, `frontend/src/features/metricas/MetricsPanel.tsx`
- Pantallas clinicas y operativas: `frontend/src/pages/*`, `frontend/src/features/*`

## Estado global

| Area | Estado | Riesgo | Observacion |
| --- | --- | --- | --- |
| Tokens CSS | Parcial | P1 | Hay tokens claros en `index.css`, pero no estan aplicados de forma uniforme |
| Primitivas UI | Parcial | P1 | `Card`, `Button`, `Badge`, `Skeleton`, `EmptyState` existen, pero muchas pantallas no las usan |
| Accesibilidad | Parcial | P1 | Hay labels/aria en varios formularios; falta gate automatizado de contraste/responsive |
| Responsive | Parcial | P1 | Hay breakpoints en pantallas principales; deuda en tablas/listas densas |
| Iconografia | Parcial | P2 | Lucide esta bien integrado; quedan SVGs/logos y algunos simbolos literales aislados |
| Estados de sistema | Parcial | P1 | Loading/error existen; falta normalizar visualmente offline, modal PDF, command palette y notificaciones |
| Marca premium | Parcial | P1 | El look de command center es fuerte; pantallas legacy rompen consistencia |

## Auditoria screen-by-screen

| Pantalla / ruta | Rol | Estado visual | Riesgo | Accion recomendada |
| --- | --- | --- | --- | --- |
| `/login` | Publico | Hero premium y formulario claro; usa tokens en inputs | P1 | Revisar mobile hero y reemplazar simbolos literales por iconos; validar que mensajes de config local no aparezcan en build productivo |
| `/` dashboard | Todos autenticados | Router de command center por rol; buena direccion visual | P1 | Normalizar `slate-*`, badges y metric tiles contra tokens |
| `/pacientes` | Veterinario/Admin Vet | Hero y filtros con estructura premium | P1 | Consolidar cards/listas con primitiva, revisar empty/loading y mobile |
| `/pacientes/nuevo` | Veterinario/Admin Vet | Formulario funcional, deuda alta de colores hardcodeados | P1 | Migrar inputs a `Field`, validar labels y estados de error |
| `/pacientes/:id` | Veterinario/Admin Vet | Pantalla clinica extensa con mucha deuda visual | P1 alto | Dividir en secciones tokenizadas; prioritaria antes de demo clinica |
| `/pacientes/:id/consultas/nueva` | Veterinario/Admin Vet | Flujo critico con formularios y panels | P1 alto | No tocar logica; refactor visual gradual de campos, panels y estados |
| `/pacientes/:id/consultas/:consultaId` | Veterinario/Admin Vet | Detalle clinico con command hero compacto | P1 | Alinear acciones PDF/share y estados de aprobacion visualmente |
| `/agenda` | Veterinario/Admin Vet | Tiene clases de input propias | P1 | Crear primitiva de filtro/agenda; revisar densidad mobile |
| `/vacunas` | Veterinario/Admin Vet | Wrapper existe, `VacunasPanel` usa muchos inline styles | P1 alto | Migrar `VacunasPanel` a primitivas; no cambiar ciclo de vida |
| `/documentos` | Veterinario/Admin Vet | Seccion premium basica | P1 | Validar estados PDF/solo aprobadas con copy claro y sin promesas extra |
| `/brigadas` | Roles permitidos | Visual rico y cards premium | P1 | Normalizar input classes y contenedores; revisar mobile por densidad |
| `/metricas` | Admin Entidad/Superadmin | Buena estructura y metric tiles | P1 | Confirmar alcance por rol y normalizar colores hardcoded `red/amber/slate` |
| `/suscripcion`, `/mi-plan`, `/plan` | Plan owner permitido | Pantalla funcional con business overview | P1 | Etiquetar demo/productivo/pendiente para Wompi y cobros |
| `/veterinaria` | Admin Veterinaria | Panel administrativo usa `Card` pero mezcla estilos | P1 | Migrar formularios y tablas a componentes comunes |
| `/entidad` | Admin Entidad | Command center fuerte; archivo con mayor deuda visual | P1 alto | Prioridad de migracion: tabs, formularios, listados y modules |
| `/admin` | Super Admin | Shell global diferenciado; buen control de alcance | P1 | Normalizar subpaneles y evitar apariencia de lista legacy |
| `/planes` | Super Admin | Formulario simple, usa estilos compartidos de superadmin | P1 | Elevar a tabla/lista responsive y states de seguridad Wompi |
| `/suscripciones` | Super Admin | Lista funcional con itemStyle | P1 | Crear `DataList`/`DataTable` compartido |
| `/auditoria` | Super Admin | Tabla desktop + lista mobile razonable | P1 | Normalizar filtros e indicadores de severidad |
| `/configuracion` | Super Admin | Buen copy de seguridad; usa tokens | P1 | Mantener disabled/safety affordances claros |
| `/notificaciones` | Sistema/usuario | Funcional; componente mezcla inline styles | P1 | Convertir popover/lista a primitiva accesible |
| `/perfil` | Usuario | Perfil visualmente separado con hex legacy | P1 | Migrar color de acento a tokens y revisar header |
| `/invitacion` | Publico/protegido | Formularios con inline styles | P2 | Puede esperar si no es foco demo, pero debe entrar en sistema |
| `/como-funciona` | Usuario | Pantalla explicativa | P2 | Mantener utilitaria; no convertir en landing generica |
| Route fallback | Sistema | Hero consistente | P2 | Revisar copy y accion primaria |
| Command palette | Sistema | Funcional, inline overlay | P1 | Accesibilidad keyboard/focus y tokens |
| Offline indicator | Sistema | Usa tokens en inline styles | P2 | Consolidar con alert primitive |
| PDF preview modal | Clinico/sistema | Simple y funcional | P1 | Revisar responsive, focus trap y contraste del overlay |

## P0/P1/P2 visual

### P0 bloqueante

No se detecta P0 visual nuevo en esta fase documental. Cualquier P0 apareceria si una futura migracion visual toca RBAC, HC, PDF, jobs, Firestore directo, secretos o guards.

### P1 antes de demo comercial

- Reducir deuda visual en `/entidad`, `/pacientes/:id`, `/pacientes/nuevo`, `/pacientes/:id/consultas/nueva`, `/vacunas`, `/metricas`, `/admin`.
- Normalizar forms, listados, badges y cards.
- Verificar responsive en 375/768/1440 para rutas demo.
- Ejecutar gate de contraste/focus manual o automatizado.
- Asegurar que Wompi/suscripcion quede claramente demo/productivo/pendiente.

### P2 posterior

- Dark mode formal.
- Tipografia de marca.
- Data viz avanzado.
- Limpieza de assets default.
- Motion polish.

## Pantallas demo sugeridas para primera fase visual

1. `/` command center por rol.
2. `/metricas`.
3. `/entidad`.
4. `/pacientes/:id`.
5. `/vacunas`.
6. `/admin`.

Orden recomendado: primero componentes compartidos, luego `/metricas`, luego `/entidad`, luego flujos clinicos. Esto reduce riesgo porque `/metricas` valida data density sin tocar HC/PDF.
