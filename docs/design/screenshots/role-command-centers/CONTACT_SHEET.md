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

| Rol | Viewport | PNG | Observaciones manuales |
| --- | --- | --- | --- |
| Veterinario | 375x900 | [veterinario-mobile-375.png](veterinario-mobile-375.png) | Legible, sin overflow. Hero demasiado alto y pesado; recorrido largo antes de agenda/alertas. Acciones clinicas claras. |
| Veterinario | 768x960 | [veterinario-tablet-768.png](veterinario-tablet-768.png) | Buen orden, pero hero y cards KPI consumen demasiado alto. Se siente mas demo que consola clinica. |
| Veterinario | 1440x1000 | [veterinario-desktop-1440.png](veterinario-desktop-1440.png) | Mucho aire en hero, KPIs y cards. Bloque de consultas recientes es util, pero queda abajo de superficies muy grandes. |
| Admin Veterinaria | 375x900 | [admin_veterinaria-mobile-375.png](admin_veterinaria-mobile-375.png) | Legible, pero muy largo. Plan/consumo ocupa demasiado espacio y compite con operacion diaria. |
| Admin Veterinaria | 768x960 | [admin_veterinaria-tablet-768.png](admin_veterinaria-tablet-768.png) | Jerarquia clara, aunque centro de mando y plan tienen cards altas con poco contenido. Falta senal de capacidad/sede. |
| Admin Veterinaria | 1440x1000 | [admin_veterinaria-desktop-1440.png](admin_veterinaria-desktop-1440.png) | Estructura correcta, pero hay espacio vacio notable en centro de mando y plan. Riesgo comercial: parece menos maduro de lo que es. |
| Admin Entidad | 375x900 | [admin_entidad-mobile-375.png](admin_entidad-mobile-375.png) | Buena narrativa multi-sede. Hero alto; plan/consumo vuelve vertical la pantalla. Sedes se leen bien. |
| Admin Entidad | 768x960 | [admin_entidad-tablet-768.png](admin_entidad-tablet-768.png) | Legible y coherente. Aun hay exceso de escala en hero/KPIs; las rutas podrian sentirse mas operativas. |
| Admin Entidad | 1440x1000 | [admin_entidad-desktop-1440.png](admin_entidad-desktop-1440.png) | Es el rol mas compacto. Debe mantener densidad y reforzar consola multi-sede sin parecer landing. |
| Superadmin | 375x900 | [superadmin-mobile-375.png](superadmin-mobile-375.png) | Alcance global claro. Todavia usa el mismo lenguaje visual blando que clinica; badges pequenos requieren mas legibilidad. |
| Superadmin | 768x960 | [superadmin-tablet-768.png](superadmin-tablet-768.png) | Separacion de plataforma/cobros/sistema es clara. Necesita tono mas backoffice seguro y menos clinico. |
| Superadmin | 1440x1000 | [superadmin-desktop-1440.png](superadmin-desktop-1440.png) | Backoffice global entendible. Cards grandes con poco contenido; oportunidad para hacerlo mas sobrio, institucional y seguro. |

Resultado esperado para aceptar una actualizacion:

- Las 12 filas quedan revisadas.
- Toda observacion critica se resuelve o se documenta como riesgo residual.
- Los snapshots de regresion pasan con `npm run visual:role-command-centers`.
