# PDF Scope Phase 5 - Admin Veterinaria y Admin Entidad

Fecha: 2026-06-26.

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

## Resultado

Estado: PASS.

Commit esperado: `feat(admin): complete veterinary and entity administration scope`.

Veredicto de fase: Admin Veterinaria y Admin Entidad quedan funcionalmente reforzados para el alcance P1 del PDF en los huecos auditados: datos fiscales/NIT, vinculo formal de sedes existentes, ultimo acceso, consumo por vet/sede, plan heredado y metricas territoriales/brigadas/censo.

## Cambios funcionales

### Admin Veterinaria

- `api/src/modules/tenant/dto/backoffice.dto.ts`: DTOs de veterinaria aceptan `nit`, `razonSocial`, `direccionFiscal` y `regimenFiscal`.
- `api/src/modules/tenant/tenant.service.ts`: `VeterinariaDoc` y `upsertVeterinaria` persisten y retornan datos fiscales.
- `api/src/modules/tenant/backoffice.service.ts`: `actualizarVeterinaria` permite datos fiscales y bloquea cambio de `nit` si el actor no es `superadmin`.
- `frontend/src/pages/AdminVeterinaria.tsx`: la ficha de clinica muestra NIT en modo no editable y permite editar razon social, direccion fiscal y regimen fiscal; el equipo muestra ultimo acceso cuando existe.
- `frontend/src/features/backoffice/api.ts`: contrato `/v1/backoffice` expone campos fiscales y `ultimoAcceso`.

### Admin Entidad

- `api/src/modules/tenant/backoffice.service.ts`: entidades globales y entidad actual persisten/retornan NIT y datos fiscales.
- `api/src/modules/tenant/backoffice.controller.ts`: nuevo endpoint `POST /v1/backoffice/veterinarias/:id/vincular-entidad`.
- `api/src/modules/tenant/backoffice.service.ts`: `vincularVeterinariaExistente` vincula sede existente a entidad, migra `planOwnerType/planOwnerId` a entidad, audita el evento y bloquea cross-tenant.
- `api/src/modules/plataforma/auditoria.service.ts`: agrega accion auditada `veterinaria.vincular_entidad`.
- `frontend/src/pages/AdminEntidad.tsx`: perfil de entidad incluye NIT, razon social, direccion fiscal y regimen fiscal; se agrega accion de vincular sede existente por ID usando `/v1/backoffice`.
- `frontend/src/features/backoffice/api.ts`: agrega cliente `vincularVeterinariaExistenteBackoffice`.

### Metricas y Brigadas

- `api/src/modules/plataforma/metricas.service.ts`: agrega `coberturaTerritorial`, `vacunacionPorZona`, `censoAnimal` y `brigadas` a partir de colecciones reales `pacientes`, `vacunas`, `brigadas` y `brigadaAtenciones`.
- Las metricas respetan el scope `entidadId`, `veterinariaId`, `accountId` y `orgId` ya usado por el servicio.

## Tests agregados o actualizados

- `api/test/unit/backoffice.service.spec.ts`
  - Datos fiscales de entidad.
  - Datos fiscales de veterinaria.
  - NIT de veterinaria protegido contra admin no superadmin.
  - Ultimo acceso en miembros.
  - Vinculacion de veterinaria existente a entidad, herencia de plan maestro y auditoria.
  - Bloqueo de cross-tenant/rol no permitido.
  - Validacion DTO de vinculacion.
- `api/test/unit/plataforma.service.spec.ts`
  - Cobertura territorial.
  - Censo animal.
  - Vacunacion por zona.
  - Brigadas por estado, atenciones y pacientes unicos por scope de entidad.
- `frontend/src/pages/AdminEntidad.test.tsx`
  - Guardado de datos fiscales de entidad.
  - Vinculacion de sede existente por API.
- `frontend/src/pages/AdminVeterinaria.test.tsx`
  - NIT visible no editable.
  - Datos fiscales en payload de clinica.
  - Ultimo acceso visible.

## Evidencia tecnica

Backend:

- `api/src/modules/tenant/backoffice.service.ts`
- `api/src/modules/tenant/backoffice.controller.ts`
- `api/src/modules/tenant/dto/backoffice.dto.ts`
- `api/src/modules/tenant/tenant.service.ts`
- `api/src/modules/plataforma/metricas.service.ts`
- `api/src/modules/plataforma/auditoria.service.ts`

Frontend:

- `frontend/src/features/backoffice/api.ts`
- `frontend/src/pages/AdminEntidad.tsx`
- `frontend/src/pages/AdminVeterinaria.tsx`

Tests:

- `api/test/unit/backoffice.service.spec.ts`
- `api/test/unit/plataforma.service.spec.ts`
- `frontend/src/pages/AdminEntidad.test.tsx`
- `frontend/src/pages/AdminVeterinaria.test.tsx`

## Validaciones

API:

- `npm --prefix api run typecheck`: PASS.
- `npm --prefix api run lint`: PASS con 3 warnings preexistentes (`wompi.service.ts`, `tenant.service.ts`).
- `npm --prefix api run test:unit`: PASS, 45 suites, 504 tests.
- `npm --prefix api run build`: PASS.

Frontend:

- `npm --prefix frontend run typecheck`: PASS.
- `npm --prefix frontend run lint`: PASS con 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`.
- `npm --prefix frontend run test:run`: PASS, 83 files, 362 tests.
- `npm --prefix frontend run build`: NO EJECUTADO. El script incluye `node scripts/verify-prod-build.mjs`, que requiere verificacion production/Firebase/API real. Se omite por regla de no tocar produccion ni inyectar secrets.

Repo:

- `git diff --check`: PASS. Solo advertencias CRLF de Git.
- `git status --short`: conserva cambios preexistentes no incluidos: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`.

Rules/emuladores/E2E:

- No ejecutados en Fase 5. No se modificaron `firestore.rules`, `storage.rules` ni flujos E2E; rules/emulator fue cubierto en Fase 4. La cobertura multirol/E2E queda para Fase 8.

## Riesgos restantes

- Metricas territoriales usan ciudad/zona persistida; no hay geocodificacion ni mapas avanzados. Esto queda como P2/posible fase posterior si el PDF exige mapa visual.
- Vincular sede existente opera por ID de veterinaria; busqueda asistida por correo/NIT o flujo de aprobacion tecnica enriquecido queda para Fase 6.
- Plan maestro/Wompi real sigue mock/local; integracion real y conciliacion productiva no se ejecutan por reglas del loop.

## Gate

- Funcionalidad requerida implementada: SI.
- Tests nuevos/actualizados relevantes: SI.
- Typecheck pasa: SI.
- Lint pasa sin errores: SI.
- Tests seguros pasan: SI.
- Build API pasa: SI.
- Build frontend seguro: NO EJECUTADO por verificacion production.
- Deploy/push/merge: NO.
- Secrets/.env: NO tocados.
- Regresion funcional conocida: NO.
