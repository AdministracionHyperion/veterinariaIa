# Final Release Readiness - Vethos AI

Fecha: 2026-06-17  
HEAD final de release desplegado: `c06d908818f31db8ad85e310ceab494a68a94484`  
API produccion: Cloud Run `vetia-api-00026-yot` / codigo `c06d908` / URL `https://vetia-api-cwepwj6irq-uc.a.run.app`  
Frontend produccion: Firebase Hosting desplegado y verificado contra esa API productiva.  
Decision: **GO postdeploy**, con monitoreo P1 normal de operacion.

## Alcance Validado

Este gate cubre el estado posterior a:

- RBAC V2, Runtime V2 y claims V2.
- Indices Firestore V2.
- Clinica F1: diagnostico estructurado, evolucion y vacunas.
- Negocio F1: plan, consumo, suscripcion, cartera y recibos.
- Cobros F1 con recibo idempotente.
- Jobs internos idempotentes.
- Auditoria ampliada.
- E2E critico clinico y de roles.
- Polish premium frontend.

Postdeploy: se ejecuto solo deploy de Firebase Hosting para corregir el bundle frontend vivo hacia la API productiva `vetia-api-cwepwj6irq-uc.a.run.app`. No se ejecuto backend deploy, functions deploy, rules deploy, push ni migracion real.

## Estado Del Repo

- `git status --short`: limpio antes del cierre postdeploy; despues solo cambian estos documentos.
- HEAD final de release desplegado: `c06d908818f31db8ad85e310ceab494a68a94484`.
- API productiva confirmada: revision Cloud Run `vetia-api-00026-yot`, codigo `c06d908`.
- Frontend productivo confirmado: Firebase Hosting sirve bundle con `https://vetia-api-cwepwj6irq-uc.a.run.app`; no contiene `https://vetia-api-306398232425.us-central1.run.app` ni `api.vethosia.com`.
- Stash ops confirmado intacto durante la auditoria: `stash@{0}: On local/vetia-stabilization: wip ops scripts not part of delivery`.
- El arbol versionado no incluye basura de entrega detectada: `.env`, `node_modules/`, `dist/`, `build/`, `api-boot.log`, `api-run.log` ni `api/scripts/ops/`.

## Roles Canonicos Postdeploy

Roles humanos canonicos V2 alineados con el PDF funcional:

- `superadmin`
- `admin_entidad`
- `admin_veterinaria`
- `veterinario`

`asistente` queda solo como `rol` legacy/deprecated: no es rol canonico V2, no debe poder invitarse/crearse en flujos nuevos y no recibe permisos V2 nuevos. `sistema` queda solo como actor interno server-side para jobs, auditoria y procesos automaticos; no es usuario Auth ni rol asignable.

## Evidencia Local Ejecutada

API:

- `cd api; npm run build`: OK.
- `cd api; npm run test:unit -- access --runInBand`: OK, 37 suites / 295 tests.
- `cd api; npm run test:unit -- tenant --runInBand`: OK, 37 suites / 295 tests.
- `cd api; npm run test:unit -- consultas --runInBand`: OK, 37 suites / 295 tests.
- `cd api; npm run test:unit -- pacientes --runInBand`: OK, 37 suites / 295 tests.

Nota: por la configuracion actual de Jest, estos patrones ejecutan el proyecto unitario completo.

Frontend:

- `cd frontend; npm run typecheck`: OK.
- `cd frontend; npm run build`: OK. Warning no bloqueante: chunk principal mayor a 500 kB.
- `cd frontend; npm run test:run -- rbac Navbar RoleRoute Dashboard`: OK, 4 suites / 35 tests.
- `cd frontend; npm run test:run -- consultas pacientes vacunas DetallePaciente DetalleConsulta`: OK, 16 suites / 67 tests.
- `cd frontend; npm run test:run -- saas Dashboard Suscripcion metricas notificaciones rbac`: OK, 9 suites / 38 tests.
- `cd frontend; npm run test:run -- tenant`: OK, 2 suites / 4 tests.
- `cd frontend; npm run e2e -- smoke.spec.ts ia-mock-local.spec.ts roles-principales.spec.ts --workers=1`: OK, 9 tests.

Nota E2E: el webserver emitio logs de `FirebaseError: auth/network-request-failed` al intentar cargar `/v1/me`, pero las specs pasaron. Mantenerlo como ruido a observar en consola; no bloquea este gate.

## Matriz QA

Reglas criticas recientes:

