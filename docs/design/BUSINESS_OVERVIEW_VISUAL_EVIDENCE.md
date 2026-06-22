# Business Overview Visual Cleanup Evidence

Fecha: 2026-06-21  
Rama base: `design/role-command-centers-premium-polish-vethos-20260621`  
Rama de trabajo: `design/business-overview-visual-cleanup-vethos-20260621`

## Alcance

Limpieza visual de bajo riesgo sobre `BusinessOverview`, usado en command centers comerciales de admin veterinaria y admin entidad. El cambio migra superficies, metricas, estado de consumo y CTA hacia tokens/primitivas compartidas sin alterar logica de negocio, rutas, permisos, RBAC, API, suscripciones, Wompi, pagos ni consumo.

No se hizo deploy, push, escritura en produccion ni manejo de secretos. No se tocaron `verify-prod-build.mjs`, `guard-commercial-client-boundaries.mjs`, API, jobs, PDF, HC, SOAP ni flujos clinicos.

## Commits locales

| Commit | Descripcion |
| --- | --- |
| `09c9e4a` | `docs(design): record business overview visual baseline` |
| `51f733a` | `refactor(design): migrate business overview to shared primitives` |
| `589c93a` | `test(visual): update business overview visual baselines` |
| `1bd5314` | `test(frontend): cover business overview visual contract` |

## Archivos tocados

| Archivo | Motivo |
| --- | --- |
| `docs/design/BUSINESS_OVERVIEW_VISUAL_BASELINE.md` | Baseline previo de deuda visual. |
| `frontend/src/features/saas/BusinessOverview.tsx` | Migracion visual a `MetricTile`, `Badge`, `ui-button`, tokens y clases semanticas. |
| `frontend/src/features/saas/BusinessOverview.test.tsx` | Cobertura de contrato visual/estado bloqueado sin cambiar flujos. |
| `frontend/src/index.css` | Tokens/clases semanticas para BusinessOverview y ajuste responsive. |
| `docs/design/screenshots/role-command-centers/*admin_veterinaria*` | Evidencia visual actualizada. |
| `docs/design/screenshots/role-command-centers/*admin_entidad*` | Evidencia visual actualizada. |
| `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/*admin-veterinaria*` | Baselines visuales Playwright actualizados. |
| `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/*admin-entidad*` | Baselines visuales Playwright actualizados. |

## Metricas visuales antes/despues

| Metrica en `BusinessOverview.tsx` | Antes | Despues | Resultado |
| --- | ---: | ---: | --- |
| Hex literals | 7 | 0 | Eliminado de TSX. |
| Tailwind arbitrario visual | 19 | 2 | Reducido; residuo no corresponde a color/superficie nueva. |
| `style={{ ... }}` | 1 | 1 | Se conserva solo ancho dinamico del progress bar. |
| Colores Tailwind fijos (`slate`, `amber`, `red`, `emerald`, `blue`, `green`, `zinc`, `gray`) | 24 | 0 | Migrado a tokens/clases semanticas. |
| Radios grandes (`rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-full`) | 6 | 0 | Eliminados del TSX. |
| Badges/pills manuales | 2 | 0 | Migrados a `Badge`/tokens. |
| `MetricTile` | 0 | 1 uso funcional | KPIs de plan/ciclo/vigencia/asientos migrados. |
| `ui-button` | 0 | 1 | CTA normalizado sin cambiar destino ni permiso. |
| `premium-card` | 3 | 1 | Se mantiene solo como contenedor principal existente. |
| `Badge` | 5 | 5 | Se conserva como primitiva de estado. |

## Primitivas usadas

- `MetricTile` para metricas de plan, ciclo, vigencia y asientos.
- `Badge` para estados de cuenta y consumo.
- `ui-button` para el CTA de administracion comercial.
- Tokens CSS existentes para superficies, bordes, texto, estados y progreso.

## Evidencia visual

Capturas generadas con `npm run visual:role-command-centers:capture --prefix frontend`:

| Rol | Viewport | Evidencia |
| --- | --- | --- |
| Admin Veterinaria | 375 mobile | `docs/design/screenshots/role-command-centers/admin_veterinaria-mobile-375.png` |
| Admin Veterinaria | 768 tablet | `docs/design/screenshots/role-command-centers/admin_veterinaria-tablet-768.png` |
| Admin Veterinaria | 1440 desktop | `docs/design/screenshots/role-command-centers/admin_veterinaria-desktop-1440.png` |
| Admin Entidad | 375 mobile | `docs/design/screenshots/role-command-centers/admin_entidad-mobile-375.png` |
| Admin Entidad | 768 tablet | `docs/design/screenshots/role-command-centers/admin_entidad-tablet-768.png` |
| Admin Entidad | 1440 desktop | `docs/design/screenshots/role-command-centers/admin_entidad-desktop-1440.png` |

