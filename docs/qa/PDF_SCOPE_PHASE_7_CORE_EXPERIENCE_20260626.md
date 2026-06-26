# PDF Scope Phase 7 - Core experience, onboarding, notifications and amendments

Fecha: 2026-06-26.

Fuente principal: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

Reporte base: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.

## Resultado

Estado: PASS.

Commit esperado: `feat(core): complete onboarding notifications dashboards and amendments`.

Veredicto de fase: se cerraron las brechas P1/P2 transversales verificables en local: email verification ahora bloquea operacion, onboarding crea cuenta v2 con plan owner y trial, inactividad cierra sesion, perfil alimenta firma/foto/matricula/password reset, notificaciones criticas tienen canal email server-side mock/provider-aware, dashboard redirige usuarios sin membresia a onboarding y la UI de enmiendas queda explicita para historias aprobadas.

## Cambios funcionales

### Auth, email verification e inactividad

- `api/src/common/auth/auth.guard.ts`: rechaza con 403 tokens Firebase con `email_verified=false`.
- `api/src/common/auth/auth-user.interface.ts`: agrega `emailVerified` al usuario resuelto.
- `frontend/src/features/auth/hooks.tsx`: reenvia verificacion si Firebase reporta email no verificado y bloquea operacion; agrega cierre de sesion por inactividad configurable con `VITE_SESSION_INACTIVITY_HOURS`.
- `frontend/src/features/auth/hooks.test.tsx`: cubre bloqueo por email no verificado e inactivity logout.

### Onboarding por tipo de cuenta

- `api/src/modules/tenant/dto/onboarding.dto.ts`: DTO de onboarding para `vet_individual`, `veterinaria` y `entidad`.
- `api/src/modules/tenant/tenant.service.ts`: crea cuenta v2, membership/claims v2 y suscripcion `trial_activa` local para el plan owner sin Wompi real.
- `api/src/modules/tenant/me.controller.ts`: expone `POST /v1/me/onboarding` y devuelve perfil actualizado con `refreshTokenRequired`.
- `frontend/src/features/tenant/api.ts`: agrega `completarOnboarding`.
- `frontend/src/pages/Onboarding.tsx`: UI operativa para seleccionar tipo de cuenta, nombre, ciudad/pais y refrescar claims.
- `frontend/src/pages/Dashboard.tsx`: redirige a `/onboarding` si `/v1/me` no devuelve rol/membresia.
- `frontend/src/App.tsx`: registra ruta protegida `/onboarding`.

### Perfil clinico

- `api/src/modules/tenant/dto/actualizar-perfil.dto.ts`: admite `foto`, `firmaProfesional` y `firmaTexto`.
- `api/src/modules/tenant/tenant.service.ts` y `me.controller.ts`: persisten y exponen firma/foto para PDF y UI.
- `frontend/src/features/tenant/api.ts` y `frontend/src/types/index.ts`: contrato tipado de firma/foto.
- `frontend/src/pages/Perfil.tsx`: edita foto URL, firma profesional y dispara recuperacion/cambio de contrasena por Firebase; email sigue no editable.

### Notificaciones y email transaccional

- `api/src/modules/email/email.service.ts`: agrega `enviarNotificacion` generico con mock/provider real server-side y rate limit existente.
- `api/src/modules/plataforma/notificaciones.service.ts`: para eventos criticos (`consumo_80`, `consumo_100`, suscripciones, pagos, recordatorios, invitaciones, PDF, consulta aprobada) intenta email transaccional, conserva in-app y guarda estado `mock`, `enviado`, `provider_not_configured`, `sin_destinatario` o `error`.
- `api/src/modules/plataforma/plataforma.module.ts`: importa `EmailModule`.
- El canal email real no se habilito ni se configuro por regla del loop; queda provider-aware y probado con mock/fallo controlado.

### Enmiendas

- `frontend/src/features/consultas/api.ts`: agrega `crearEnmiendaConsulta` por `/v1/consultas/:id/enmienda`.
- `frontend/src/pages/DetalleConsulta.tsx`: muestra panel especifico solo en consultas aprobadas, obliga motivo y crea enmienda sin editar la historia aprobada.

## Tests agregados o actualizados

- `api/test/unit/guards.spec.ts`
  - Email no verificado bloquea endpoint operativo.
- `api/test/unit/tenant.service.spec.ts`
  - Onboarding entidad crea owner, claims v2 y trial.
  - Onboarding vet individual crea `planOwnerType=vet` y evita pisar membresia previa.
- `api/test/unit/me.controller.spec.ts`
  - Perfil expone/actualiza firma/foto.
