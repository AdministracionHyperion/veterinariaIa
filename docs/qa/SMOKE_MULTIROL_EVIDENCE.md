# Controlled multirole smoke evidence - Vethos AI / VetIA

Fecha: 2026-06-21  
Rama: `codex/p0-smoke-multirol-vethos-20260621`  
Alcance: cierre local/controlado de `DEMO-002` con Firebase emulators, API local `/v1`, dataset sintetico y jobs controlados.  
Restricciones: no deploy, no push, no secretos reales, no escrituras productivas, no cuentas reales de clientes. `docs/GUIA_DESPLIEGUE_PRODUCCION.md` permanece como cambio local preexistente y no se stagea.

## Commits locales

| Commit | Mensaje |
|---|---|
| `5c852cf` | `docs(qa): plan controlled multirole smoke` |
| `fa1b9e7` | `test(smoke): add controlled multirole seed` |
| `31539c5` | `test(smoke): cover veterinarian clinical contract` |
| `841a876` | `test(smoke): cover admin and superadmin roles` |
| `494b05b` | `test(smoke): cover controlled system jobs` |
| `4bb2f95` | `fix(p0): honor superadmin role claim in API access` |

## Dataset usado

| Recurso | ID |
|---|---|
| Organizacion local | `org_smoke_vethos_20260621` |
| Entidad | `ent_smoke_vethos_20260621` |
| Veterinaria | `vetclin_smoke_vethos_20260621` |
| Paciente | `pac_smoke_vethos_20260621` |
| Consulta borrador | `cons_smoke_vethos_20260621` |
| Suscripcion | `sub_smoke_vethos_20260621` |
| Vacuna controlada | `vac_smoke_vethos_20260621` |
| Invitacion expirada | `inv_smoke_vethos_20260621` |

## Usuarios/roles probados

| Rol | Email local | Evidencia |
|---|---|---|
| Veterinario | `smoke.veterinario@vetia.local` | Login Auth emulator, `/v1/me`, paciente, consulta, aprobacion, HC, PDF/share. |
| Admin Veterinaria | `smoke.admin.veterinaria@vetia.local` | Login, `/v1/me`, backoffice veterinaria, miembros, consumo, bloqueo de auditoria global. |
| Admin Entidad | `smoke.admin.entidad@vetia.local` | Login, `/v1/me`, entidad, veterinarias, miembros, consumo agregado, bloqueo de auditoria global. |
| Superadmin | `smoke.superadmin@vetia.local` | Login con `role=superadmin` sin `rol`, backoffice global, auditoria, bloqueo de tenant clinico normal. |
| Sistema/worker | `x-worker-secret` local no productivo | `/v1/sistema/jobs/run` falla sin secreto y con secreto incorrecto; pasa con secreto local. |

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `git status --short` | Inicio: solo `M docs/GUIA_DESPLIEGUE_PRODUCCION.md`. |
| `git branch --show-current` | Inicio: `codex/p0-clinical-legal-vethos-20260621`. |
| `git log --oneline -8` | Base incluia `5919951`, `ab37527`, `710e676`, `b62ba52`, `cc2859c`. |
| `firebase emulators:start --only auth,firestore,storage --project vethosia-production` | exit controlado al detener; emuladores locales Auth 9099, Firestore 8080, Storage 9199. |
| `npm run start:dev --prefix api` con emuladores, IA/email mock y worker secret local | API local arranco en `:8081/v1`. Primer intento con `STORAGE_EMULATOR_HOST=127.0.0.1:9199` fallo PDF por HTTPS contra emulator; se corrigio a `http://127.0.0.1:9199`. |
| `npm run seed:smoke-multirole --prefix api` | exit 0; usuarios y dataset multirole creados/actualizados en emulador. |
| `npm run smoke:multirole --prefix api` | Primer intento detecto bug real: superadmin `role=superadmin` no veia auditoria por `esSuperadmin` legacy-only. Tras `4bb2f95`, exit 0. |
| `npm run test:unit --prefix api -- smoke-multirole-fixture` | exit 0; 44 suites, 472 tests passed. |
| `npm run test:unit --prefix api -- access` | exit 0; 44 suites, 473 tests passed tras fix superadmin. |
| `npm run typecheck --prefix api` | exit 0 final. |
| `npm run lint --prefix api` | exit 0 final; 4 warnings preexistentes. |
| `npm run build --prefix api` | exit 0 final. |
| `npm run test:unit --prefix api` | exit 0 final; 44 suites, 473 tests passed. |
| `npm run guard:commercial-client-boundaries --prefix frontend` | exit 0 final; 24 imports Firebase documentados. |
| `npm run lint --prefix frontend` | exit 0 final; 3 warnings preexistentes en `SuperAdmin.tsx`. |
| `npm run typecheck --prefix frontend` | exit 0 final. |
| `npm run test:run --prefix frontend` | exit 0 final; 81 files, 354 tests passed. |
| `npm run build --prefix frontend` con perfil live controlado | Primer intento fallo por `messagingSenderId/appId` sinteticos; segundo intento exit 0 con IDs publicos reales y API key sintetica. `verify-prod-build` OK live; warning Vite de chunk >500 kB. |

