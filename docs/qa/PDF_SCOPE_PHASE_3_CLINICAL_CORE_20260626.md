# PDF Scope Remediation - Fase 3 SOAP, HC y PDF Oficial

Fecha: 2026-06-26.

Rama: `codex/pdf-scope-compliance-loop-20260626`.

## Resultado

Estado de fase: PASS funcional.

Objetivo cerrado: el nucleo clinico/legal queda alineado con el PDF para los puntos P0 de esta fase: borrador no descuenta, aprobar descuenta exactamente 1, el numero HC oficial se asigna en aprobacion, PDF oficial es server-side y solo para historias aprobadas, y las operaciones clinicas quedan bloqueadas por consumo/suscripcion cuando corresponde.

## Cambios funcionales

| Area | Estado | Evidencia |
|---|---|---|
| HC solo al aprobar | CERRADO | `api/src/modules/consultas/consultas.service.ts` ignora cualquier `numeroHC` presembrado en borrador y fuerza asignacion transaccional al aprobar. |
| Endpoint HC legacy | CERRADO | `api/src/modules/consultas/hc.service.ts` hace `POST /v1/consultas/:id/hc` read-only: devuelve HC solo si la historia ya esta aprobada y tiene HC oficial; no incrementa contador ni escribe consulta. |
| Create/PATCH sin HC | CERRADO | `api/src/modules/consultas/dto/crear-consulta.dto.ts` mantiene `numeroHC` como campo deprecated; `ConsultasService.crear/actualizar` lo rechazan explicitamente. |
| Borrador no descuenta | CERRADO | La creacion/edicion de borrador no llama consumo; `api/test/unit/consultas.service.spec.ts` cubre aprobacion como unico descuento. |
| Aprobar descuenta una vez | CERRADO | `api/test/unit/consultas.service.spec.ts` y `api/test/unit/aprobar.concurrency.spec.ts` cubren idempotencia, concurrencia, HC unico y consumo unico. |
| PDF server-side | CERRADO | `api/src/modules/consultas/pdf.service.ts` genera/descarga/WhatsApp desde API, valida aprobado + HC + matricula + firma + logo, y audita canales. |
| Bloqueo por suscripcion | CERRADO | `api/src/modules/saas/suscripciones.service.ts` agrega gate operativo por usuario y por scope de recurso; consultas, IA sync y PDF lo usan. |
| Bloqueo IA 100% | CERRADO | `api/src/modules/consultas/consultas.service.ts` mantiene gate antes de encolar; `api/src/modules/ia/ia.controller.ts` aplica el mismo gate a `/v1/ia/transcribir` y `/v1/ia/soap`. |
| Function HC legacy | CERRADO | `functions/index.js` queda marcada `DEPRECATED`; no hay uso desde frontend productivo. |
| Guard frontend | CERRADO | `frontend/src/test/noClientFunctionalFirestoreWrites.test.ts` falla si vuelve `/consultas/:id/hc`, `generarNumeroHC`, `httpsCallable` o writes Firestore cliente. |

## Tests actualizados/agregados

- `api/test/unit/consultas.service.spec.ts`
  - rechaza `numeroHC` en create/PATCH.
  - aprobar ignora HC presembrado en borrador.
  - bloqueo de suscripcion para crear, aprobar y procesar IA.
- `api/test/unit/hc.service.spec.ts`
  - endpoint HC read-only para aprobadas.
  - rechaza borrador y aprobada sin HC oficial.
- `api/test/unit/hc.concurrency.spec.ts`
  - concurrencia sobre `prepararAsignacionEnTransaccion`.
- `api/test/unit/aprobar.concurrency.spec.ts`
  - aprobacion concurrente mantiene 1 HC y 1 consumo.
- `api/test/unit/pdf.service.spec.ts`
  - PDF bloqueado por suscripcion del recurso antes de subir/renderizar.
- `api/test/unit/ia.controller.spec.ts`
  - endpoints IA sync bloquean por suscripcion o consumo 100%.
- `api/test/unit/suscripciones.service.spec.ts`
  - gate operativo por usuario y por scope de recurso.
- `frontend/src/test/noClientFunctionalFirestoreWrites.test.ts`
  - guard contra endpoint `/hc` pre-aprobacion.

## Barridos legacy

Comandos:

- `rg -n generarNumeroHC frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`
- `rg -n httpsCallable frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`
- `rg -n "/v1/consultas/.*/hc|/consultas/.*/hc" frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`
- `rg -n "renderHistoriaClinicaPDF\\(" frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`

Resultados:

- Sin coincidencias productivas en frontend para HC legacy, callable Functions, endpoint `/hc` ni renderer PDF cliente.
- `functions/index.js` conserva `generarNumeroHC` solo como Function deprecated no usada por la app.
- `frontend/src/features/consultas/pdf.ts` conserva renderer jsPDF solo para tests/utilidad, sin llamadas productivas.

## Validaciones ejecutadas

| Comando | Resultado |
|---|---|
| `api: npm run typecheck` | PASS |
| `api: npm run lint` | PASS sin errores; 3 warnings preexistentes en `wompi.service.ts` y `tenant.service.ts`. |
| `api: npm run test:unit` | PASS, 45 suites, 501 tests. |
| `api: npm run build` | PASS |
| `frontend: npm run typecheck` | PASS |
| `frontend: npm run lint` | PASS sin errores; 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`. |
| `frontend: npm run test:run` | PASS aislado, 83 archivos, 361 tests. Una corrida paralela con API unit tuvo timeouts locales en 7 tests, luego paso completa aislada. |
| `frontend: npm run build` | No ejecutado en Fase 3: el script exige verificacion production/Firebase real y ya fue documentado como no seguro sin autorizacion en Fase 1. |
| `git diff --check` | PASS |

Rules/emuladores/E2E: no ejecutados en Fase 3; quedan para Fases 4 y 8 segun alcance del loop.

## Riesgos restantes

- Reglas Firestore/Storage todavia deben cerrar bypass cliente y PDFs legacy a nivel reglas en Fase 4.
- La UI explicita de enmiendas y trazabilidad visual de historia original queda para Fase 7.
- El endpoint `/v1/ia/procesar` worker queda protegido por `WorkerGuard`; su idempotencia y smoke local quedan para Fase 4/8.

## Confirmaciones

- Deploy ejecutado: NO.
- Push ejecutado: NO.
- Merge ejecutado: NO.
- Produccion tocada: NO.
- Secrets tocados: NO.
- `.env` tocado: NO.
- Cambios preexistentes `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/` incluidos en commit: NO.
