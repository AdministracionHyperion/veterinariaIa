# AI Handoff — Vethos AI (local)

## Contexto operativo

- **Sin permisos para push/PR.** Todo queda local.
- **Rama local:** `local/vetia-stabilization`
- **Marca visible:** **Vethos AI** (IDs técnicos `vethosia-production`, servicio `vetia-api` sin cambio).
- **Patch:** `vetia-local-fixes.patch` (sin `api/.env` ni `frontend/.env.local`)

## Stack local

| Servicio | URL |
|----------|-----|
| Emulator UI | http://127.0.0.1:4000 |
| API | http://127.0.0.1:8081/v1/health |
| Frontend | http://127.0.0.1:5173 |

## Env local (NO commitear)

| Archivo | Flags clave |
|---------|-------------|
| `api/.env` | `IA_MOCK=true`, `EMAIL_MOCK=true`, emuladores, `PORT=8081` |
| `frontend/.env.local` | `VITE_USE_API_IA/HC/DOCS/CRUD=true`, emuladores Firebase |

## Seed E2E (tenant)

`cd api && npm run seed:e2e-local` → `vet@vetia.local` / `VetIA-Local-2026!`

Crea usuario Auth + `org-e2e-local` + miembro + custom claims `{ orgId, rol: 'vet' }`.
Requiere emuladores Auth/Firestore activos.

## Playwright tenant E2E

`cd frontend && npm run e2e` levanta Vite en **:5174** con flags tenant inyectados
(`VITE_USE_API_CRUD=true`, emuladores, API IA/HC/DOCS). Spec: `e2e/ia-mock-local.spec.ts`.

Prerrequisitos: emuladores Firebase, API `:8081` (`IA_MOCK`, `EMAIL_MOCK`), seed E2E.

CRUD consultas con `VITE_USE_API_CRUD=true`: POST/GET/PATCH/DELETE `/v1/consultas`; aprobación **solo** vía `POST /v1/consultas/:id/aprobar` (consumo + auditoría + peso/talla). PATCH rechaza `estado: 'aprobada'` (400) y consultas ya aprobadas son inmutables (enmienda vía `POST /enmienda`). DELETE hard-delete borradores; aprobada → 400.

Dashboard y Pacientes consumen citas vía `listarCitas()` (`/v1/citas`); sin lecturas Firestore directas en esas pantallas.

Con `VITE_USE_API_CRUD=true`, perfil veterinario y contexto auth vía `GET/PATCH /v1/me` (incluye validación whitelist server-side); Brigadas vía `GET/POST/PATCH /v1/brigadas`. Legacy Firestore en rama flag off.

## Validaciones verdes

| Flujo | Tests |
|-------|-------|
| IA mock | `e2e-runtime-smoke`, Playwright |
| PDF server-side | `POST /pdf` genera en Storage; descarga siempre vía `GET /pdf/download` (proxy autenticado, prod y emulador). **PDF oficial = server-side**; jsPDF cliente es fallback legacy (mismo branding Vethos AI). PDFs ya subidos a Storage **no se regeneran solos** — hay que re-exportar desde consulta aprobada. |
| Email mock | `EMAIL_MOCK=true`, `POST /email`, Playwright botón email |
| WhatsApp + PDF | `sharing.test.ts`, Playwright popup WhatsApp |
| API unit | `npm run test:unit` — 190/190 |
| API integration consultas | `consultas.integration.spec.ts` — **12/12** (requiere emuladores; ver abajo) |
| API integration me | `me.integration.spec.ts` — **7/7** (GET/PATCH perfil, whitelist vacía/permitida/denegada/doc ausente) |
| API integration brigadas | `brigadas.integration.spec.ts` — **4/4** (CRUD tenant, cross-tenant 403) |
| Frontend unit | `npm run test:run` — 148/148 |

## Integration consultas (emuladores)

Requisito: `firebase emulators:start --only firestore,auth,storage --project vethosia-production`

PowerShell desde `api/`:

```powershell
$env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
$env:STORAGE_EMULATOR_HOST="http://127.0.0.1:9199"
$env:GCLOUD_PROJECT="vethosia-production"
npm run test:integration -- consultas.integration
npm run test:integration -- me.integration
npm run test:integration -- brigadas.integration
```

Sin `FIRESTORE_EMULATOR_HOST` + `FIREBASE_AUTH_EMULATOR_HOST` el spec queda **skipped** (`describe.skip`).
Cubre POST/PATCH/DELETE/aprobar incl. DELETE tenant OK, cross-tenant 403, 404, aprobada bloqueada.

