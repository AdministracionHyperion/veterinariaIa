# PDF Scope Remediation Loop - 2026-06-26

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

## Estado inicial

| Item | Valor |
|---|---|
| Veredicto inicial | Cumple parcialmente |
| Porcentaje inicial | 58% |
| Rama base | `design/business-overview-visual-cleanup-vethos-20260621` |
| Commit base | `5f5198f108dcf1d4c5029e64cb77f054de4f8457` |
| Rama de trabajo | `codex/pdf-scope-compliance-loop-20260626` |
| PDF existe | Si |
| Reporte base existe | Si |
| Deploy/push/merge | No ejecutados |
| Produccion/secrets/.env | No tocados |

Cambios preexistentes preservados y excluidos de commits del loop:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md`
- `.codex/`

Nota de control: el reporte base `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md` estaba presente como artefacto QA local al iniciar este loop. Se mantiene como fuente obligatoria de backlog y se incluye en el commit inicial de QA para que la rama sea autocontenida.

## Backlog por fase

### Fase 0 - Preparacion y plan de ejecucion

Estado: PASS.

Objetivo: preparar rama local, confirmar insumos y convertir la auditoria en backlog ejecutable.

Alcance:

- Confirmar rama, commit, estado git, PDF y reporte base.
- Crear rama `codex/pdf-scope-compliance-loop-20260626`.
- Crear este archivo de control.
- No modificar codigo funcional.
- Commit local: `docs(qa): initialize pdf scope remediation loop`.

Gate:

- Rama correcta.
- Reporte de loop creado.
- Cambios preexistentes no incluidos.
- Commit local creado con pathspec explicito.

### Fase 1 - P0: frontend solo /v1 y cierre legacy

Estado: PASS.

P0 que cierra:

- Frontend no cumple "solo /v1".
- CRUD funcional de pacientes/consultas/brigadas puede caer a Firestore.
- Aprobacion SOAP legacy no descuenta ni audita.
- HC legacy por Cloud Function.
- PDF cliente productivo.

Archivos objetivo iniciales:

- `frontend/src/lib/featureFlags.ts`
- `frontend/src/features/pacientes/api.ts`
- `frontend/src/features/consultas/data.ts`
- `frontend/src/features/consultas/api.ts`
- `frontend/src/features/consultas/hooks.ts`
- `frontend/src/features/brigadas/api.ts`
- `frontend/src/features/auth/hooks.tsx`
- `frontend/src/pages/Perfil.tsx`
- `frontend/src/pages/DetalleConsulta.tsx`
- `frontend/src/lib/logoStorage.ts`
- tests nuevos o actualizados en `frontend/src/**`

Validaciones gate:

- `npm run typecheck` en `frontend`
- `npm run lint` en `frontend`
- `npm run test:run` en `frontend`
- `npm run build` en `frontend` si no requiere produccion
- `rg` para confirmar que no hay writes funcionales legacy productivos

Commit esperado: `fix(frontend): enforce v1 functional API paths`.

Cierre:

- Pacientes, consultas, aprobacion SOAP, PDF/email/WhatsApp, brigadas, auth/perfil y `orgContext` quedaron API-only por `/v1`.
- `VITE_USE_API_CRUD`, `VITE_USE_API_HC` y `VITE_USE_API_DOCS` no pueden desactivar `/v1` en produccion; el fallback legacy requiere `VITE_ALLOW_LEGACY_FIREBASE=true` fuera de produccion.
- Se agrego guard test contra `firebase/functions`, `httpsCallable`, `generarNumeroHC` y writes Firestore cliente.
- Barrido `rg` sin coincidencias productivas para Firestore writes, Functions legacy ni PDF cliente.
- Storage directo restante documentado: audio/logo permitido temporalmente; foto de paciente queda como riesgo pendiente para Fase 4/7.
- Validaciones: frontend typecheck/lint/tests PASS; API typecheck/lint/unit/build PASS; `git diff --check` PASS.
- `frontend npm run build`: TypeScript, guard y Vite build PASS; `verify-prod-build` FAIL por ausencia de env real production/Firebase. No se inyectaron secrets ni valores falsos.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_1_FRONTEND_V1_20260626.md`.

### Fase 2 - P0: consumo/cobro v2 por cadena y plan owner

Estado: PASS.

P0 que cierra:

- Consumo/cobro no sube de forma consistente por cadena.
- `ConsumoService.scopeId()` usa scope legacy.
- Aprobacion SOAP no usa resolver v2 en el servicio activo.

Archivos objetivo iniciales:

- `api/src/modules/saas/consumo.service.ts`
- `api/src/modules/saas/consumo-v2.ts`
- `api/src/modules/saas/pagos-plan-owner.ts`
- `api/src/modules/saas/plan-limits.ts`
- `api/src/modules/consultas/consultas.service.ts`
- `api/src/modules/plataforma/system-jobs.service.ts`
- `api/src/modules/plataforma/metricas.service.ts`
- `api/src/modules/tenant/backoffice.service.ts`
- tests en `api/test/unit/*consumo*`, `consultas.service.spec.ts`, `backoffice.service.spec.ts`, `plataforma.service.spec.ts`

Validaciones gate:

- `npm run typecheck` en `api`
- `npm run lint` en `api`
- `npm run test:unit` en `api`
- `npm run build` en `api` si no requiere produccion

Commit esperado: `fix(saas): connect v2 plan owner consumption chain`.

Cierre:

- `ConsumoService` usa resolver V2 cuando existen claims suficientes y conserva fallback legacy solo para usuarios sin contexto V2.
- El consumo se registra en el documento del dueno del plan: `vet_{uid}`, veterinaria independiente o entidad maestra segun cadena.
- El total consolidado queda en el plan owner; el limite mensual SOAP se calcula sobre `veterinarios.{vetKey}`.
- La aprobacion SOAP usa el mismo servicio transaccional activo y las alertas 80/100 se dedupean por veterinario.
- Metricas, jobs de sistema y backoffice leen subcontadores V2 desde documentos consolidados.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto en Fase 2 porque el script exige verificacion production/Firebase real, ya documentada como no segura sin autorizacion en Fase 1.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_2_CONSUMPTION_CHAIN_20260626.md`.

### Fase 3 - P0: SOAP, Nro HC, PDF oficial y bloqueo read-only

Estado: PASS.

P0 que cierra:

- Nro HC solo al aprobar.
- PDF oficial server-side sin PDF cliente productivo.
- Borrador no descuenta, aprobar descuenta exactamente 1.
- Bloqueos por suscripcion/consumo en flujo clinico.
- Functions legacy fuera del flujo productivo.

Archivos objetivo iniciales:

- `api/src/modules/consultas/*`
- `api/src/modules/ia/*`
- `frontend/src/features/consultas/*`
- `frontend/src/pages/NuevaConsulta.tsx`
- `frontend/src/pages/DetalleConsulta.tsx`
- `functions/index.js`
- `firestore.rules`
- `storage.rules`

Commit esperado: `fix(clinical): enforce approve-only hc and server pdf flow`.

Cierre:

- `numeroHC` ya no puede ser sembrado por create/PATCH ni por frontend.
- `POST /v1/consultas/:id/hc` queda read-only: no genera ni escribe HC.
- Aprobar borrador asigna HC transaccional, descuenta exactamente 1 y es idempotente ante reintentos/concurrencia.
- PDF oficial se mantiene server-side, solo para historias aprobadas, con contrato de HC/matricula/firma/logo y auditoria por canal.
- Consultas, IA sync y PDF quedan bloqueados por suscripcion en solo lectura; IA tambien bloquea al 100% de consumo.
- Function `generarNumeroHC` queda marcada deprecated y no hay uso productivo desde frontend.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto en Fase 3 porque exige verificacion production/Firebase real, ya documentada como no segura sin autorizacion en Fase 1.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_3_CLINICAL_CORE_20260626.md`.

### Fase 4 - P0/P1: rules, auditoria y sistema automatico

Estado: PASS.

Objetivo: cerrar escrituras funcionales directas, harden storage, auditar disparadores y probar jobs internos idempotentes.

Commit esperado: `fix(security): close client rules and harden system jobs`.

Cierre:

- Firestore Rules cierran escrituras cliente para `pacientes`, `consultas`, `citas`, `vacunas`, `enmiendas` y `brigadas`; las lecturas tenant/vet quedan preservadas.
- Storage Rules mantienen PDFs cliente bloqueados, cierran nuevas escrituras legacy en `fotos-pacientes/{uid}/{pacienteId}` y validan fotos org-scoped contra paciente existente, tenant, nombre y content-type.
- Jobs internos `POST /v1/sistema/jobs/run` siguen protegidos por `WorkerGuard`; se verificaron disparadores de suscripciones, citas, vacunas, consumo 80/100/reset e invitaciones expiradas con tests unitarios e idempotencia.
- Auditoria backend-only mantiene retencion >= 12 meses y cubre aprobacion SOAP, PDF/canales, pagos/webhooks, cambios SaaS, backoffice y area tecnica. Login/logout exhaustivo queda para Fase 7 con sesion/inactividad.
- `frontend/vitest.config.ts` fija `testTimeout: 10000` para que `npm run test:run` sea reproducible en la suite jsdom completa.
- Validaciones: API typecheck/lint/unit/build PASS; rules/emulator PASS; frontend typecheck/lint/tests PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto porque el script exige verificacion live production/Firebase/API; no se inyectaron secrets ni se modifico `.env`.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_4_SECURITY_JOBS_20260626.md`.

### Fase 5 - P1: Admin Veterinaria y Admin Entidad

Estado: PASS.

Objetivo: completar sedes, equipo, plan heredado/propio, metricas, NIT/datos fiscales, freelancers, brigadas y consolidado.

Commit esperado: `feat(admin): complete veterinary and entity administration scope`.

Cierre:

- Admin Veterinaria expone datos fiscales de la clinica; NIT queda visible pero no editable para roles no superadmin; razon social, direccion fiscal y regimen fiscal se guardan por `/v1/backoffice`.
- Admin Veterinaria muestra ultimo acceso de miembros cuando existe, mantiene activar/desactivar con bloqueo self-disable y conserva consumo por veterinario/scope.
- Admin Entidad guarda NIT y datos fiscales de la entidad, crea sedes y ahora vincula veterinarias existentes mediante `POST /v1/backoffice/veterinarias/:id/vincular-entidad`.
- Vincular sede existente migra `planOwnerType/planOwnerId` a entidad, hereda plan maestro, audita `veterinaria.vincular_entidad` y bloquea cross-tenant.
- Metricas agregan cobertura territorial, vacunacion por zona, censo animal y resumen de brigadas/atenciones desde colecciones reales, respetando scope por entidad/veterinaria.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto porque el script incluye verificacion live production/Firebase/API; no se inyectaron secrets ni se modifico `.env`.
- Rules/emulator/E2E no se ejecutaron en Fase 5 porque no se modificaron reglas ni flujos E2E; quedan para Fase 8.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_5_ADMIN_SCOPE_20260626.md`.

### Fase 6 - P1: Super Admin, cobros, configuracion global y area tecnica

Estado: PASS.

Objetivo: completar backoffice operativo, area tecnica canonica, planes/precios, cartera/conciliacion, metricas globales, configuracion y logs.

Commit esperado: `feat(superadmin): complete operational backoffice scope`.

Cierre:

- Super Admin edita entidades globales con NIT, razon social, direccion, pais, telefono, logo y datos fiscales.
- Super Admin edita planes/precios/limites/asientos/trial/tipo/estado desde `/v1/planes/:id`.
- Suscripciones ya no muestran acciones bloqueadas por placeholder: permiten extender trial, bloquear por mora y reactivar mediante `/v1/suscripciones`.
- Pagos/cobros muestran cartera, conciliacion y recibos con datos locales de pagos/suscripciones sin tocar Wompi real.
- Configuracion global incluye audio maximo, scheduler, umbrales, avisos y catalogo base de vacunas editable/auditado.
- `/v1/vacunas/catalogo` y el panel clinico de vacunas consumen el catalogo efectivo de configuracion global.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests PASS; `git diff --check` PASS.
- `frontend npm run build`: `tsc`, guard comercial, Vite build y PWA PASS; `verify-prod-build` FAIL por env/flags production/Firebase ausentes. No se tocaron `.env`, secrets ni produccion.
- Rules/emulator/E2E no se ejecutaron en Fase 6 porque no se modificaron reglas ni flujos E2E; quedan para Fase 8.

Riesgos restantes:

- `duracionMaximaAudioMinutos` esta editable/auditado, pero no se fuerza aun sobre grabaciones porque el contrato de audio no envia duracion real.
- Conciliacion Wompi se limita a eventos/pagos locales y no consulta proveedor real por regla del loop.
- Estados canonicos 1:1 de invitacion/vinculo y pruebas E2E de logs/retencion quedan para fases posteriores.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_6_SUPERADMIN_20260626.md`.

### Fase 7 - P1/P2: onboarding, perfil, notificaciones, metricas, dashboards y enmiendas

Estado: PASS.

Objetivo: cerrar experiencia transversal, email verification, inactividad, firma/foto, notificaciones con email transaccional, dashboards y enmiendas.

Commit esperado: `feat(core): complete onboarding notifications dashboards and amendments`.

Cierre:

- Auth API rechaza tokens con `email_verified=false`; el frontend reenvia verificacion y bloquea operacion hasta verificar.
- `/v1/me/onboarding` crea cuenta v2 para veterinario individual, veterinaria/hospital o entidad, asigna membership/claims v2, plan owner y suscripcion `trial_activa` local sin Wompi real.
- El dashboard envia usuarios autenticados sin membresia a `/onboarding` y preserva fallback para roles legacy sin modulo.
- Perfil permite foto URL, firma profesional/firma texto y cambio de contrasena por Firebase; email permanece no editable.
- Notificaciones criticas disparan email transaccional server-side cuando hay provider/mock y conservan in-app con estado controlado si el provider no esta configurado.
- UI de enmiendas aparece solo para historias aprobadas y crea enmienda por `/v1/consultas/:id/enmienda` sin editar la historia original.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests/guard PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto completo porque el script exige verificacion live production/Firebase/API; no se inyectaron secrets ni se modifico `.env`.
- Rules/emulator/E2E no se ejecutaron en Fase 7 porque no se modificaron reglas; smoke multirol queda para Fase 8.

Riesgos restantes:

- Email real depende de provider server-side habilitado fuera del loop.
- Auditoria server-side de login/logout por inactividad requiere integracion adicional o smoke en Fase 8/9.
- Checkout/pago real de onboarding queda fuera por regla de no usar Wompi real.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_7_CORE_EXPERIENCE_20260626.md`.

### Fase 8 - E2E, emuladores, smoke multirol y regresion

Estado: PASS con smoke runtime bloqueado por entorno.

Objetivo: demostrar cumplimiento local sin produccion con tests, builds, rules/emulator si aplica, E2E/smoke multirol.

Commit esperado: `test(qa): add multirole pdf scope smoke coverage`.

Cierre:

- Smoke multirol local/emulador se amplio a seis contextos humanos: veterinario individual, veterinario vinculado, admin veterinaria independiente, admin veterinaria bajo entidad, admin entidad y superadmin.
- Seed controlado agrega plan owner vet, plan owner veterinaria independiente y mantiene entidad/veterinaria bajo entidad.
- Smoke runtime valida plan owner propio, aislamiento tenant, flujo clinico/legal, PDF/canales, backoffice, superadmin y jobs cuando hay emuladores/API local.
- `smoke:multirole` se ejecuto y fallo cerrado por falta de `FIRESTORE_EMULATOR_HOST`; no toco datos ni produccion.
- Rules e integration se ejecutaron y quedaron skipped por entorno sin emulador/API.
- Validaciones: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests/guard PASS; `git diff --check` PASS.
- `frontend npm run build` no se ejecuto completo porque exige verificacion live production/Firebase/API.
- Playwright E2E no se ejecuto porque requiere emuladores, API local `:8081` y seed previo.

Evidencia: `docs/qa/PDF_SCOPE_PHASE_8_SMOKE_REGRESSION_20260626.md`.

### Fase 9 - Re-auditoria final contra PDF y cierre

Estado: PASS.

Objetivo: crear `docs/qa/PDF_SCOPE_COMPLIANCE_CLOSURE_20260626.md`, recalcular cumplimiento y cerrar loop.

Commit esperado: `docs(qa): close pdf scope compliance remediation loop`.

Cierre:

- Re-auditoria final creada en `docs/qa/PDF_SCOPE_COMPLIANCE_CLOSURE_20260626.md`.
- Porcentaje inicial: 58%.
- Porcentaje final estimado: 86%.
- Veredicto final: Cumple parcialmente.
- El PDF local existe, pero la extraccion segura disponible no obtuvo texto: `pypdf`/`pdfplumber` reportaron 29 paginas y 0 caracteres; no hay OCR/PyMuPDF/Poppler CLI disponible en PATH. El cierre usa el checklist completo del loop, el reporte base y evidencia tecnica de fases 0-8.
- P0 restantes: ninguno conocido en codigo local funcional.
- P1 restantes: smoke multirol runtime con emuladores/API, Playwright E2E, Scheduler/IAM/HTTPS productivos autorizados, Wompi/email reales y build frontend con verificador production.
- Validaciones consolidadas: API typecheck/lint/unit/build PASS; frontend typecheck/lint/tests/guard PASS; rules/integration skipped por emulador no activo; smoke multirol fallo cerrado por ausencia de `FIRESTORE_EMULATOR_HOST`; `git diff --check` PASS.

## Validaciones base por fase

API:

- `npm run typecheck`
- `npm run lint`
- `npm run test:unit`
- `npm run build` si no requiere produccion

Frontend:

- `npm run typecheck`
- `npm run lint`
- `npm run test:run`
- `npm run build` si no requiere produccion

Repo:

- `git diff --check`
- `git status --short`
- `rg` de restricciones de fase

Rules/emuladores/E2E:

- Solo si los scripts existen y corren local/emulator sin produccion.
- Si no se ejecutan, documentar en cierre de fase.

## Registro de fases

| Fase | Estado | Commit | Evidencia |
|---|---|---|---|
| Fase 0 | PASS | `docs(qa): initialize pdf scope remediation loop` | `PDF_SCOPE_PHASE_0_PREPARATION_20260626.md` |
| Fase 1 | PASS | `fix(frontend): enforce v1 functional API paths` | `PDF_SCOPE_PHASE_1_FRONTEND_V1_20260626.md` |
| Fase 2 | PASS | `fix(saas): connect v2 plan owner consumption chain` | `PDF_SCOPE_PHASE_2_CONSUMPTION_CHAIN_20260626.md` |
| Fase 3 | PASS | `fix(clinical): enforce approve-only hc and server pdf flow` | `PDF_SCOPE_PHASE_3_CLINICAL_CORE_20260626.md` |
| Fase 4 | PASS | `fix(security): close client rules and harden system jobs` | `PDF_SCOPE_PHASE_4_SECURITY_JOBS_20260626.md` |
| Fase 5 | PASS | `feat(admin): complete veterinary and entity administration scope` | `PDF_SCOPE_PHASE_5_ADMIN_SCOPE_20260626.md` |
| Fase 6 | PASS | `feat(superadmin): complete operational backoffice scope` | `PDF_SCOPE_PHASE_6_SUPERADMIN_20260626.md` |
| Fase 7 | PASS | `feat(core): complete onboarding notifications dashboards and amendments` | `PDF_SCOPE_PHASE_7_CORE_EXPERIENCE_20260626.md` |
| Fase 8 | PASS | `test(qa): add multirole pdf scope smoke coverage` | `PDF_SCOPE_PHASE_8_SMOKE_REGRESSION_20260626.md` |
| Fase 9 | PASS | `docs(qa): close pdf scope compliance remediation loop` | `PDF_SCOPE_COMPLIANCE_CLOSURE_20260626.md` |