Revision manual real posterior:

- Admin Veterinaria desktop: el panel comercial ya no se estira a la altura del panel izquierdo; la fecha de vigencia se mantiene en una linea; CTA visible.
- Admin Veterinaria mobile/tablet: plan, ciclo, vigencia, asientos, consumo y CTA visibles sin overflow.
- Admin Entidad mobile/tablet/desktop: plan, ciclo, vigencia, asientos, consumo y CTA visibles sin overflow.

## Baselines visuales actualizados

La primera corrida de check visual fallo solo por diferencias esperadas en los snapshots mobile/tablet:

| Snapshot | Antes | Despues | Delta |
| --- | ---: | ---: | ---: |
| Admin Veterinaria mobile | 375x4640 | 375x4683 | +43 px |
| Admin Veterinaria tablet | 768x3193 | 768x3197 | +4 px |
| Admin Entidad mobile | 375x2603 | 375x2651 | +48 px |
| Admin Entidad tablet | 768x1846 | 768x1853 | +7 px |

Los cambios corresponden al uso de metric tiles mas legibles y al espaciado semantico del modulo comercial. Desktop quedo dentro del umbral de snapshot y las capturas documentales se actualizaron para reflejar el nuevo estado.

## Tests y validaciones ejecutadas

| Comando | Resultado |
| --- | --- |
| `npm run test:run --prefix frontend -- BusinessOverview Suscripcion Dashboard` | OK: 7 archivos, 20 tests. |
| `npm run visual:role-command-centers:capture --prefix frontend` | OK: 12 capturas. |
| `npm run visual:role-command-centers --prefix frontend` | OK: 12 snapshots. |
| `npm run guard:commercial-client-boundaries --prefix frontend` | OK: 24 imports Firebase documentados coinciden con allowlist legacy. |
| `npm run lint --prefix frontend` | OK con 3 warnings preexistentes `react-hooks/exhaustive-deps` en `frontend/src/pages/SuperAdmin.tsx`. |
| `npm run typecheck --prefix frontend` | OK. |
| `npm run test:run --prefix frontend` | OK: 82 archivos, 362 tests. |
| `npm run build --prefix frontend` | OK con perfil live controlado seguro y valores dummy/no secretos; advertencia preexistente de chunks grandes. |
| `npm run typecheck --prefix api` | OK. |
| `npm run lint --prefix api` | OK con 4 warnings preexistentes por imports/variable no usados. |
| `npm run build --prefix api` | OK. |
| `npm run test:unit --prefix api` | OK: 44 suites, 473 tests. |

## Confirmaciones de limites

- No se tocaron endpoints ni llamadas API.
- No se cambio que datos ve cada rol.
- No se tocaron RBAC, roles, rutas, permisos ni guards.
- No se tocaron suscripciones, Wompi, pagos, consumo ni reglas de bloqueo.
- No se tocaron HC, SOAP, PDF, sharing, auditoria, jobs ni smoke multirol.
- No se tocaron `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `verify-prod-build.mjs` ni `guard-commercial-client-boundaries.mjs`.
- No se agregaron dependencias.
- No se stageo `.codex/` ni `__pycache__`.

## Riesgos residuales

| Riesgo | Nivel | Nota |
| --- | --- | --- |
| `style={{ width }}` en progress bar | Bajo | Necesario para ancho dinamico accesible; no introduce colores ni layout manual sensible. |
| Altura mobile/tablet aumenta levemente | Bajo | Validado con snapshots y revision manual; mejora legibilidad del modulo. |
| Warnings frontend/API preexistentes | Bajo | No pertenecen a este alcance; quedaron documentados. |
| Advertencia de chunks grandes en build frontend | Bajo/medio | Preexistente; conviene tratarlo en fase de performance. |

## Siguiente fase recomendada

Auditar componentes comerciales compartidos fuera de command centers (`Suscripcion`, modales de gestion, estados de cobro demo/productivo) para alinear tokens, accesibilidad y mensajes sin habilitar funciones de pago no cerradas.

## `git status --short`

Estado final esperado tras el commit de evidencia:

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```
