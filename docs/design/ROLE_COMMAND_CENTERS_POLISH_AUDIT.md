# Role command centers polish audit

Fecha: 2026-06-21
Rama: `design/role-command-centers-premium-polish-vethos-20260621`
Base: `design/role-command-centers-visual-regression-vethos-20260621`

## Alcance

Auditoria manual de las 12 capturas existentes en:

```text
docs/design/screenshots/role-command-centers/
```

No se modifico UI en este paso. Esta auditoria define el alcance del polish visual antes de tocar CSS o TSX.

## Criterio de calidad

La direccion visual buscada es consola SaaS clinica: mas densa, sobria, accesible y operativa. Se debe evitar que los dashboards parezcan landing pages, demos o tarjetas promocionales.

Referencias de gobernanza usadas:

- Accesibilidad y etica: contraste alto, foco claro, legibilidad, sin motion pesado.
- Anti-patrones: neon, glassmorphism decorativo, gradientes AI genericos, hero marketing.
- Responsive requerido: 375, 768 y 1440 px.

## Hallazgos globales

| Area | Hallazgo | Riesgo | Accion recomendada |
| --- | --- | --- | --- |
| Hero | Alto y tipografia demasiado pesada, especialmente en mobile/tablet. | Primer viewport se siente marketing/demo y empuja la operacion abajo. | Compactar padding, bajar peso/escala de H1 y reducir radio. |
| Cards/KPIs | Superficies grandes con poco contenido, sobre todo desktop. | Baja percepcion de madurez operativa. | Reducir padding, min-height y sombras; hacer KPI tiles mas densos. |
| Mobile | Muy legible pero largo. | Fatiga antes de llegar a secciones de decision. | Compactar hero, cards de accion y plan/consumo sin perder touch target. |
| Roles | Comparten lenguaje visual muy similar. | El usuario no percibe claramente cambio de alcance por rol. | Aplicar acentos sutiles por rol y microcopy visual operacional. |
| Badges | Pequenos y elegantes, pero algunos pierden lectura. | Estados importantes se vuelven decorativos. | Aumentar peso/tamano minimo y contraste. |
| Microseñales | Faltan prioridad, riesgo o estado visible en algunas superficies. | La consola se siente limpia pero poco decisional. | Usar labels existentes y tonos de borde/superficie sin inventar datos. |

## Veterinario

Fortalezas:

- Flujo clinico principal claro: nueva consulta, SOAP, pacientes.
- Consultas recientes y agenda/alertas son utiles y estan bien ubicadas.
- Mobile no tiene overflow ni cortes.

Problemas:

- Hero alto y tipografia de impacto demasiado juguetona para entorno clinico.
- En desktop, KPIs y cards principales tienen demasiado aire.
- Operacion diaria compite con prioridad clinica por escala visual similar.

Direccion:

- Hacerlo mas directo y clinico.
- Priorizar consultas recientes, acciones de consulta y alertas.
- Mantener iconos existentes y no tocar rutas ni datos.

## Admin Veterinaria

Fortalezas:

- Centro de mando entiende sede, equipo y consumo.
- Plan/consumo no promete funciones no cerradas.
- Prioridades operativas y lectura gerencial aportan decision.

Problemas:

- Plan/consumo ocupa demasiada altura en mobile y desktop.
- Centro de mando tiene cards altas con poco contenido.
- Falta senal visual clara de capacidad/sede/equipo.

Direccion:

- Densificar plan/consumo y centro de mando.
- Reforzar capacidad de sede y equipo.
- Mantener la operacion diaria como workflow principal.

## Admin Entidad

Fortalezas:

- Es el rol con mejor narrativa multi-sede.
- Desktop esta relativamente compacto.
- Sedes y consumo por sede se entienden.

Problemas:

- Hero mantiene escala de landing.
- Plan/consumo vuelve larga la vista mobile.
- Las rutas principales podrian sentirse mas operacionales.

Direccion:

- Preservar densidad actual.
- Reforzar alcance multi-sede con superficies mas sobrias.
- No inventar mapas, censo o territorialidad pendiente.

## Superadmin

Fortalezas:

- Alcance global y seguridad estan claros.
- Modulos pendientes quedan explicados, no parecen rotos.
- Sistema interno no expone jobs reales.

Problemas:

- Comparte demasiada estetica clinica con otros roles.
- Debe sentirse mas backoffice global seguro.
- Badges de gestion centralizada/configuracion pendiente necesitan mejor lectura.

Direccion:

- Hacerlo mas sobrio e institucional.
- Reforzar seguridad, auditoria y configuracion como estado visual, no accion nueva.
- Mantener permisos y rutas intactos.

## Reglas para aceptar el polish

- La regresion visual debe fallar solo por cambios intencionales y luego actualizar baseline con evidencia.
- No se acepta overflow horizontal ni cards cortadas.
- No se acepta perdida de heading, rol o region de KPIs.
- No se aceptan datos reales ni nuevos claims funcionales.
- No se toca API, RBAC, rutas, clinical flows, PDF, jobs ni guards.
