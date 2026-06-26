# PDF Scope - Fase 4 Security, Rules, Auditoria y Jobs - 2026-06-26

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

Rama: `codex/pdf-scope-compliance-loop-20260626`.

Commit inicial de fase: `1d9aec8888fe6e1575371ecd8283da7685ed2fed`.

## Resultado

Estado: PASS.

Veredicto de fase: las escrituras funcionales directas desde cliente quedaron cerradas en Firestore para pacientes, consultas, citas, vacunas, brigadas y enmiendas. Storage impide PDFs cliente y endurece fotos de paciente con aislamiento por tenant y paciente existente. Jobs internos y auditoria quedaron verificados con tests existentes y rules/emulator.

## Archivos modificados

- `firestore.rules`
- `storage.rules`
- `api/test/rules/firestore.rules.spec.ts`
- `api/test/rules/storage.rules.spec.ts`
- `frontend/vitest.config.ts`
- `docs/qa/PDF_SCOPE_REMEDIATION_LOOP_20260626.md`
- `docs/qa/PDF_SCOPE_PHASE_4_SECURITY_JOBS_20260626.md`

## Firestore Rules

Estado: CUMPLE para cierre P0 de escrituras funcionales cliente.

Cambios:

- `pacientes`: lectura tenant/vet preservada; `create/update/delete` cliente cerrado.
- `consultas`: lectura tenant/vet preservada; `create/update/delete` cliente cerrado.
- `citas`: lectura tenant/vet preservada; `create/update/delete` cliente cerrado.
- `vacunas`: lectura tenant/vet preservada; `create/update/delete` cliente cerrado.
- `enmiendas`: lectura tenant/vet preservada; `create/update/delete` cliente cerrado.
- `brigadas`: lectura por lista de veterinarios preservada; `create/update/delete` cliente cerrado.

Evidencia:

- `firestore.rules`
- `api/test/rules/firestore.rules.spec.ts`
- Rules/emulator: `firebase emulators:exec --only firestore,storage "npm --prefix api run test:rules"` PASS, 50 tests.

## Storage Rules

Estado: CUMPLE parcialmente con excepciones permitidas por fase.

Cambios:

- `historiales/{orgId}/...`: escritura cliente sigue denegada; PDF oficial queda por API/Admin SDK.
- `fotos-pacientes/{orgId}/{pacienteId}/{fileName}`: requiere `orgId` en claims, paciente existente en Firestore con ese `orgId`, nombre `foto.<ext>` y content-type de imagen permitido.
- `fotos-pacientes/{uid}/{pacienteId}` legacy: conserva lectura compatible; nuevas escrituras y deletes cliente cerrados.
- Helpers de roles/logos ahora validan existencia de claims opcionales antes de leerlos.
- `audios/{uid}` y `logos/...` siguen permitidos bajo reglas acotadas por usuario/rol/tamano/content-type; son excepciones documentadas para flujos todavia aceptados.

Evidencia:

- `storage.rules`
- `api/test/rules/storage.rules.spec.ts`
- Tests nuevos: paciente inexistente deniega, nombre/svg deniega, legacy uid write deniega.

Riesgo restante:

- La foto de paciente sigue usando Storage directo, pero queda acotada a paciente ya creado por API y tenant validado. Un endpoint server-side de media puede mover este flujo a 100% API en Fase 7/9 si se decide cerrar tambien esta excepcion.

## Sistema Automatico

Estado: CUMPLE para los disparadores implementados y testeados.

Evidencia de codigo:

- `api/src/modules/plataforma/plataforma.controller.ts`: `POST /v1/sistema/jobs/run` protegido por `WorkerGuard`.
- `api/src/modules/plataforma/system-jobs.service.ts`: planifica y aplica eventos de suscripcion por vencer/vencida/bloqueada, trial finalizado, citas, vacunas, consumo 80/100/reset mensual e invitaciones expiradas.
- `api/src/modules/plataforma/notificaciones.service.ts`: dedupe por `dedupeKey`.
- `api/test/unit/plataforma.service.spec.ts`: cobertura de planificacion, aplicacion e idempotencia.
- `api/test/unit/worker.guard.spec.ts`: cobertura de `WorkerGuard`.
- `docs/RUNBOOK.md`: documenta scheduler local/Cloud Scheduler sin crear infraestructura real.

No se creo infraestructura real, scheduler, deploy ni IAM.

## Auditoria

Estado: CUMPLE parcialmente.

Evidencia de codigo:

- `api/src/modules/plataforma/auditoria.service.ts`: escritura backend-only, `retencionHasta` >= 12 meses.
- `api/src/modules/plataforma/plataforma.controller.ts`: consulta de auditoria solo admin/superadmin.
- `api/src/modules/consultas/consultas.service.ts`: audita SOAP/aprobacion.
- `api/src/modules/consultas/pdf.service.ts`: audita PDF y canales download/WhatsApp/email.
- `api/src/modules/saas/wompi.service.ts`: audita pagos confirmados/rechazados.
- `api/src/modules/saas/planes.service.ts`, `suscripciones.service.ts`, `pagos-config.service.ts`: auditan cambios SaaS.
- `api/src/modules/tenant/backoffice.service.ts` y `solicitudes-tecnicas.service.ts`: auditan acciones administrativas y area tecnica.

Riesgo restante:

- Login/logout auditables no se cerraron en esta fase salvo eventos existentes en auditoria/listado; si el PDF exige trazabilidad exhaustiva de sesion, queda para Fase 7 con inactividad/email verification.

## Validaciones

Comandos ejecutados:

- `npm --prefix api run typecheck` PASS.
- `npm --prefix api run lint` PASS con 3 warnings preexistentes.
- `npm --prefix api run test:unit` PASS, 45 suites, 501 tests.
- `npm --prefix api run build` PASS.
- `firebase emulators:exec --only firestore,storage "npm --prefix api run test:rules"` PASS, 2 suites, 50 tests.
- `npm --prefix frontend run typecheck` PASS.
- `npm --prefix frontend run lint` PASS con 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`.
- `npm --prefix frontend run test:run` PASS, 83 files, 361 tests.
- `git diff --check` PASS con avisos CRLF solamente.
- `git status --short` verificado.

No ejecutado:

- `npm --prefix frontend run build`: no se ejecuto porque el script incluye `scripts/verify-prod-build.mjs` y exige configuracion live production/Firebase/API. No se inyectaron secrets ni se modifico `.env`.
- E2E Playwright/smoke multirol: reservado para Fase 8.

## Gate Fase 4

- Rules tests pasan con emuladores locales.
- Jobs tienen tests idempotentes existentes y PASS.
- Auditoria cubre disparadores criticos implementados; login/logout exhaustivo queda como riesgo P1/P2 para Fase 7.
- No se usaron permisos amplios por comodidad.
- No hubo deploy, push, merge, produccion, secrets ni `.env`.
- Cambios preexistentes `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/` no se tocaron ni se preparan para commit.

