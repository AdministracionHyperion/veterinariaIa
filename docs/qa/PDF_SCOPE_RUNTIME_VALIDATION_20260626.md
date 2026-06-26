# PDF Scope Runtime Validation - 2026-06-26

## Resumen ejecutivo

Validacion runtime local/controlada posterior al loop de remediacion PDF Scope.

- Rama validada: `codex/pdf-scope-compliance-loop-20260626`
- Commit inicial requerido: `067c53ef491dce84c14eed22b3271e6a8a52ddfc`
- HEAD al inicio del precheck: `067c53ef491dce84c14eed22b3271e6a8a52ddfc`
- Veredicto previo: `Cumple parcialmente`
- Porcentaje previo: `86%`
- Porcentaje posterior estimado: `92%`
- Veredicto posterior: `Cumple parcialmente`

No se declara "Cumple el PDF" porque siguen sin validarse elementos que dependen de autorizacion o infraestructura real: HTTPS/Hosting/Cloud Run productivos, Cloud Scheduler/IAM/OIDC real, Wompi sandbox/real y proveedor real de email. La validacion runtime local con emuladores, mocks y datos sinteticos si quedo en PASS.

## Alcance y restricciones cumplidas

- Deploy ejecutado: NO
- Push ejecutado: NO
- Merge ejecutado: NO
- Produccion tocada: NO
- Secrets tocados: NO
- `.env` tocado: NO
- Wompi real usado: NO
- Email real usado: NO
- IA real usada: NO
- Datos reales usados: NO
- Cambios preexistentes `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/` incluidos en commit: NO

## Fase A - Precheck

Estado: PASS

Evidencia:

- `git branch --show-current`: `codex/pdf-scope-compliance-loop-20260626`
- `git rev-parse HEAD`: `067c53ef491dce84c14eed22b3271e6a8a52ddfc`
- `git status --short` mostro cambios preexistentes no tocados: `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/`.
- Reportes QA de entrada leidos:
  - `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`
  - `docs/qa/PDF_SCOPE_REMEDIATION_LOOP_20260626.md`
  - `docs/qa/PDF_SCOPE_COMPLIANCE_CLOSURE_20260626.md`
  - `docs/qa/PDF_SCOPE_PHASE_8_SMOKE_REGRESSION_20260626.md`

## Fase B - Frontend build controlado

Estado: PASS controlado

Evidencia:

- `npm --prefix frontend run typecheck`: PASS
- `npm --prefix frontend run guard:commercial-client-boundaries`: PASS
- `npx vite build --mode production` con variables `VITE_*` dummy/publicas de proceso: PASS
- `node scripts/verify-prod-build.mjs` contra el bundle dummy/local: FAIL esperado. Rechazo por `127.0.0.1`, Firebase dummy y API no productiva. No se debilito el guard productivo.

Riesgo restante:

- `npm run build` completo con verificador productivo requiere variables publicas reales/autorizadas y URL productiva permitida. Queda pendiente para un smoke de infraestructura autorizado.

## Fase C - Firebase emulators / rules

Estado: PASS

Evidencia:

- Comando: `firebase emulators:exec --project vetia-rules-test --only firestore,storage "npm --prefix api run test:rules"`
- Resultado: PASS, 2 suites / 50 tests.
- Firestore rules: PASS.
- Storage rules: PASS.

Ajuste realizado:

- `api/test/rules/storage.rules.spec.ts` usa `PROJECT_ID=vetia-rules-test` y timeout de 30s para alinear Storage rules con Firestore emulator. No se relajo ninguna regla.

## Fase D - Smoke multirol con emuladores

Estado: PASS

Evidencia:

- Comando ejecutado con emuladores Auth/Firestore/Storage, API local `:8081`, `IA_MOCK=true`, `EMAIL_MOCK=true`, `WOMPI_MOCK=true` y worker secret dummy:
  - `npm --prefix api run seed:smoke-multirole`
  - `npm --prefix api run smoke:multirole`
- Resultado reportado por el smoke:
  - Veterinario individual login + plan propio OK.
  - Veterinario vinculado: paciente/consulta/aprobacion/HC/PDF OK.
  - Admin Veterinaria independiente OK.
  - Admin Veterinaria bajo entidad OK.
  - Admin Entidad OK.
  - Superadmin OK.
  - Sistema/jobs OK.
- WorkerGuard validado en el smoke:
  - Sin `x-worker-secret`: 401.
  - Secret incorrecto: 401.
  - Secret dummy local correcto: 200 y jobs ejecutados.

