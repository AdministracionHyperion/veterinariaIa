# PDF Scope Remediation - Fase 2 Consumo/Cobro V2 por Cadena

Fecha: 2026-06-26.

Rama: `codex/pdf-scope-compliance-loop-20260626`.

## Resultado

Estado de fase: PASS funcional.

Objetivo cerrado: el servicio activo de consumo ya resuelve plan owner V2 y registra consumo por cadena, con limite individual por veterinario y consolidado por el dueno del plan. La aprobacion SOAP sigue pasando por `ConsumoService.reservarUsoEnTransaccion`, ahora conectado al resolver V2.

## Cambios funcionales

| Area | Estado | Evidencia |
|---|---|---|
| Resolver plan owner V2 | CERRADO | `api/src/modules/saas/consumo-v2.ts` agrega `consumoScopeFromAuthUserV2` y `resolveConsumoPlanOwnerFromUserV2` para derivar `accountType`, `planOwnerType`, `planOwnerId`, veterinario, entidad y veterinaria desde claims V2. |
| Servicio activo de consumo | CERRADO | `api/src/modules/saas/consumo.service.ts` usa planOwner V2 antes del fallback legacy, escribe docs `consumos/{planOwnerId}_{periodo}` y conserva subcontadores bajo `veterinarios.{vetKey}`. |
| Limite por veterinario | CERRADO | `ConsumoService.puedeGenerar`, `reservarUsoEnTransaccion` y `registrarUso` evaluan el 100% sobre el subcontador del veterinario, no sobre el total consolidado. |
| Cobro/alerta por cadena | CERRADO | El documento consolidado queda asociado a `planOwnerType`/`planOwnerId`; jobs y notificaciones usan resourceId por doc y veterinario para dedupe. |
| Aprobacion SOAP | CERRADO | `api/src/modules/consultas/consultas.service.ts` mantiene la reserva transaccional de consumo en aprobacion y dedupea alertas por veterinario cuando el doc es consolidado. |
| Jobs sistema | CERRADO | `api/src/modules/plataforma/system-jobs.service.ts` planifica `consumo_80` y `consumo_100` por veterinario dentro del doc consolidado, y marca bloqueo en el subcontador correspondiente. |
| Metricas | CERRADO | `api/src/modules/plataforma/metricas.service.ts` lee subcontadores V2 para usuarios individuales y expone consumo por veterinario desde docs consolidados. |
| Backoffice | CERRADO | `api/src/modules/tenant/backoffice.service.ts` despliega filas por veterinario desde documentos consolidados y respeta visibilidad por entidad/veterinaria/superadmin. |
| Fake Firestore | CERRADO | `api/test/unit/saas.fakes.ts` hace merge profundo en `set(..., { merge: true })` para cubrir mapas anidados como Firestore real. |

## Reglas cubiertas

- Veterinario individual consume y paga en `vet_{uid}`.
- Veterinario vinculado a veterinaria independiente hereda planOwner veterinaria.
- Veterinaria bajo entidad consume del plan maestro de entidad.
- Veterinario freelance directo a entidad consume del plan maestro de entidad.
- El limite SOAP mensual se aplica por veterinario.
- El consolidado de consumo/cobro queda en el plan owner de nivel mas alto.
- Admin Veterinaria/Admin Entidad/Super Admin pueden leer consumo consolidado y por veterinario segun RBAC.

## Tests actualizados/agregados

- `api/test/unit/consumo.service.spec.ts`
  - scope V2 usa `planOwnerId`.
  - vet individual.
  - vet vinculado a veterinaria independiente.
  - veterinaria bajo entidad.
  - freelance directo a entidad.
  - bloqueo 100% por veterinario, no por agregado.
- `api/test/unit/consumo-v2.spec.ts`
  - resolucion desde `AuthUser` para veterinaria bajo entidad y freelance entidad.
- `api/test/unit/plataforma.service.spec.ts`
  - metricas individuales leen subcontador V2.
  - jobs 80/100 se generan por veterinario dentro del doc consolidado.
- `api/test/unit/backoffice.service.spec.ts`
  - backoffice expone subconsumo V2 por veterinario desde planOwner consolidado.
- `api/test/unit/saas.fakes.ts`
  - merge profundo para mapas anidados.

## Validaciones ejecutadas

| Comando | Resultado |
|---|---|
| `api: npm run typecheck` | PASS |
| `api: npm run lint` | PASS sin errores; 4 warnings preexistentes en SaaS/Tenant. |
| `api: npm run test:unit` | PASS, 44 suites, 483 tests. |
| `api: npm run build` | PASS |
| `frontend: npm run typecheck` | PASS |
| `frontend: npm run lint` | PASS sin errores; 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`. |
| `frontend: npm run test:run` | PASS, 83 archivos, 361 tests. |
| `frontend: npm run build` | No ejecutado en Fase 2: el script exige verificacion de entorno real production/Firebase y ya fue documentado como no seguro sin autorizacion en Fase 1. |
| `git diff --check` | PASS |

Rules/emuladores/E2E: no ejecutados en Fase 2; quedan para Fases 4 y 8 segun alcance del loop.

## Riesgos restantes

- El modelo de consumo V2 queda conectado al servicio activo, pero las reglas Firestore/Storage que impiden bypass cliente se cierran en Fase 4.
- Los bloqueos clinicos read-only y PDF/IA por suscripcion vencida se cierran en Fase 3.
- La conciliacion Wompi real no se ejecuto ni se debe ejecutar en este loop; solo se mantiene flujo mock/local.

## Confirmaciones

- Deploy ejecutado: NO.
- Push ejecutado: NO.
- Merge ejecutado: NO.
- Produccion tocada: NO.
- Secrets tocados: NO.
- `.env` tocado: NO.
- Cambios preexistentes `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/` incluidos en commit: NO.
