# P0 clinical/legal evidence - Vethos AI / VetIA

Fecha: 2026-06-21  
Rama: `codex/p0-clinical-legal-vethos-20260621`  
Alcance: cierre local de HC obligatorio, PDF clinico oficial, auditoria por canal y contrato frontend minimo.  
Restricciones: no deploy, no push, no secretos, no escrituras productivas. `docs/GUIA_DESPLIEGUE_PRODUCCION.md` permanece como cambio local preexistente y no debe stagearse.

## Resumen cerrado

- `/v1/consultas/:id/aprobar` ahora asigna `numeroHC` dentro de la transaccion de aprobacion.
- La aprobacion conserva HC existente, es idempotente para reintentos y no duplica consumo.
- Si falla la asignacion de HC, la consulta no queda aprobada parcialmente.
- El PDF oficial server-side solo sale para historias aprobadas con HC valido, matricula y firma textual/profesional.
- El PDF resuelve logo configurado server-side cuando hay path/URL soportada y usa fallback controlado `Vethos AI` si no hay logo renderizable.
- El render omite secciones clinicas vacias.
- `download`, `whatsapp` y `email` quedan auditados con `accion=pdf.compartir` y `meta.canal`.
- El frontend usa `/v1` para aprobar, PDF, WhatsApp auditado y email cuando los flags comerciales estan activos.
- La UI conserva y muestra `numeroHC` recibido al aprobar.

## Endpoints afectados

| Endpoint | Estado |
|---|---|
| `POST /v1/consultas/:id/aprobar` | Asigna HC atomicamente y devuelve `numeroHC`. |
| `POST /v1/consultas/:id/pdf` | Genera PDF oficial y falla 422 si falta contrato clinico. |
| `GET /v1/consultas/:id/pdf-url` | Reusa generacion oficial. |
| `GET /v1/consultas/:id/pdf/download` | Valida contrato oficial y audita canal `download`. |
| `POST /v1/consultas/:id/whatsapp` | Genera PDF oficial, crea link `wa.me` server-side y audita canal `whatsapp`; no usa proveedor real. |
| `POST /v1/consultas/:id/email` | Audita `mocked`, `sent` o `failed`; no genera PDF si proveedor no esta configurado. |

## Tests añadidos o modificados

| Area | Tests |
|---|---|
| HC/aprobacion | `api/test/unit/consultas.service.spec.ts`, `api/test/unit/aprobar.concurrency.spec.ts` cubren asignacion HC, conservacion, concurrencia, fallo cerrado e idempotencia de consumo. |
| PDF oficial | `api/test/unit/pdf.service.spec.ts`, `api/test/unit/pdf.render.spec.ts` cubren rechazo sin HC/matricula/firma, logo server-side/fallback, firma/matricula renderizadas y secciones dinamicas. |
| Auditoria por canal | `api/test/unit/pdf.service.spec.ts`, `api/test/unit/consultas.email.controller.spec.ts` cubren `download`, `whatsapp`, `email mocked/failed` y no exito si falla PDF. |
| Frontend contrato | `frontend/src/features/consultas/data.test.ts`, `hooks.test.tsx`, `api.test.ts`, `ConsultaActions.test.tsx` cubren `numeroHC` de aprobar, acciones solo aprobadas y errores contractuales de PDF/WhatsApp. |

## Comandos ejecutados y resultados

| Comando | Resultado |
|---|---|
| `npm run test:unit --prefix api -- consultas` | exit 0; 43 suites, 457 tests passed durante P0-A. |
| `npm run test:unit --prefix api -- hc` | exit 0; 43 suites, 457 tests passed durante P0-A. |
| `npm run test:unit --prefix api -- pdf` | exit 0; 43 suites, 464 tests passed durante P0-B. |
| `npm run test:unit --prefix api` | exit 0 final; 43 suites, 468 tests passed. |
| `npm run typecheck --prefix api` | exit 0 final. |
| `npm run lint --prefix api` | exit 0 final; 4 warnings preexistentes en `suscripciones.service.ts`, `wompi.service.ts`, `tenant.service.ts`. |
| `npm run build --prefix api` | exit 0 final. |
| `npm run guard:commercial-client-boundaries --prefix frontend` | exit 0 final; 24 imports Firebase documentados coinciden con allowlist legacy. |
| `npm run lint --prefix frontend` | exit 0 final; 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`. |
| `npm run typecheck --prefix frontend` | exit 0 final. |
| `npm run test:run --prefix frontend` | exit 0 final; 81 files, 354 tests passed. |
| `npm run build --prefix frontend` | exit 0 final con perfil live controlado, clave Firebase Web sintetica no desplegable, flags `/v1` true y `verify-prod-build` OK. Vite conserva warning de chunk >500 kB. |

## Commits locales creados

| Commit | Mensaje |
|---|---|
| `cc2859c` | `fix(p0): assign clinical record number during approval` |
| `b62ba52` | `fix(p0): harden official clinical pdf contract` |
| `710e676` | `fix(p0): audit clinical pdf sharing channels` |
| `ab37527` | `fix(p0): enforce clinical pdf contract in frontend` |

## Riesgos residuales

- No se ejecuto smoke multirol con dataset controlado; no declarar demo comercial lista.
- El build frontend final uso una clave Firebase Web sintetica solo para verificacion estatica local; no prueba login real.
- `frontend/scripts/guard-commercial-client-boundaries.mjs` sigue permitiendo imports Firebase legacy documentados; la eliminacion funcional del legacy queda P1.
- El PDF de historial completo de paciente no tiene auditoria diferenciada por canal si se expone como flujo comercial independiente.
- Logo real de una cuenta demo debe validarse con objeto Storage/URL real en smoke; unit tests cubren path server-side y fallback.
- Wompi/cobros/suscripciones siguen fuera de este P0 y deben rotularse como productivo, sandbox/demo o pendiente antes de venta.

## Pendiente para smoke multirol

1. Crear o seleccionar dataset controlado con `veterinario`, `admin_veterinaria`, `admin_entidad`, `superadmin` y cuenta sistema/worker.
2. Validar login y claims V2, incluyendo `role: "superadmin"`.
3. Ejecutar flujo veterinario: paciente -> consulta -> SOAP -> aprobar -> HC -> PDF -> download -> WhatsApp -> email mock/controlado.
4. Revisar `auditoria` por `pdf.compartir` con canales `download`, `whatsapp`, `email`.
5. Confirmar que no hay Firestore directo en flujos comerciales con flags `/v1` activos.

## Git status registrado antes del commit docs

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
 M docs/qa/auditoria-radical-vethos.md
 M docs/qa/matriz.md
?? docs/qa/P0_CLINICAL_LEGAL_EVIDENCE.md
```
