# Matriz regla de negocio → test (VetIA MVP)

Cada regla del alcance (PDF §3 / plan maestro) tiene al menos un test. Una épica no es "done"
hasta que su(s) fila(s) estén verdes. `OK` = test implementado y verde. `TODO` = pendiente.

| # | Regla de negocio | Épica | Test(s) | Estado |
|---|---|---|---|---|
| R0 | Config de entorno inválida → la API no arranca (fail-fast) | E0 | `api/test/unit/env.schema.spec.ts` | OK |
| R1 | Sin Bearer → 401; rol insuficiente → 403; ruta pública OK | E1 | `api/test/unit/guards.spec.ts` | TODO |
| R2 | Email no permitido o lectura whitelist falla → signOut; mensaje visible en Login | E1 | `frontend .../auth + Login.test.tsx` | TODO |
| R3 | 401/403 de la API dispara logout/redirect en el cliente | E1 | `frontend apiClient.test.ts` | TODO |
| R4 | Aislamiento por tenant: org A no accede a recursos de org B (API) | E2/E14 | `api/test/unit/access.spec.ts` | OK (base) |
| R5 | Numeración HC monotónica por clínica, sin colisión bajo concurrencia | E2 | `api/test/unit/hc.service.spec.ts` | OK (base) |
| R6 | `configuracion` no escribible desde el cliente | E2 | `api/test/rules/firestore.rules.spec.ts` | OK (base) |
| R7 | Paciente eliminado (soft delete) no aparece en listados ni es exportable, pero persiste | E3 | `api/test/unit/pacientes.service.spec.ts` | TODO |
| R8 | ID legible de paciente `PAC-XXXXXX` por entidad | E3 | `pacientes.service.spec.ts` | TODO |
| R9 | Cita: transición de estado inválida rechazada; cancelada permanece en historial | E4 | `citas.service.spec.ts` | TODO |
| R10 | Vacuna: estado por fecha (al día / próxima a vencer / vencida) en las fronteras | E5 | `vacunas.service.spec.ts` | TODO |
| R11 | STT: si el proveedor primario falla, cae al fallback; mimeType correcto | E6 | `stt.service.spec.ts` | TODO |
| R12 | SOAP: JSON inválido → saneado/reintento; no inventa datos fuera del audio | E6 | `soap.service.spec.ts` | TODO |
| R13 | Worker `/v1/ia/procesar` sin secreto → 401 (fail-closed) | E6/E14 | `worker.guard.spec.ts` | TODO |
| R14 | Pipeline IA: si falla, consulta queda en `error` (sin huérfanas en `procesando`) | E6 | `ia.service.spec.ts` | OK (base) |
| R15 | Aprobar descuenta exactamente 1 del consumo; borrador no descuenta; aprobada inmutable | E6/E7 | `consultas.service.spec.ts` | TODO |
| R16 | Enmienda de aprobada crea documento enlazado (no sobrescribe) | E6 | `consultas.service.spec.ts` | TODO |
| R17 | `generarNumeroHC` no traga errores (propaga error manejable) | E6 | `hc.service.spec.ts` | TODO |
| R18 | PDF: solo historias aprobadas son exportables; export deja log de auditoría | E8 | `pdf.service.spec.ts` | TODO |
| R19 | PDF aislado por tenant `historiales/{orgId}/...` + signed URL; cross-tenant denegado | E8/E14 | `pdf.service.spec.ts` + rules | TODO |
| R20 | Consumo: reinicia el día 1; 80% notifica (una vez); 100% bloquea IA | E7 | `consumo.service.spec.ts` | TODO |
| R21 | Suscripción: máquina de estados (trial→activa→por_vencer→vencida/bloqueada) válida | E7 | `suscripcion.state.spec.ts` | TODO |
| R22 | Entidad hereda asientos/consumo central; independiente no hereda; asientos no exceden plan | E7 | `suscripcion.service.spec.ts` | TODO |
| R23 | Wompi: webhook con firma inválida rechazado; idempotente; pago confirmado activa | E7 | `wompi.service.spec.ts` | TODO |
| R24 | `crearOrganizacion` no pisa claims de usuario con org previa | E7/E14 | `tenant.service.spec.ts` | TODO |
| R25 | Email rate-limit global (no por instancia) | E9 | `email.service.spec.ts` | TODO |
| R26 | Cada notificación se emite al destinatario correcto | E9 | `notificaciones.service.spec.ts` | TODO |
| R27 | Cada acción crítica deja log de auditoría `{actor,orgId,recurso,timestamp}` | E10 | `auditoria.service.spec.ts` | TODO |
| R28 | Métricas respetan visibilidad por rol (global/entidad/individual) | E10 | `metricas.service.spec.ts` | TODO |
| R29 | Visibilidad de módulos por rol (matriz §3.3) en navegación y guards | E11 | `frontend rbac.test.tsx` | TODO |
| R30 | PWA instalable + offline shell + background sync de audio | E12 | E2E Playwright + Lighthouse | TODO |
| R31 | Cero claves de IA en el bundle del cliente | E6/E14 | lint/test anti `VITE_*key` | TODO |

## E2E obligatorios (Playwright)
1. Onboarding → invitar vet → claims correctos.
2. Login (Google) + acceso denegado muestra mensaje.
3. Ciclo clínico: paciente → consulta → audio → procesar → revisar/editar SOAP → aprobar → PDF → compartir.
4. Consumo 80% → 100% (bloquea) → reinicio.
5. Wompi: checkout → webhook confirmado → activación; firma inválida rechazada; idempotente.
6. Agenda: realizada/cancelada/no asistió; cancelada persiste.
7. Vacunas: estados por fecha.
8. PDF: borrador no exportable; aprobada exportable; export auditada.