- `api/test/unit/plataforma.service.spec.ts`
  - Email transaccional para eventos criticos.
  - No email para notificaciones no criticas.
  - In-app conserva estado si provider email no esta configurado.
- `frontend/src/features/auth/hooks.test.tsx`
  - Email verification e inactividad.
- `frontend/src/features/tenant/api.test.ts`
  - `PATCH /v1/me` con firma.
  - `POST /v1/me/onboarding`.
- `frontend/src/pages/Onboarding.test.tsx`
  - Alta de entidad, refresh de claims y payload.
- `frontend/src/pages/Dashboard.test.tsx`
  - Redireccion a onboarding sin membresia; fallback legacy preservado.
- `frontend/src/features/consultas/api.test.ts`
  - Enmienda por `/v1`.
- `frontend/src/components/Navbar.test.tsx`, `frontend/src/features/tenant/hooks.test.tsx`
  - Contrato `/v1/me` ampliado con firma.

## Evidencia tecnica

Backend:

- `api/src/common/auth/auth.guard.ts`
- `api/src/common/auth/auth-user.interface.ts`
- `api/src/modules/email/email.service.ts`
- `api/src/modules/plataforma/notificaciones.service.ts`
- `api/src/modules/plataforma/plataforma.module.ts`
- `api/src/modules/tenant/dto/onboarding.dto.ts`
- `api/src/modules/tenant/dto/actualizar-perfil.dto.ts`
- `api/src/modules/tenant/me.controller.ts`
- `api/src/modules/tenant/tenant.service.ts`

Frontend:

- `frontend/src/App.tsx`
- `frontend/src/features/auth/hooks.tsx`
- `frontend/src/features/tenant/api.ts`
- `frontend/src/pages/Onboarding.tsx`
- `frontend/src/pages/Dashboard.tsx`
- `frontend/src/pages/Perfil.tsx`
- `frontend/src/features/consultas/api.ts`
- `frontend/src/pages/DetalleConsulta.tsx`
- `frontend/src/types/index.ts`

Tests:

- `api/test/unit/guards.spec.ts`
- `api/test/unit/tenant.service.spec.ts`
- `api/test/unit/me.controller.spec.ts`
- `api/test/unit/plataforma.service.spec.ts`
- `frontend/src/features/auth/hooks.test.tsx`
- `frontend/src/features/tenant/api.test.ts`
- `frontend/src/pages/Onboarding.test.tsx`
- `frontend/src/pages/Dashboard.test.tsx`
- `frontend/src/features/consultas/api.test.ts`

## Validaciones

API:

- `npm --prefix api run typecheck`: PASS.
- `npm --prefix api run lint`: PASS con 2 warnings preexistentes en `api/src/modules/saas/wompi.service.ts`.
- `npm --prefix api run test:unit`: PASS, 45 suites, 512 tests.
- `npm --prefix api run build`: PASS.

Frontend:

- `npm --prefix frontend run typecheck`: PASS.
- `npm --prefix frontend run lint`: PASS.
- `npm --prefix frontend run test:run`: PASS, 84 files, 368 tests.
- `npm --prefix frontend run guard:commercial-client-boundaries`: PASS.
- `npm --prefix frontend run build`: no ejecutado completo en esta fase porque el script incluye `scripts/verify-prod-build.mjs`, que exige configuracion production/Firebase real. No se modifico `.env`, no se inyectaron secrets y no se toco produccion.

Repo:

- `git diff --check`: PASS. Solo advertencias CRLF de Git.
- `git status --short`: conserva cambios preexistentes no incluidos: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`.

Rules/emuladores/E2E:

- No ejecutados en Fase 7. No se modificaron `firestore.rules` ni `storage.rules`; smoke multirol/E2E queda para Fase 8.

## Riesgos restantes

- Email transaccional real sigue dependiendo de provider server-side habilitado; bajo las reglas del loop no se configuro proveedor real.
- Logout por inactividad queda verificado en frontend; auditoria server-side de logout/login completo requiere endpoint/evento adicional o integracion Auth observable en Fase 8/9.
- Onboarding crea trial local y plan owner v2; checkout/pago real Wompi queda fuera por regla del loop.
- E2E multirol aun no prueba el flujo completo en navegador; queda para Fase 8.

## Gate

- Funcionalidad requerida implementada: SI, para alcance transversal verificable sin proveedores reales.
- Tests nuevos/actualizados relevantes: SI.
- Typecheck pasa: SI.
- Lint pasa sin errores: SI.
- Tests seguros pasan: SI.
- Build API pasa: SI.
- Build frontend seguro: NO ejecutado completo por verificador productivo; typecheck, guard y tests PASS.
- Deploy/push/merge: NO.
- Secrets/.env: NO tocados.
- Regresion funcional conocida: NO.