Riesgo restante:

- El smoke usa datos sinteticos y emuladores. No valida Cloud Scheduler/IAM/OIDC/HTTPS productivos.

## Fase E - Playwright E2E controlado

Estado: PASS

Evidencia:

- Comando: `firebase emulators:exec --project vetia-e2e-test --only auth,firestore,storage "powershell -NoProfile -ExecutionPolicy Bypass -File <temp>/vetia-runtime-e2e.ps1"`
- Dentro del script temporal:
  - `npm --prefix api run seed:e2e-local`
  - API local `npm --prefix api run start:dev` en `127.0.0.1:8081`
  - `npm --prefix frontend run e2e -- smoke.spec.ts roles-principales.spec.ts flujo-principal.spec.ts deep-flows.spec.ts ia-mock-local.spec.ts --workers=1`
- Resultado: PASS, 14/14 tests.

Cobertura E2E validada:

- Login email/password contra Auth emulator.
- Dashboard/menus por rol.
- Paciente.
- Cita y atencion.
- Consulta borrador.
- IA mock.
- SOAP visible.
- Aprobar consulta.
- Numero HC.
- PDF server-side.
- Email demo sin proveedor real.
- WhatsApp auditado por `/v1/consultas/:id/whatsapp`.
- Admin Veterinaria.
- Admin Entidad.
- Superadmin.

Ajustes realizados:

- `api/scripts/seed-e2e-local.ts`: seed E2E local V2 con veterinaria sintetica, suscripcion activa, claims V2, matricula y firma profesional para permitir PDF oficial sin relajar contrato.
- `frontend/e2e/ia-mock-local.spec.ts`: actualiza expectativa de dashboard y valida WhatsApp por endpoint auditado `/whatsapp`.
- `frontend/e2e/roles-principales.spec.ts`: actualiza expectativas de UI por rol a los centros operativos actuales.
- `frontend/e2e/deep-flows.spec.ts`: selecciona tabs antes de interactuar con campos ocultos.

Riesgo restante:

- La suite paso con `--workers=1`. El modo paralelo default puede producir flakiness por fixture/login compartidos. Para CI, fijar workers o aislar usuarios por spec.

## Fase F - Scheduler/IAM/HTTPS sin produccion

Estado: PASS local / NO VERIFICABLE productivo

Evidencia local:

- `api/src/modules/plataforma/plataforma.controller.ts` expone `POST /v1/sistema/jobs/run` protegido por `WorkerGuard`.
- `api/src/modules/ia/worker.guard.ts` falla cerrado en produccion si falta `IA_WORKER_SECRET` fuerte.
- `api/test/unit/worker.guard.spec.ts` y `api/test/unit/plataforma.service.spec.ts` cubren rechazo sin secreto, secreto corto y fail-closed en produccion.
- Smoke multirol valido localmente el endpoint jobs con secreto dummy.

Checklist productivo pendiente:

- Confirmar Cloud Scheduler target hacia `https://<cloud-run-url>/v1/sistema/jobs/run`.
- Confirmar autenticacion productiva aprobada: OIDC/IAM o header secret gestionado por Secret Manager.
- Confirmar HTTPS en Hosting y Cloud Run.
- Confirmar Cloud Run ingress/invoker segun decision de arquitectura.
- Confirmar logs y alertas del job.
- Confirmar que no se ejecutan jobs contra datos reales sin ventana de QA aprobada.

## Fase G - Wompi/email mock vs real

Estado: PASS mock / NO VERIFICABLE real

Evidencia:

- `npm --prefix api run test:unit`: PASS, incluye `wompi.service.spec.ts`, `pagos-config.service.spec.ts`, `email.service.spec.ts` y `consultas.email.controller.spec.ts`.
- E2E y smoke se ejecutaron con `EMAIL_MOCK=true` y `WOMPI_MOCK=true`.
- No se usaron claves reales.
- No se tocaron secretos ni `.env`.

Checklist real pendiente:

- Wompi sandbox autorizado con llaves sandbox.
- Webhook URL sandbox apuntando a revision controlada.
- Validacion de firma de evento.
- Pago aprobado/rechazado/pendiente.
- Recibo generado.
- Idempotencia de webhook.
- SendGrid/SMTP sandbox.
- Rebotes y errores.
- Dedupe de email transaccional.
- Opt-in/opt-out si aplica legalmente.