## Endpoints validados

| Area | Endpoints |
|---|---|
| Salud/API | `GET /v1/health` |
| Identidad | `POST Auth emulator signInWithPassword`, `GET /v1/me` |
| Veterinario | `GET /v1/pacientes/:id`, `GET /v1/consultas/:id`, `POST /v1/consultas/:id/aprobar` |
| PDF/share | `POST /v1/consultas/:id/pdf`, `GET /v1/consultas/:id/pdf/download`, `POST /v1/consultas/:id/whatsapp`, `POST /v1/consultas/:id/email` |
| Admin | `GET /v1/backoffice/permisos`, `/entidad`, `/veterinaria`, `/entidades`, `/veterinarias`, `/miembros`, `/consumos`, `/auditoria` |
| Sistema | `POST /v1/sistema/jobs/run` |

## Evidencia HC/PDF/share/auditoria

- `/v1/consultas/:id/pdf` falla 400 antes de aprobar.
- `/v1/consultas/:id/aprobar` devuelve `estado=aprobada` y `numeroHC=HC000001`.
- PDF aprobado falla 422 si se elimina temporalmente `numeroHC`.
- PDF aprobado falla 422 si se elimina temporalmente `matriculaProfesional`.
- PDF aprobado falla 422 si se elimina temporalmente firma textual/profesional y se deja nombre generico.
- PDF oficial genera URL `/v1/consultas/:id/pdf/download` y descarga bytes PDF.
- WhatsApp devuelve link `https://wa.me/...` server-side con PDF download.
- Email mock devuelve `success=true`.
- Firestore emulator contiene auditoria `pdf.compartir` con `meta.canal` = `download`, `whatsapp`, `email`.

## Evidencia claims V2

- Veterinario: `role=veterinario`, `accountId=vetclin_smoke_vethos_20260621`, `entidadId`, `veterinariaId`, `planOwnerId`.
- Admin Veterinaria: `role=admin_veterinaria`, scope de veterinaria, no ve auditoria global.
- Admin Entidad: `role=admin_entidad`, scope de entidad, no ve auditoria global.
- Superadmin: `role=superadmin` sin `rol` legacy; accede a backoffice/auditoria global y no entra a `/v1/pacientes`.

## Evidencia jobs/sistema

- `/v1/sistema/jobs/run` sin `x-worker-secret` devuelve 401.
- `/v1/sistema/jobs/run` con secreto incorrecto devuelve 401.
- `/v1/sistema/jobs/run` con secreto local no productivo devuelve 200 y `errors=0`.
- `jobEventos` persiste eventos de vacuna, `invitacion_expirada` y `consumo_80`.
- La vacuna smoke recalcula a `vencida`.
- La invitacion smoke recibe `expiradaEn`.
- Auditoria contiene `job.sistema`.

## Fuera de smoke

- No se ejecuto smoke live contra produccion ni cuentas reales.
- No se configuro Cloud Scheduler, Cloud Tasks real ni OIDC real.
- No se valido logo binario real de una cuenta demo; el flujo usa fallback controlado `Vethos AI`.
- No se valido Wompi comercial/sandbox, reconciliacion ni cobros.
- No se ejecutaron Playwright UI e2e en esta fase; el smoke de cierre fue API/local por estabilidad y evidencia de backend autoritativo.

## Riesgos residuales

- `DEMO-002` queda completo local/controlado, no produccion lista.
- Worker productivo sigue requiriendo decision OIDC/secret documentada antes de venta amplia.
- Build frontend conserva warning de chunk >500 kB.
- Legacy Firebase client sigue permitido solo por allowlist documentada; retirada funcional queda P1.
- Smoke local exige `STORAGE_EMULATOR_HOST` con protocolo `http://`; sin eso PDF falla contra Storage emulator por TLS.

## Git status registrado antes del commit docs

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
 M docs/qa/auditoria-radical-vethos.md
 M docs/qa/matriz.md
?? docs/qa/SMOKE_MULTIROL_EVIDENCE.md
```