- R86-R95: SaaS/RBAC/claims/invitaciones/rollback V2 cubiertos por unit tests.
- R100-R105: Clinica F1 y negocio F1 cubiertos por unit/frontend tests.
- R106-R111: Runtime V2 e indices Firestore cubiertos por unit tests.
- R112-R116: Cobros, cartera, jobs y auditoria cubiertos por unit tests.
- R117-R118: Flujos E2E clinico y roles principales cubiertos por Playwright.
- R119-R120: Wompi por planOwner con secretos persistentes en GCP Secret Manager; Firestore solo guarda nombres de recurso; boot sin Wompi global.

Parciales historicos no bloqueantes para deploy controlado:

- R2 `OK (parcial)`: login/whitelist tiene cobertura parcial. Mitigar con smoke manual de login y `/v1/me` en prod antes de promover trafico.
- R30 `OK (parcial)`: PWA/offline shell/background sync parcial. No bloquea SaaS clinico si no se anuncia offline completo.
- Checklist clinico historico indica flujo local parcial con IA mock; R117 ya cubre el flujo E2E critico con mock local.

## Decision Go / No-Go

**GO controlado** si se cumplen estas condiciones operativas antes de trafico:

1. Desplegar indices Firestore antes de activar la nueva revision API.
2. Validar que todos los secrets prod existen y corresponden al modo real: IA, worker y email. Wompi global ya no es prerequisito de deploy; cada cuenta configura su proveedor desde la app.
3. Desplegar API en Cloud Run con `--no-traffic`, smoke contra URL de revision y solo despues promover.
4. Desplegar frontend apuntando a la API validada.
5. Ejecutar smoke post-deploy con usuarios de prueba por rol antes de abrir a usuarios reales.

No hay P0 detectado en esta auditoria.

## Riesgos

### P0

Ninguno detectado.

### P1

- **Orden de indices**: las queries Runtime V2 por `accountId`, `entidadId`, `veterinariaId`, `pacienteId` y `fechaHora` deben tener indices creados antes de trafico. Mitigacion: desplegar `firestore:indexes` primero y esperar estado `READY`.
- **Secrets y modo prod**: `NODE_ENV=production` bloquea mocks y exige `IA_WORKER_SECRET` de minimo 32 chars. Wompi global ya no es prerequisito, pero la service account de Cloud Run debe poder crear secretos, agregar versiones y leer versiones latest en Secret Manager. Mitigacion: validar IAM antes de trafico y hacer transaccion Wompi sandbox/controlada por cuenta antes de usuarios reales.
- **CORS y comando gcloud**: `CORS_ORIGIN` contiene coma. Usar delimitador alterno en `--set-env-vars`; no copiar comandos antiguos con coma plana.
- **Reglas Firebase direct-client**: la API es la fuente de autorizacion porque usa Admin SDK y `/v1`; no habilitar acceso cliente directo a Firestore/Storage para modelos V2 fuera de lo ya cubierto. Mantener reglas legacy compatibles y smoke de Storage/historiales.
- **Claims V2 en usuarios reales**: si un usuario no refresca token tras cambio de membresia, puede ver claims antiguos hasta refresh. Mitigacion: forzar refresh/logout/login en smoke de roles y comunicarlo en rollout.

### P2

- Chunk frontend mayor a 500 kB. No bloquea deploy; optimizar code splitting despues.
- Logs E2E de `auth/network-request-failed` en entorno local. No bloquea, pero observar Sentry/console prod.
- Functions legacy siguen presentes. No retirarlas ni redesplegarlas salvo necesidad puntual.
- DIAN y dunning automatico no estan en alcance F1. No prometerlos en release.

## Que No Debe Desplegarse Todavia

- Migraciones reales o backfill real de datos.
- Eliminacion de legacy `orgId`/`rol`.
- Retiro de `functions/` legacy.
- Cambios en `api/scripts/ops/`.
- Jobs cron productivos nuevos si no estan calendarizados y monitoreados.
- DIAN, dunning automatico o cobros adicionales fuera de Wompi F1.

## Criterio De Exito

El deploy controlado se considera exitoso si:

- Cloud Run nueva revision responde `GET /v1/health`.
- `/v1/me` retorna rol/scope esperado para usuarios de prueba legacy y V2.
- Listado/creacion de paciente y consulta no cruza tenant.
- SOAP se puede generar con provider configurado o fallback esperado.
- Aprobacion de consulta genera HC/PDF.
- Suscripcion, checkout y `/v1/pagos/me` responden sin datos falsos.
- Roles canonicos `veterinario`, `admin_entidad`, `admin_veterinaria` y `superadmin` muestran modulos correctos.
- Usuarios legacy `asistente` quedan limitados y sin acciones criticas ni permisos V2 nuevos.
