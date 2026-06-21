# Role command centers contact sheet

Fecha: 2026-06-21

Uso: revision humana rapida de evidencia documental. Estos PNG no reemplazan los snapshots baseline de regresion automatica en `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/`.

Checklist por captura:

- Legibilidad: textos, metricas y badges se leen sin zoom.
- Jerarquia: heading, KPIs y acciones principales tienen prioridad clara.
- Densidad: la consola se siente operativa, no landing page.
- Responsive: no hay overflow horizontal ni contenido cortado.
- Estados visuales: badges, alertas, cards y listas mantienen contraste.
- Riesgo comercial: no hay promesas visuales ambiguas ni datos reales.

| Rol | Viewport | PNG | Observaciones manuales pendientes |
| --- | --- | --- | --- |
| Veterinario | 375x900 | [veterinario-mobile-375.png](veterinario-mobile-375.png) | Revisar legibilidad de acciones clinicas compactas. |
| Veterinario | 768x960 | [veterinario-tablet-768.png](veterinario-tablet-768.png) | Revisar equilibrio entre KPIs y listas operativas. |
| Veterinario | 1440x1000 | [veterinario-desktop-1440.png](veterinario-desktop-1440.png) | Revisar densidad comercial del bloque de consultas recientes. |
| Admin Veterinaria | 375x900 | [admin_veterinaria-mobile-375.png](admin_veterinaria-mobile-375.png) | Revisar copy de consumo/suscripcion y estados de equipo. |
| Admin Veterinaria | 768x960 | [admin_veterinaria-tablet-768.png](admin_veterinaria-tablet-768.png) | Revisar jerarquia entre gestion de equipo y actividad diaria. |
| Admin Veterinaria | 1440x1000 | [admin_veterinaria-desktop-1440.png](admin_veterinaria-desktop-1440.png) | Revisar densidad operacional sin sensacion de marketing. |
| Admin Entidad | 375x900 | [admin_entidad-mobile-375.png](admin_entidad-mobile-375.png) | Revisar que multi-sede siga legible en una columna. |
| Admin Entidad | 768x960 | [admin_entidad-tablet-768.png](admin_entidad-tablet-768.png) | Revisar agrupacion de sedes, freelancers y consumo. |
| Admin Entidad | 1440x1000 | [admin_entidad-desktop-1440.png](admin_entidad-desktop-1440.png) | Revisar sensacion de consola premium multi-sede. |
| Superadmin | 375x900 | [superadmin-mobile-375.png](superadmin-mobile-375.png) | Revisar alcance global y seguridad visual en mobile. |
| Superadmin | 768x960 | [superadmin-tablet-768.png](superadmin-tablet-768.png) | Revisar separacion entre plataforma, cobros y sistema interno. |
| Superadmin | 1440x1000 | [superadmin-desktop-1440.png](superadmin-desktop-1440.png) | Revisar claridad de backoffice global sin acciones sensibles nuevas. |

Resultado esperado para aceptar una actualizacion:

- Las 12 filas quedan revisadas.
- Toda observacion critica se resuelve o se documenta como riesgo residual.
- Los snapshots de regresion pasan con `npm run visual:role-command-centers`.