## Email mock

- Env: `EMAIL_MOCK=true` (fail-closed en prod)
- Respuesta: `{ success: true, mock: true, messageId: "mock-..." }`
- Sin SendGrid/SMTP; log con destinatario/paciente/pdf (ruta resumida)
- UI: consulta aprobada + `propietario.email` + `VITE_USE_API_DOCS=true`

## WhatsApp local

- Botón **Enviar WhatsApp** → `wa.me` (redirect a `api.whatsapp.com` en desktop)
- PDF vía `POST /pdf`; mensaje incluye URL `/pdf/download`
- País default `57`; sin teléfono → alerta (no crash)
- Commit base: `chore: stabilize local VetIA e2e mock flows` (`4b81fe8`)

## Higiene patch

`.gitignore` cubre `.env*`, logs Firebase, `test-results/`, `e2e-screenshots/`, `vetia-local-fixes.patch`.

## Producción Firebase (`vethosia-production`)

| Recurso | Estado |
|---------|--------|
| Project ID | `vethosia-production` |
| Web App | `Vethosia Web` (`1:306398232425:web:3d5edaa1dda496e4f2c7f8`) |
| Storage | `vethosia-production.firebasestorage.app` |
| Firestore | `(default)`, Standard, `us-central1` |
| Hosting | **desplegado 2026-06-16** — `https://vethosia-production.web.app` |
| Auth | Email/Password habilitado |
| Plan | Blaze |
| Reglas desplegadas | **2026-06-16** — `firestore.rules`, `firestore.indexes.json`, `storage.rules` |

Comando usado:
`firebase deploy --only firestore:rules,firestore:indexes,storage --project vethosia-production`

## Infra GCP API (Cloud Run desplegado 2026-06-16)

| Recurso | Estado |
|---------|--------|
| gcloud project | `vethosia-production` |
| APIs | Run, Cloud Build, Artifact Registry, Secret Manager, Cloud Tasks, IAM Credentials |
| Cloud Tasks | `vetia-ia` @ `us-central1` (RUNNING) |
| Artifact Registry | `vethosia-api` (Docker, `us-central1`) |
| Imagen | `us-central1-docker.pkg.dev/vethosia-production/vethosia-api/vetia-api:latest` |
| Secret Manager | `GEMINI_API_KEY`, `IA_WORKER_SECRET`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` — v1/v2 enabled |
| Cloud Run | **`vetia-api`** @ `us-central1` — rev **`vetia-api-00011-9pt`** (integración final: vacunas, PDF premium, RBAC) |
| URL temporal | `https://vetia-api-306398232425.us-central1.run.app` |
| Service account | `vetia-api-sa@vethosia-production.iam.gserviceaccount.com` |
| IAM SA | `datastore.user`, `firebaseauth.admin`, `storage.objectAdmin`, `cloudtasks.enqueuer`, `secretmanager.secretAccessor`; **`serviceAccountTokenCreator` sobre sí misma** (signed URLs Storage) |
| IAM Run | `vetia-api-sa` → `run.invoker` (Cloud Tasks OIDC); ingress HTTP con **`--no-invoker-iam-check`** (org policy bloquea `allUsers`) |
| Perfil IA prod | `STT_PROVIDER=openai`, `LLM_PROVIDER=anthropic` (defaults: `gpt-4o-transcribe`, `claude-sonnet-4-6`); `GEMINI_API_KEY` montada como fallback |
| IA fix 2026-06-16 | Smoke falló con **413 PayloadTooLarge** en `/v1/ia/transcribir` (audio base64); API ahora acepta body JSON hasta **50mb** |
| Worker URL | `https://vetia-api-306398232425.us-central1.run.app/v1/ia/procesar` (+ `CLOUD_TASKS_INVOKER_SA`) |
| Health | `GET /v1/health` → `{ status: "ok" }` **sin token**; `/v1/me` → **401** sin Bearer |

## Firebase Hosting (frontend prod)

