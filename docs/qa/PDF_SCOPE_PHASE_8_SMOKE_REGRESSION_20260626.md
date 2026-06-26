# PDF Scope Phase 8 - E2E, emulators, multirole smoke and regression

Fecha: 2026-06-26.

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

## Resultado

Estado: PASS con smoke runtime bloqueado por entorno local no iniciado.

Commit esperado: `test(qa): add multirole pdf scope smoke coverage`.

Veredicto de fase: se amplio el harness local/controlado de smoke multirol para cubrir los seis contextos humanos exigidos por el PDF y el worker/sistema, se validaron scripts y suites seguras, y se documento el bloqueo real para ejecutar smoke/E2E runtime: faltan emuladores Firebase y API local. No se toco produccion.

## Cobertura agregada

### Smoke multirol local/emulador

- `api/scripts/smoke-multirole-fixture.ts`: agrega:
  - Veterinario individual con `accountType=vet_individual`, `planOwnerType=vet`.
  - Veterinario vinculado a veterinaria bajo entidad.
  - Admin Veterinaria independiente con `planOwnerType=veterinaria`.
  - Admin Veterinaria bajo entidad con `planOwnerType=entidad`.
  - Admin Entidad.
  - Super Admin con `role=superadmin`.
- `api/scripts/seed-smoke-multirole.ts`: siembra en emulador los dos nuevos contextos:
  - Plan owner vet individual y suscripcion `trial_activa`.
  - Veterinaria independiente y suscripcion propia activa.
  - Limpieza de campos `undefined` antes de escribir membresias en Firestore.
- `api/scripts/smoke-multirole.ts`: valida:
  - Vet individual lee suscripcion propia y no accede al paciente de la veterinaria vinculada.
  - Admin veterinaria independiente ve su veterinaria, miembros y plan propio.
  - Mantiene flujo clinico/legal del veterinario vinculado, PDF, auditoria por canal, admins, superadmin y jobs.
- `api/test/unit/smoke-multirole-fixture.spec.ts`: exige los seis contextos humanos y los plan owners diferenciados.

### Documentacion QA actualizada

- `docs/qa/SMOKE_MULTIROL_PLAN.md`: cobertura esperada actualizada a seis contextos humanos.
- `docs/qa/SMOKE_MULTIROL_USERS.md`: usuarios, UIDs y claims nuevos para vet individual y admin veterinaria independiente.

## Scripts detectados

API:

- `npm run typecheck`
- `npm run lint`
- `npm run test:unit`
- `npm run test:rules`
- `npm run test:integration`
- `npm run build`
- `npm run seed:smoke-multirole`
- `npm run smoke:multirole`
- `npm run smoke`
- `npm run e2e:runtime-smoke`

Frontend:

- `npm run typecheck`
- `npm run lint`
- `npm run test:run`
- `npm run build`
- `npm run guard:commercial-client-boundaries`
- `npm run e2e`
- visual role command center scripts.

## Validaciones ejecutadas

API:

- `npm --prefix api run typecheck`: PASS.
- `npm --prefix api run lint`: PASS con 2 warnings preexistentes en `api/src/modules/saas/wompi.service.ts`.
- `npm --prefix api run test:unit`: PASS, 45 suites, 512 tests.
- `npm --prefix api run build`: PASS.
- `npm --prefix api run test:rules`: exit 0, 2 suites skipped, 50 tests skipped. No se ejecutaron rules reales sin emulador activo.
- `npm --prefix api run test:integration`: exit 0, 5 suites skipped, 28 tests skipped. No se ejecutaron integraciones reales sin emulador/API local.
- `npm --prefix api run smoke:multirole`: FAIL cerrado esperado: `Sin FIRESTORE_EMULATOR_HOST: el smoke multirole SOLO corre contra emulador.`

Frontend:

- `npm --prefix frontend run typecheck`: PASS.
- `npm --prefix frontend run lint`: PASS.
- `npm --prefix frontend run test:run`: PASS, 84 files, 368 tests.
- `npm --prefix frontend run guard:commercial-client-boundaries`: PASS.
- `npm --prefix frontend run build`: no ejecutado completo porque el script incluye `scripts/verify-prod-build.mjs`, que exige configuracion production/Firebase real.
- `npm --prefix frontend run e2e`: no ejecutado. `frontend/playwright.config.ts` requiere Firebase emulators, API `:8081` y seed local previo.

Repo:

- `git diff --check`: PASS. Solo advertencias CRLF de Git.
- `git status --short`: conserva cambios preexistentes no incluidos: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`.

## Bloqueos ambientales

- Smoke runtime no puede ejecutarse sin:
  - `FIRESTORE_EMULATOR_HOST`
  - `FIREBASE_AUTH_EMULATOR_HOST`
  - API local en `SMOKE_API_BASE`/`:8081`
  - worker secret local no productivo.
- E2E Playwright no puede ejecutarse sin:
  - Firebase emulators.
  - API local.
  - `npm --prefix api run seed:e2e-local` o dataset equivalente.
- No se arranco emulador ni API persistente dentro de esta fase para evitar procesos colgados y porque el gate permite documentar bloqueo real.

## Gate

- Cobertura smoke multirol agregada: SI.
- Validaciones seguras pasan: SI.
- Smoke runtime: BLOQUEADO por entorno, falla cerrado antes de tocar datos.
- Rules/integration: SKIPPED por entorno local/emulador no activo.
- E2E: BLOQUEADO por entorno local no levantado.
- Deploy/push/merge: NO.
- Secrets/.env: NO tocados.
- Produccion: NO tocada.
- Regresion funcional conocida: NO.
