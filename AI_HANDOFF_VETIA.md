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
| `frontend/.env.local` | `VITE_USE_API_IA/HC/DOCS=true`, emuladores Firebase |

## Seed E2E

`cd api && npm run seed:e2e-local` → `vet@vetia.local` / `VetIA-Local-2026!`

## Validaciones verdes

| Flujo | Tests |
|-------|-------|
| IA mock | `e2e-runtime-smoke`, Playwright |
| PDF server-side | `POST /pdf` + `GET /pdf/download` |
| Email mock | `EMAIL_MOCK=true`, `POST /email`, Playwright botón email |

## Email mock

- Env: `EMAIL_MOCK=true` (fail-closed en prod)
- Respuesta: `{ success: true, mock: true, messageId: "mock-..." }`
- Sin SendGrid/SMTP; log con destinatario/paciente/pdf (ruta resumida)
- UI: consulta aprobada + `propietario.email` + `VITE_USE_API_DOCS=true`

## Higiene patch

`.gitignore` cubre `.env*`, logs Firebase, `test-results/`, `e2e-screenshots/`.

## Siguiente paso

Probar WhatsApp con PDF server-side en emulador o integración real de email con secrets en entorno de staging (fuera de este repo local).

---

_Última actualización: 2026-06-15_