- **Desplegado 2026-06-16** → `https://vethosia-production.web.app` / `https://vethosia-production.firebaseapp.com`
- **Fix PDF 2026-06-16:** descarga vía `GET /pdf/download` (no `fetch` a signed URL GCS; evita CORS bucket)
- **Agenda vinculada 2026-06-16:** deploy API `vetia-api-00006-qdq` + hosting (commit `63630bb`)
- `VITE_API_BASE_URL` temporal: `https://vetia-api-306398232425.us-central1.run.app`
- Flags: `VITE_USE_API_CRUD/HC/IA/DOCS=true`, emuladores off
- `firebase.json` → `hosting.public`: `frontend/dist` (gitignored; build local con `VITE_*`, no commitear env).
- Proyecto: **`vethosia-production`** (`.firebaserc`). Guía completa: `docs/VETHOSIA_PROD.md`.
- Dominio futuro: `vethosia.com` / `www.vethosia.com`; API custom: `https://api.vethosia.com`.
- Deploy: `firebase deploy --only hosting --project vethosia-production`.
- Preview local: `firebase emulators:start --only hosting` (sirve `frontend/dist` si existe).

## Bootstrap prod (2026-06-16)

| Campo | Valor |
|-------|--------|
| Usuario Auth | `gerencia@nextvoiceia.com` (`h2TTdGOV7BerMrhLQz2EoSuek303`) |
| Org | `GT1BZbIdWWS7fANv3EUW` — **Vethosia** (plan `free`, ciudad Colombia) |
| Rol | `admin` (custom claims + `miembros/{uid}`) |
| Método | Admin SDK (equivalente a `TenantService.crearOrganizacion`); POST HTTP requiere ID token (password o custom token bloqueado por org policy en local) |
| Tras login | Forzar `getIdToken(true)` para claims `{ orgId, rol }` |
| GET `/v1/me` esperado | `orgId=GT1BZbIdWWS7fANv3EUW`, `rol=admin`, `organizacionNombre=Vethosia` |

## Agenda ↔ consulta (2026-06-16)

- Citas nuevas: selector de **paciente real** + **motivo** + fecha (`POST /v1/citas` con `pacienteId`, `motivo`, `orgId`).
- Denormalizado: `pacienteNombre`, `propietarioNombre`, `propietarioTelefono`.
- Estados: `programada` → `en_atencion` → `realizada` (+ `cancelada` / `no_asistio`).
- **Atender** → `/pacientes/{pacienteId}/consultas/nueva?citaId={citaId}` → consulta guarda `citaId` → cita recibe `consultaId`.
- Al **aprobar** consulta: cita pasa a `realizada` + `historiaClinicaId` (= `numeroHC`).
- Legacy (solo `titulo` libre): badge «Paciente no vinculado» + vincular manual (`PATCH /v1/citas/:id/vincular-paciente`) con sugerencia por nombre exacto.
- No marcar `realizada` sin `consultaId` si hay `pacienteId` (400 backend).

## Roles / relogin (prod)

- Custom claims `{ orgId, rol }` se aplican al crear org o invitar miembro; **relogin o `getIdToken(true)`** obligatorio para ver rol en navbar.
- Labels UI: `admin` → **Admin Entidad** (ve módulo Entidad); `vet` → **Veterinario** (no ve Entidad); `asistente` → sin borrado (vacunas DELETE bloqueado).
- `superadmin` (dueño plataforma): cross-tenant donde esté declarado; no confundir con `admin` de entidad.
- Usuarios bootstrap prod: `gerencia@nextvoiceia.com` (admin); vet de prueba `gerencia+veterinario@nextvoiceia.com` si existe en Auth.

## Integración final (2026-06-16)

Commits en rama: fotos pacientes, vacunas CRUD, RBAC labels, PDF premium redesign, `fix(vaccines)` DELETE admin+vet, `chore(branding)` Vethos AI.

**Deploy integración 2026-06-16:** API `vetia-api-00011-9pt` + Hosting (branding **Vethos AI**). Health `GET /v1/health` → ok. Patch `vetia-local-fixes.patch` regenerado (`git diff main..HEAD`).

Smoke prod **automático:** health API ok; hosting sirve título **Vethos AI** (hard refresh recomendado por PWA cache).

Smoke prod **manual pendiente:** login admin/vet (labels Entidad), foto paciente `0m1p9pi9N1S1IkldsE4z`, agenda, vacunas CRUD, PDF re-export (diseño premium), logs Cloud Run sin 500.

## Siguiente paso

Smoke clínico manual en `https://vethosia-production.web.app` → dominios custom (`vethosia.com`).

---

_Última actualización: 2026-06-16 (deploy integración: API 00011-9pt + Hosting Vethos AI)_