## Validaciones finales

| Area | Resultado |
| --- | --- |
| API typecheck | PASS |
| API lint | PASS con 2 warnings preexistentes en `api/src/modules/saas/wompi.service.ts` |
| API unit | PASS, 45 suites / 512 tests |
| API build | PASS |
| Frontend typecheck | PASS |
| Frontend lint | PASS |
| Frontend tests | PASS, 84 files / 368 tests |
| Frontend guard boundaries | PASS |
| Frontend build controlado | PASS |
| Frontend production verifier con dummy/local | FAIL esperado, guard productivo activo |
| Rules/emulator | PASS, 2 suites / 50 tests |
| Smoke multirol | PASS |
| Playwright E2E | PASS, 14/14 tests |
| Worker/Scheduler local | PASS local |
| Wompi mock | PASS via unit/smoke |
| Email mock | PASS via unit/smoke/E2E |

## Porcentaje re-auditado

Estimacion anterior: `86%`

Estimacion posterior: `92%`

Motivo del incremento:

- Build frontend controlado ya ejecutado.
- Rules/emulator ya ejecutado y verde.
- Smoke multirol local/emulator ya ejecutado y verde.
- Playwright E2E controlado ya ejecutado y verde.
- WorkerGuard/jobs locales validados con secreto dummy.
- Wompi/email mock separados claramente de validacion real.

Limites de la estimacion:

- No se valida produccion.
- No se valida HTTPS real.
- No se valida Scheduler/IAM/OIDC real.
- No se valida Wompi sandbox/real.
- No se valida email real.

## P0 restantes

- Ninguno conocido en codigo local funcional.

## P1 restantes

- Verificar `npm run build` completo con variables publicas productivas reales/autorizadas y `verify-prod-build`.
- Validar HTTPS/Hosting/Cloud Run productivos con smoke controlado autorizado.
- Validar Cloud Scheduler/IAM/OIDC o decision formal de header secret productivo.
- Validar Wompi sandbox/real: webhook, firma, estados y recibos.
- Validar proveedor real de email: envio, error, rebote, dedupe.
- Aislar Playwright para ejecucion paralela o fijar `--workers=1` en CI/smoke runtime.

## P2 restantes

- Visual regression ampliada multirol.
- Performance y particion de bundle frontend.
- Dunning/DIAN avanzado si entra en fase posterior.
- Observabilidad productiva de jobs, pagos y emails con alertas.
- Smoke productivo con cuentas no cliente y datos sinteticos aprobados.

## Comandos ejecutados

- `git branch --show-current`
- `git rev-parse HEAD`
- `git status --short`
- `rg` sobre configuracion, WorkerGuard, Scheduler, Wompi/email y scripts.
- `npm --prefix frontend run typecheck`
- `npm --prefix frontend run lint`
- `npm --prefix frontend run test:run`
- `npm --prefix frontend run guard:commercial-client-boundaries`
- `npx vite build --mode production` con `VITE_*` dummy/publicas de proceso.
- `node scripts/verify-prod-build.mjs` con bundle dummy/local.
- `npm --prefix api run typecheck`
- `npm --prefix api run lint`
- `npm --prefix api run test:unit`
- `npm --prefix api run build`
- `firebase emulators:exec --project vetia-rules-test --only firestore,storage "npm --prefix api run test:rules"`
- `firebase emulators:exec --project vetia-smoke-test --only auth,firestore,storage "<seed smoke + API local + smoke:multirole>"`
- `firebase emulators:exec --project vetia-e2e-test --only auth,firestore,storage "powershell -NoProfile -ExecutionPolicy Bypass -File <temp>/vetia-runtime-e2e.ps1"`
- `git diff --check`

## Archivos modificados o creados

- `api/scripts/seed-e2e-local.ts`
- `api/test/rules/storage.rules.spec.ts`
- `frontend/e2e/ia-mock-local.spec.ts`
- `frontend/e2e/roles-principales.spec.ts`
- `frontend/e2e/deep-flows.spec.ts`
- `docs/qa/PDF_SCOPE_RUNTIME_VALIDATION_20260626.md`

## Veredicto final de esta validacion

`Cumple parcialmente`

El repositorio queda sin P0 conocidos en codigo local funcional y con los principales P1 runtime locales cerrados. No alcanza 100% ni "Cumple el PDF" porque las validaciones productivas reales siguen fuera de alcance por las reglas absolutas del ejercicio.
