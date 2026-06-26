# Controlled multirole smoke plan - Vethos AI / VetIA

Fecha: 2026-06-21  
Rama base: `codex/p0-clinical-legal-vethos-20260621`  
Rama de trabajo: `codex/p0-smoke-multirol-vethos-20260621`  
Alcance: cierre local/controlado de `DEMO-002` sin deploy, push, secretos, cuentas reales ni escrituras productivas.

## Inventario actual

| Area | Estado observado | Archivos/comandos |
|---|---|---|
| Firebase emulators | Configurados para Auth, Firestore, Storage, Functions y UI. | `firebase.json`, `firestore.rules`, `storage.rules` |
| Seed local existente | Existe seed minimo de un veterinario legacy/local y seed legacy de ejemplo; ambos fallan cerrado sin emulador. | `api/scripts/seed-e2e-local.ts`, `api/scripts/seed-emulator.ts` |
| Usuarios demo existentes | El seed multirole controlado cubre vet individual, vet vinculado, admin veterinaria independiente, admin veterinaria bajo entidad, admin entidad y superadmin V2. | `api/scripts/seed-smoke-multirole.ts`, `api/scripts/smoke-multirole-fixture.ts` |
| API local | Nest arranca con `npm run start:dev --prefix api`; contrato publico bajo `/v1`; requiere emuladores para smoke sin prod. | `api/src/main.ts`, `api/package.json` |
| Frontend local | Vite con proxy/e2e y flags `/v1`; Playwright ya existe. | `frontend/playwright.config.ts`, `frontend/package.json` |
| Playwright | Hay e2e de login, roles, IA mock y flujo clinico, pero no hay smoke multirole con dataset V2 real del emulador. | `frontend/e2e/*` |
| Smoke API existente | Existe smoke de health y runtime smoke de veterinario parcial. | `api/scripts/smoke.ts`, `api/scripts/e2e-runtime-smoke.ts` |
| Jobs/sistema | Existe `/v1/sistema/jobs/run` protegido por `WorkerGuard`; el servicio permite fecha inyectada solo a nivel metodo, no por endpoint. | `api/src/modules/plataforma/system-jobs.service.ts`, `api/src/modules/ia/worker.guard.ts` |

## Levantar emuladores

Desde la raiz del repo:

```powershell
firebase emulators:start --only auth,firestore,storage
```

Variables locales esperadas:

```powershell
$env:GCLOUD_PROJECT="vethosia-production"
$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
$env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
$env:STORAGE_EMULATOR_HOST="127.0.0.1:9199"
```

El uso del project id historico solo identifica el emulador local; no autoriza escrituras productivas si los hosts de emulador estan definidos.

## Levantar API local

Desde la raiz del repo:

```powershell
$env:PORT="8081"
$env:GCLOUD_PROJECT="vethosia-production"
$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
$env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
$env:STORAGE_EMULATOR_HOST="127.0.0.1:9199"
$env:IA_MOCK="true"
$env:STT_PROVIDER="mock"
$env:LLM_PROVIDER="mock"
$env:EMAIL_MOCK="true"
$env:IA_WORKER_SECRET="local-worker-secret-not-production-2026"
npm run start:dev --prefix api
```

## Levantar frontend local

Playwright levanta Vite automaticamente en `127.0.0.1:5174` con flags API activos:

```powershell
npm run e2e --prefix frontend
```

Para smoke manual:

```powershell
npm run dev --prefix frontend -- --port 5174 --strictPort --host 127.0.0.1
```

Flags locales esperados:

```powershell
VITE_USE_FIREBASE_EMULATORS=true
VITE_API_BASE_URL=
VITE_USE_API_IA=true
VITE_USE_API_HC=true
VITE_USE_API_DOCS=true
VITE_USE_API_CRUD=true
VITE_EMAIL_REAL_ENABLED=false
```

## Dataset controlado requerido

El seed multirole debe crear solo datos sinteticos en emulador:

| Recurso | Requisito |
|---|---|
| Entidad | `ent_smoke_vethos_20260621`, estado activa, plan owner entidad. |
| Veterinaria | `vetclin_smoke_vethos_20260621`, asociada a la entidad, logo fallback documentado o logo local resoluble si existe. |
| Usuarios Auth | `veterinario_individual`, `veterinario`, `admin_veterinaria_independiente`, `admin_veterinaria`, `admin_entidad`, `superadmin`; passwords locales no productivas. |
| Claims V2 | `role`, `accountId`, `entidadId`, `veterinariaId`, `planOwnerId`, `membershipId`, `v=2`; superadmin debe funcionar con `role="superadmin"` sin depender de `rol`. |
| Perfil veterinario | Matricula profesional y firma textual/profesional validas. |
| Paciente | Paciente sintetico con propietario, telefono y email de prueba. |
| Consulta | Borrador con SOAP suficiente para aprobacion y PDF oficial. |
| Consumo/suscripcion | Cupo disponible para aprobar y auditar consumo. |
| Jobs | Vacuna vencida/proxima, invitacion expirada y consumo/notificacion controlados. |

## Usuarios locales previstos

Los usuarios deben documentarse en `docs/qa/SMOKE_MULTIROL_USERS.md`. Cualquier password versionado debe estar marcado como local/emulador/no productivo y no debe reutilizar valores de `.env.e2e.local`.

## Cobertura del smoke

| Bloque | Cubre |
|---|---|
| Veterinario individual | Login/token emulator, `/v1/me`, plan owner propio `vet`, suscripcion trial y aislamiento frente a paciente de veterinaria vinculada. |
| Veterinario | Login/token emulator, `/v1/me`, paciente demo, consulta demo, aprobacion, `numeroHC`, PDF oficial, download, WhatsApp auditado, email mock auditado. |
| Admin Veterinaria independiente | `/v1/me`, backoffice de veterinaria propia, miembros, suscripcion con `planOwnerType=veterinaria`, aislamiento frente a entidad. |
| Admin Veterinaria | `/v1/me`, backoffice de veterinaria, miembros, consumo, bloqueo de rutas superadmin. |
| Admin Entidad | `/v1/me`, backoffice entidad, veterinarias, miembros, consumo agregado disponible, bloqueo de rutas superadmin. |
| Superadmin | `/v1/me` con `role="superadmin"`, backoffice global, entidades, veterinarias, usuarios/miembros, auditoria; sin tenant normal obligatorio. |
| Sistema | `/v1/sistema/jobs/run` con `x-worker-secret` local, eventos de vacunas/invitaciones/consumo, auditoria `job.sistema`. |
| Cliente comercial | `guard-commercial-client-boundaries` debe pasar; flujos comerciales deben usar `/v1`, no Cloud Functions legacy. |

## Fuera de alcance de este P0

- Smoke live contra produccion o cuentas reales.
- Cloud Scheduler real, OIDC real o Cloud Tasks real.
- Wompi comercial, checkout sandbox/productivo y conciliacion.
- P1 de metricas, agenda, brigadas, UI/UX, Storybook o Lighthouse.
- Eliminacion completa del legacy Firestore cliente; el guard debe seguir bloqueando expansion no documentada.

## Criterio de cierre local

`DEMO-002` solo puede pasar a completo local/controlado si:

1. El seed multirole corre contra emuladores y falla cerrado sin `FIRESTORE_EMULATOR_HOST` y `FIREBASE_AUTH_EMULATOR_HOST`.
2. El smoke usa tokens del Auth emulator y endpoints `/v1`.
3. Se valida `role="superadmin"` en claims V2.
4. Se aprueba una consulta con HC atomico y PDF oficial con contrato clinico legal.
5. Se auditan `download`, `whatsapp` y `email`.
6. Se ejecuta el job controlado sin Scheduler/GCP.
7. La evidencia final incluye comandos, resultados y riesgos residuales.
