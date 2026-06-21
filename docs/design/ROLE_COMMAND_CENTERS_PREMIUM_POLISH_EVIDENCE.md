# Role Command Centers Premium Polish Evidence

Fecha: 2026-06-21  
Rama: `design/role-command-centers-premium-polish-vethos-20260621`  
Base: `design/role-command-centers-visual-regression-vethos-20260621`

## Alcance

Fase visual de bajo riesgo para los command centers por rol. El trabajo se limito a densidad, jerarquia, superficies, badges, metricas, copy operativo y evidencia visual.

No se tocaron API, endpoints, RBAC, `roleNavigation`, rutas, permisos, HC, SOAP, PDF, jobs, auditoria, guards, `verify-prod-build.mjs`, `guard-commercial-client-boundaries.mjs`, despliegues, secretos ni produccion.

`docs/GUIA_DESPLIEGUE_PRODUCCION.md` quedo como cambio local preexistente y no fue stageado. `.codex/` quedo untracked y no fue stageado.

## Commits locales

| Commit | Descripcion |
|---|---|
| `d34c8a5` | `docs(design): audit role command center screenshots` |
| `539ae72` | `refactor(design): polish shared command center density` |
| `d5160fe` | `refactor(design): polish veterinarian command center visual hierarchy` |
| `c61982c` | `refactor(design): polish clinic admin command center visual hierarchy` |
| `80eb0e7` | `refactor(design): polish entity admin command center visual hierarchy` |
| `24a450f` | `refactor(design): polish superadmin command center visual hierarchy` |
| `b160a88` | `refactor(design): prevent clinic admin date wrap` |
| `114acc6` | `test(visual): update role command center polish baselines` |
| `cbb6929` | `test(frontend): align role command center copy assertions` |

## Archivos tocados

Codigo visual:

- `frontend/src/index.css`
- `frontend/src/components/ui/Primitives.tsx`
- `frontend/src/pages/dashboards/CommandCenterShared.tsx`
- `frontend/src/pages/dashboards/VeterinarioCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.tsx`
- `frontend/src/pages/dashboards/AdminEntidadCommandCenter.tsx`
- `frontend/src/pages/dashboards/SuperAdminCommandCenter.tsx`

Tests y visual regression:

- `frontend/src/pages/Dashboard.test.tsx`
- `frontend/src/pages/dashboards/AdminVeterinariaCommandCenter.test.tsx`
- `frontend/src/pages/dashboards/AdminEntidadCommandCenter.test.tsx`
- `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/*.png`

Documentacion y evidencia:

- `docs/design/ROLE_COMMAND_CENTERS_POLISH_AUDIT.md`
- `docs/design/ROLE_COMMAND_CENTERS_PREMIUM_POLISH_EVIDENCE.md`
- `docs/design/screenshots/role-command-centers/CONTACT_SHEET.md`
- `docs/design/screenshots/role-command-centers/*.png`

## Cambios por rol

| Rol | Cambio visual aplicado | Resultado |
|---|---|---|
| Veterinario | Hero mas compacto, foco explicito en consulta/SOAP/pacientes, prioridad clinica con borde de rol, menos altura en tiles. | Pantalla mas clinica y accionable; mobile baja 477 px. |
| Admin Veterinaria | Hero orientado a sede/equipo/capacidad; panel de capacidad con mas peso que plan; correccion de fecha de vigencia en desktop. | Se reduce sensacion de panel de ventas; desktop evita wrap `20/07/2026`. |
| Admin Entidad | Hero multi-sede/brigadas; modulo operacional con borde de entidad; cards mas densas. | Se siente consola multi-sede, no landing; desktop baja 98 px. |
| Super Admin | Hero mas oscuro/backoffice; copy de soporte global; bordes de plataforma y sistema interno diferenciados. | Consola global segura, menos parecida al dashboard clinico. |

## Metricas visuales antes/despues

Alturas full-page tomadas del check visual anterior contra la nueva captura. La reduccion es intencional: menor hero, menor padding, menor radio/sombra y grids mas densos.

| Rol | Viewport | Antes | Despues | Reduccion |
|---|---:|---:|---:|---:|
| Veterinario | 375 mobile | 3526 px | 3049 px | 477 px |
| Veterinario | 768 tablet | 2544 px | 2289 px | 255 px |
| Veterinario | 1440 desktop | 1625 px | 1470 px | 155 px |
| Admin Veterinaria | 375 mobile | 4951 px | 4640 px | 311 px |
| Admin Veterinaria | 768 tablet | 3392 px | 3193 px | 199 px |
| Admin Veterinaria | 1440 desktop | 1997 px | 1842 px | 155 px |
| Admin Entidad | 375 mobile | 2854 px | 2603 px | 251 px |
| Admin Entidad | 768 tablet | 1987 px | 1846 px | 141 px |
| Admin Entidad | 1440 desktop | 1162 px | 1064 px | 98 px |
| Super Admin | 375 mobile | 4206 px | 3835 px | 371 px |
| Super Admin | 768 tablet | 2959 px | 2705 px | 254 px |
| Super Admin | 1440 desktop | 1720 px | 1587 px | 133 px |

Resumen por rol:

| Rol | Alto total antes | Alto total despues | Reduccion total | Reduccion relativa |
|---|---:|---:|---:|---:|
| Veterinario | 6695 px | 5808 px | 887 px | 13.2% |
| Admin Veterinaria | 10340 px | 9675 px | 665 px | 6.4% |
| Admin Entidad | 6003 px | 5513 px | 490 px | 8.2% |
| Super Admin | 8885 px | 8127 px | 758 px | 8.5% |
| Total | 31923 px | 29123 px | 2800 px | 8.8% |

## Primitivas usadas

- `MetricTile`: stats principales y desk stats.
- `Badge`: estados, plan/status, etiquetas de modulo.
- `CommandCenterShell`: separacion vertical compartida.
- `CommandHero`: hero por rol con variantes visuales.
- `CommandActionCard` y `ModuleGrid`: cards operativas por modulo.
- `InsightPanel`: paneles secundarios y lecturas operativas.
- `PrimaryLink`: acciones principales del hero.

## Evidencia visual

Capturas actuales:

- `docs/design/screenshots/role-command-centers/veterinario-mobile-375.png`
- `docs/design/screenshots/role-command-centers/veterinario-tablet-768.png`
- `docs/design/screenshots/role-command-centers/veterinario-desktop-1440.png`
- `docs/design/screenshots/role-command-centers/admin_veterinaria-mobile-375.png`
- `docs/design/screenshots/role-command-centers/admin_veterinaria-tablet-768.png`
- `docs/design/screenshots/role-command-centers/admin_veterinaria-desktop-1440.png`
- `docs/design/screenshots/role-command-centers/admin_entidad-mobile-375.png`
- `docs/design/screenshots/role-command-centers/admin_entidad-tablet-768.png`
- `docs/design/screenshots/role-command-centers/admin_entidad-desktop-1440.png`
- `docs/design/screenshots/role-command-centers/superadmin-mobile-375.png`
- `docs/design/screenshots/role-command-centers/superadmin-tablet-768.png`
- `docs/design/screenshots/role-command-centers/superadmin-desktop-1440.png`

Revision manual realizada sobre las 12 capturas. Hallazgo corregido antes de baseline: en admin veterinaria desktop la vigencia `20/07/2026` se partia en dos lineas; se corrigio con CSS acotado a la tile de vigencia del resumen de negocio dentro del command center de admin veterinaria.

## Visual regression

| Comando | Resultado |
|---|---|
| `npm run visual:role-command-centers:capture --prefix frontend` | OK, 12 passed. |
| `npm run visual:role-command-centers --prefix frontend` antes de actualizar baseline | Falla esperada, 12 failed por diferencias de altura/pixels contra snapshots anteriores. |
| `npm run visual:role-command-centers:update --prefix frontend` | OK, 12 passed; snapshots regenerados. |
| `npm run visual:role-command-centers --prefix frontend` despues de actualizar baseline | OK, 12 passed. |

## Validacion

Frontend:

| Comando | Resultado |
|---|---|
| `npm run guard:commercial-client-boundaries --prefix frontend` | OK. 24 Firebase boundary imports documentados coinciden con allowlist legacy. |
| `npm run lint --prefix frontend` | OK con 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`. |
| `npm run typecheck --prefix frontend` | OK. |
| `npm run test:run --prefix frontend -- Dashboard AdminVeterinariaCommandCenter AdminEntidadCommandCenter` | OK tras alinear asserts de copy; 5 files, 11 tests. |
| `npm run test:run --prefix frontend` | OK. 82 files, 361 tests. |
| `npm run build --prefix frontend` | OK con perfil live controlado seguro y dummy Firebase web API key regex-valida; `verify-prod-build` OK. Warning: chunks mayores a 500 kB. |

API:

| Comando | Resultado |
|---|---|
| `npm run typecheck --prefix api` | OK. |
| `npm run lint --prefix api` | OK con 4 warnings preexistentes en SaaS/tenant. |
| `npm run build --prefix api` | OK. |
| `npm run test:unit --prefix api` | OK. 44 suites, 473 tests. Logs de Secret Manager/Wompi corresponden a entorno local/test y mocks de unidad. |

## Deuda reducida

- Menor altura total en los 12 screenshots: 2800 px menos, 8.8% agregado.
- Heroes mas compactos y menos promocionales.
- Diferenciacion visual por rol sin tocar rutas ni datos.
- Cards, badges y metricas con apariencia mas consistente.
- Admin veterinaria deja de poner el plan/consumo por encima de la operacion diaria.
- Superadmin queda mas claramente como backoffice global.

## Deuda nueva

No se identifico deuda nueva funcional. Se actualizaron snapshots y tests de copy porque el cambio visual modifico textos operativos visibles.

## Riesgos residuales

- `BusinessOverview` conserva deuda visual ajena al scope principal: colores Tailwind fijos y clases `rounded-xl/rounded-2xl` dentro del componente compartido de negocio.
- Frontend lint mantiene 3 warnings preexistentes en `SuperAdmin.tsx`.
- API lint mantiene 4 warnings preexistentes en SaaS/tenant.
- Build frontend mantiene warning de chunk mayor a 500 kB.
- La evidencia visual usa fixtures/local Playwright; no es smoke autenticado contra datos reales.

## Siguiente fase recomendada

1. Migrar `BusinessOverview` a primitivas/tokens sin tocar logica de suscripcion.
2. Resolver warnings preexistentes de lint en `SuperAdmin.tsx` y API SaaS/tenant.
3. Agregar checklist visual AA automatizable para contraste/focus visible en command centers.
4. Revisar chunking frontend en una fase tecnica separada.

## Git status al documentar

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```
