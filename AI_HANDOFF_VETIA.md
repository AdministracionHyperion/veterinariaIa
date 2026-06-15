# AI Handoff — VetIA (local)

## Contexto operativo

- **Sin permisos para push/PR.** Todo queda local.
- **Rama local:** `local/vetia-stabilization`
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

CRUD consultas con `VITE_USE_API_CRUD=true`: POST/GET/PATCH `/v1/consultas`; aprobación final vía `POST /v1/consultas/:id/aprobar` (consumo + auditoría + peso/talla).

## Validaciones verdes

| Flujo | Tests |
|-------|-------|
| IA mock | `e2e-runtime-smoke`, Playwright |
| PDF server-side | `POST /pdf` + `GET /pdf/download` (emulador) o signed URL Storage (prod) |
| Email mock | `EMAIL_MOCK=true`, `POST /email`, Playwright botón email |
| WhatsApp + PDF | `sharing.test.ts`, Playwright popup WhatsApp |
| API unit | `npm run test:unit` — 155/155 (pdf.service: emulador vs signed URL) |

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

`.gitignore` cubre `.env*`, logs Firebase, `test-results/`, `e2e-screenshots/`.

## Siguiente paso

Migrar `actualizarConsultaDoc` a `PATCH /v1/consultas/:id` (strangler fig). Brigadas/perfil fuera de alcance.

---

_Última actualización: 2026-06-15 (tenant CRUD E2E)_
