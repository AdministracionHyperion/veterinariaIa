# PDF Scope Phase 6 - Super Admin, cobros y configuracion global

Fecha: 2026-06-26.

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

## Resultado

Estado: PASS.

Commit esperado: `feat(superadmin): complete operational backoffice scope`.

Veredicto de fase: la consola Super Admin queda operativamente reforzada para los huecos P1 auditados: entidades con datos fiscales completos, planes editables, trial/bloqueo/reactivacion de suscripciones por API, cartera/conciliacion visible sin tocar Wompi real, configuracion global ampliada y catalogo base de vacunas editable servido por `/v1`.

## Cambios funcionales

### Super Admin

- `frontend/src/pages/SuperAdmin.tsx`: agrega mutaciones reales para `actualizarPlan`, `extenderTrial` y `cambiarEstadoSuscripcion`; elimina acciones deshabilitadas de suscripciones.
- `frontend/src/pages/superadmin/PlanesPanel.tsx`: permite editar precios mensual/anual, asientos, limite SOAP, historias trial, tipo y estado activo/inactivo.
- `frontend/src/pages/superadmin/SuscripcionesPanel.tsx`: permite extender trial 7 dias, bloquear por mora y reactivar suscripciones desde API segura.
- `frontend/src/pages/superadmin/PagosPanel.tsx`: agrega resumen operativo de cartera, conciliacion y recibos desde pagos/suscripciones ya disponibles.
- `frontend/src/pages/superadmin/EntidadesPanel.tsx`: expone NIT, razon social, direccion, pais, telefono, logo, direccion fiscal y regimen fiscal en alta/edicion global.
- `frontend/src/pages/superadmin/types.ts` y `utils.ts`: payloads de entidad incluyen campos fiscales y action state de planes/suscripciones.

### Configuracion global y catalogo vacunas

- `api/src/modules/plataforma/system-config.ts`: agrega `duracionMaximaAudioMinutos` y `SYSTEM_CATALOG_CONFIG`.
- `api/src/modules/plataforma/dto/system-config.dto.ts`: valida `duracionMaximaAudioMinutos` y `catalogoVacunasBase` con items tipados.
- `api/src/modules/plataforma/system-config.service.ts`: persiste, sanea y audita catalogo base editable; expone `obtenerCatalogoVacunasBase`.
- `api/src/modules/vacunas/vacunas.service.ts`: `/v1/vacunas/catalogo` y normalizacion de vacunas usan el catalogo efectivo desde configuracion global.
- `frontend/src/features/plataforma/api.ts`: contrato de configuracion incluye audio maximo y catalogo.
- `frontend/src/pages/superadmin/ConfiguracionPanel.tsx`: permite editar defaults operativos, scheduler y catalogo JSON sin exponer secrets.
- `frontend/src/features/vacunas/VacunasPanel.tsx`: deja de depender del catalogo local para seleccionar vacunas; usa `/v1/vacunas/catalogo`.

## Tests agregados o actualizados

- `api/test/unit/system-config.service.spec.ts`
  - Defaults seguros con audio maximo.
  - Catalogo editable persistido/saneado.
  - No exposicion de secretos.
  - Auditoria de cambios de configuracion.
- `api/test/unit/vacunas.service.spec.ts`
  - Creacion de vacunas con catalogo editable de configuracion global.
- `frontend/src/pages/SuperAdmin.test.tsx`
  - Datos fiscales de entidad global.
  - Edicion de plan.
  - Extender trial y bloqueo por mora.
  - Configuracion global con audio maximo y catalogo.
- `frontend/src/features/featureApis.test.ts`
  - Contratos `/v1/planes/:id`, `/v1/suscripciones/:id/estado` y extender trial.
- `frontend/src/features/vacunas/VacunasPanel.test.tsx`
  - Panel de vacunas consume catalogo desde API.

## Evidencia tecnica

Backend:

- `api/src/modules/plataforma/system-config.ts`
- `api/src/modules/plataforma/system-config.service.ts`
- `api/src/modules/plataforma/dto/system-config.dto.ts`
- `api/src/modules/vacunas/vacunas.service.ts`

Frontend:

- `frontend/src/pages/SuperAdmin.tsx`
- `frontend/src/pages/superadmin/PlanesPanel.tsx`
- `frontend/src/pages/superadmin/SuscripcionesPanel.tsx`
- `frontend/src/pages/superadmin/PagosPanel.tsx`
- `frontend/src/pages/superadmin/ConfiguracionPanel.tsx`
- `frontend/src/pages/superadmin/EntidadesPanel.tsx`
- `frontend/src/features/plataforma/api.ts`
- `frontend/src/features/vacunas/VacunasPanel.tsx`

Tests:

- `api/test/unit/system-config.service.spec.ts`
- `api/test/unit/vacunas.service.spec.ts`
- `frontend/src/pages/SuperAdmin.test.tsx`
- `frontend/src/features/featureApis.test.ts`
- `frontend/src/features/vacunas/VacunasPanel.test.tsx`

## Validaciones

API:

- `npm --prefix api run typecheck`: PASS.
- `npm --prefix api run lint`: PASS con 3 warnings preexistentes (`wompi.service.ts`, `tenant.service.ts`).
- `npm --prefix api run test:unit`: PASS, 45 suites, 506 tests.
- `npm --prefix api run build`: PASS.

Frontend:

- `npm --prefix frontend run typecheck`: PASS.
- `npm --prefix frontend run lint`: PASS.
- `npm --prefix frontend run test:run`: PASS, 83 files, 362 tests.
- `npm --prefix frontend run build`: PARCIAL. `tsc`, `guard:commercial-client-boundaries`, Vite build y PWA generation PASS; `scripts/verify-prod-build.mjs` FAIL por flags/env production/Firebase ausentes. No se modifico `.env`, no se inyectaron secrets y no se toco produccion.

Repo:

- `git diff --check`: PASS. Solo advertencias CRLF de Git.
- `git status --short`: conserva cambios preexistentes no incluidos: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`.

Rules/emuladores/E2E:

- No ejecutados en Fase 6. No se modificaron `firestore.rules`, `storage.rules` ni flujos E2E. La cobertura multirol/E2E queda para Fase 8.

## Riesgos restantes

- `duracionMaximaAudioMinutos` queda editable/auditado, pero el contrato de grabacion actual no envia duracion real; enforcement operativo requiere ampliar payload de audio/IA en Fase 7 u 8.
- Conciliacion Wompi es operativa sobre pagos/webhooks locales y estados existentes; no consulta proveedor real por regla del loop.
- Area tecnica conserva aprobar/rechazar existentes; estados canonicos 1:1 de invitacion/vinculo siguen pendientes para Fase 7.
- Logs siguen solo lectura con servicio de retencion, pero prueba end-to-end de retencion/archivado queda para Fase 8/9.

## Gate

- Funcionalidad requerida implementada: SI, para alcance P1 local sin proveedores reales.
- Tests nuevos/actualizados relevantes: SI.
- Typecheck pasa: SI.
- Lint pasa sin errores: SI.
- Tests seguros pasan: SI.
- Build API pasa: SI.
- Build frontend seguro: PARCIAL por guard productivo que exige env/secrets reales; compilacion local PASS.
- Deploy/push/merge: NO.
- Secrets/.env: NO tocados.
- Regresion funcional conocida: NO.
