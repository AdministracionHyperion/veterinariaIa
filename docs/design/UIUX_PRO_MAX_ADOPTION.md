# UI/UX Pro Max adoption for Vethos AI / VetIA

Fecha: 2026-06-21
Estado: adopcion documental, sin cambios funcionales

## Posicion de producto

VetIA no es una landing page ni un prototipo visual. Es un SaaS clinico multi-tenant donde la percepcion premium depende de confianza, velocidad operativa, accesibilidad y ausencia de ambiguedad en datos clinicos.

La metodologia UI/UX Pro Max se adopta solo como marco de razonamiento:

- Reglas por industria.
- Revision de accesibilidad.
- Antipatrones visuales.
- Calidad responsive.
- Inventario de deuda visual.
- Pre-delivery checklist.

No se adopta como plantilla, paleta, fuente tipografica ni generador automatico de pantallas.

## Fuentes

- GitHub: `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill`
- Video solicitado: `https://www.youtube.com/watch?v=VMvZuhcDdnw`
- Resultado local auditado: `.codex/skills/ui-ux-pro-max/`

## Principios adoptados

| Principio | Adopcion VetIA | Evidencia / uso |
| --- | --- | --- |
| Industry-first reasoning | Si | VetIA se clasifica como healthcare/veterinary SaaS, no como SaaS generico |
| Accessible & Ethical | Si | Contraste, foco, labels, reduccion de movimiento y estados claros son obligatorios |
| Dashboard density | Si | Paneles por rol deben priorizar lectura rapida, no hero marketing |
| Anti-template taste | Si | Evitar layout de landing generica, gradient mesh decorativo y exceso de cards |
| Pre-delivery checklist | Si | Convertido en `10K_SAAS_QUALITY_GATE.md` |
| Iterative polish | Si | Cada fase debe cerrar con evidencia visual y comandos |
| Generated design-system folder | No todavia | Requiere limpieza, revision y traduccion a tokens VetIA |
| Paleta sugerida por CLI | No | La paleta cyan/green generica no sustituye tokens existentes |
| Fuente sugerida por CLI | No | Fira Code/Fira Sans no se adopta sin benchmark de legibilidad |

## Doctrina visual VetIA

1. Clinico antes que espectacular.
2. Denso, escaneable y tranquilo para trabajo repetido.
3. Premium por consistencia, no por efectos.
4. Cada rol ve una consola operativa, no una pagina editorial.
5. Cada accion critica debe tener jerarquia, estado, feedback y confirmacion si aplica.
6. Los componentes deben usar tokens y primitivas compartidas.
7. Ninguna mejora visual puede tocar RBAC, multitenancy, HC, PDF, jobs, auditoria ni smoke.

## Estilo objetivo

El estilo base recomendado para VetIA es:

- Categoria: healthcare SaaS / veterinary clinical operations.
- Direccion: accessible, ethical, data-dense, restrained premium SaaS.
- Paleta: conservar tokens actuales como base, normalizar su uso y validar contraste AA.
- Layout: command centers por rol, modulos compactos, tablas/listas responsivas, formularios estables.
- Componentes: boton, campo, card, badge, tabla, empty/error/loading state, modal, tabs, nav pill, metric tile, progress, toast/confirm.
- Motion: transiciones entre 150ms y 220ms, sin animaciones de adorno en flujos clinicos.

## Reglas de adopcion

| Regla | Estado |
| --- | --- |
| Frontend solo `/v1`; no Firestore directo nuevo | Obligatorio, fuera de alcance visual cambiarlo |
| API/RBAC no se toca en esta fase | Obligatorio |
| `verify-prod-build.mjs` y `guard-commercial-client-boundaries.mjs` no se rompen | Obligatorio |
| `docs/GUIA_DESPLIEGUE_PRODUCCION.md` no se stagea | Obligatorio |
| No copiar templates completos | Obligatorio |
| No agregar dependencias pesadas de animacion o UI | Obligatorio |
| No usar colores hardcodeados en componentes nuevos | Obligatorio |
| No introducir layout marketing como primer viewport de app autenticada | Obligatorio |

## Salida local de UI/UX Pro Max usada

Query ejecutada sin persistencia:

```bash
python .codex/skills/ui-ux-pro-max/scripts/search.py "veterinary healthcare SaaS clinical dashboard" --design-system -p "Vethos AI" --format markdown
```

Lecturas utiles:

- Estilo: `Accessible & Ethical`.
- Efectos: foco visible, ARIA, responsive, reduced motion, touch targets de 44px.
- Evitar: colores neon, animaciones pesadas y gradientes AI morado/rosa.
- Checklist: contraste AA, hover estable, no scroll horizontal en mobile.

Lecturas rechazadas o no adoptadas:

- Pattern `Social Proof-Focused`: no corresponde a una app clinica autenticada.
- CTA above fold: aplica a landing comercial, no a dashboard operativo.
- Tipografia Fira Code/Fira Sans: no se adopta sin prueba.
- Chart query veterinaria sin resultados: se requiere criterio propio para metricas.

## Pantallas canonicas por rol

| Rol | Pantallas primarias | Experiencia objetivo |
| --- | --- | --- |
| Veterinario | `/`, `/pacientes`, `/pacientes/nuevo`, `/pacientes/:id`, `/pacientes/:id/consultas/nueva`, `/agenda`, `/vacunas`, `/documentos` | Flujo clinico rapido, formularios claros, minima friccion |
| Admin Veterinaria | `/veterinaria`, `/metricas`, `/suscripcion`, modulos clinicos permitidos | Control de sede, equipo, agenda, consumo y cumplimiento |
| Admin Entidad | `/entidad`, `/metricas`, `/suscripcion` | Vista multi-sede, consolidado y gestion operacional |
| Super Admin | `/admin`, `/planes`, `/suscripciones`, `/auditoria`, `/configuracion` | Consola global, auditabilidad y seguridad explicita |
| Sistema | loading, empty, error, offline, modal PDF, command palette, notification bell | Estados consistentes, accesibles y no ambiguos |

## Flujo de trabajo para proximas fases

1. Inventariar deuda visual con `docs/design/VISUAL_DEBT_INVENTORY.md`.
2. Consolidar tokens y primitivas en `frontend/src/index.css` y `frontend/src/components/ui/Primitives.tsx`.
3. Migrar una pantalla de bajo riesgo con screenshot antes/despues.
4. Validar AA/responsive/manual smoke antes de tocar otra pantalla.
5. Separar cada migracion por commit pequeno y reversible.

## Definicion de done para una fase visual

Una fase visual solo puede declararse lista si:

- Existe evidencia de comandos ejecutados.
- La pantalla fue revisada en desktop y mobile.
- No aumentan hardcoded colors ni inline styles.
- No se rompe lint/typecheck/test/build.
- No se modifica logica clinica/RBAC/PDF/jobs.
- Los cambios nuevos usan tokens o primitivas.
- Las excepciones quedan documentadas con causa.
