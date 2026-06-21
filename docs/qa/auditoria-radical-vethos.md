# Auditoria radical PDF-first - Vethos AI / VetIA

Fecha: 2026-06-21
Rama: `codex/pdf-first-audit-vethos-20260621`
Fuente: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`
Restricciones respetadas: no deploy, no push, no secretos, no cambios en produccion.

## Resumen ejecutivo

El producto tiene una base amplia: API Nest `/v1`, RBAC V2, backoffice, metricas, suscripciones, Wompi server-side, PDF server-side, vacunas, citas, brigadas y una suite de tests grande. Pero no esta listo para declararse cumplimiento PDF-first ni para demo comercial controlada sin cierre previo.

Los bloqueos principales son:

1. El frontend aun conserva caminos legacy con Firestore/Storage/Cloud Functions directos si los flags quedan apagados. El build productivo tiene un verificador que bloquea flags live faltantes, pero el codigo no cumple por defecto la regla "solo `/v1`".
2. La aprobacion de SOAP no garantiza asignacion de N HC dentro del mismo flujo. `HcService` existe y es transaccional, pero `/aprobar` solo conserva `numeroHC` si ya venia en el documento.
3. El PDF oficial solo exporta aprobadas, pero no hay evidencia de logo real renderizado y puede salir sin HC obligatorio. El canal WhatsApp/email/download tampoco queda completamente auditado por canal.
4. Las validaciones obligatorias no estan verdes: API unit falla 1 test, frontend lint falla y frontend build falla por verificacion productiva.
5. Varias capacidades PDF existen en pantalla o API, pero estan parciales: metricas de veterinario/admin veterinaria, plan visible de vet independiente, quick appointment sin paciente, NIT restringido, reset password, conflicto de planes, mapas/censo territorial, reconciliacion Wompi.

## P0 bloqueante

| ID | Bloqueo | Evidencia | Cierre minimo |
|---|---|---|---|
| P0-01 | Validaciones locales no estan verdes. | `npm run test:unit --prefix api` falla en `api/test/unit/vacunas.service.spec.ts`; `npm run lint --prefix frontend` falla con 9 errores; `npm run build --prefix frontend` falla en `verify-prod-build`. | Corregir o justificar con issue aceptado; repetir comandos y guardar evidencia. |
| P0-02 | Frontend no es `/v1`-only por defecto. | Imports/uso de `firebase/firestore` en `features/auth`, `features/pacientes`, `features/consultas`, `features/brigadas`, `pages/Perfil`, `pages/DetalleConsulta`, `lib/orgContext`; flags default false en `featureFlags.ts`. | Hacer flags `/v1` obligatorios para cualquier demo comercial y bloquear imports Firestore fuera de legacy no productivo. |
| P0-03 | HC no se asigna obligatoriamente al aprobar. | `ConsultasService.aprobar` solo devuelve `data.numeroHC` si existia; `POST /consultas/:id/hc` es un paso separado. | Generar HC dentro de `/aprobar` o hacer aprobacion fail-closed si no logra asignarlo. |
| P0-04 | PDF clinico no cumple contrato completo. | `PdfService` exige aprobada, pero el header usa branding texto y no hay prueba de logo real; modelo puede usar `S/N`; WhatsApp abre link sin auditoria de canal. | Logo real desde cuenta, firma/matricula obligatorias, HC obligatorio, auditoria por canal. |
| P0-05 | Jobs/vacunas tienen inconsistencia activa. | Test de vacunas espera `proxima_a_vencer` y recibe `vencida` para recordatorio interno. | Alinear fecha fija/regla de estado y demostrar job semanal. |
| P0-06 | No hay smoke de demo multirol con dataset controlado. | La auditoria fue repo/local; no se tocaron cuentas prod. | Ejecutar smoke con roles `veterinario`, `admin_veterinaria`, `admin_entidad`, `superadmin`, `sistema` en entorno controlado. |

## Addendum Fase 0 - 2026-06-21

Se cerraron los gates locales de Fase 0 sin deploy, push, secretos ni escrituras productivas:

| ID | Estado posterior | Evidencia |
|---|---|---|
| P0-01 | Cerrado localmente. | API typecheck/lint/build/unit pasan; frontend lint/typecheck/test/build pasa con perfil live controlado. Lint conserva warnings no bloqueantes documentados. |
| P0-02 | Mitigado como gate, no cerrado funcionalmente. | `frontend/scripts/guard-commercial-client-boundaries.mjs` bloquea nuevos imports Firestore/Storage/Functions fuera de allowlist; `docs/qa/FIRESTORE_LEGACY_EXIT_PLAN.md` lista la deuda restante. |
| P0-05 | Cerrado para divergencia test/servicio; job smoke pendiente. | `vacunas.service.spec.ts` usa reloj fijo y valida recordatorios `proxima_a_vencer`/`vencida` con `dedupeKey` estable. Falta ejecutar job semanal con fecha fija. |
| P0-03 | Abierto. | HC obligatorio en `/aprobar` no fue implementado en esta fase. |
| P0-04 | Abierto. | PDF con logo/firma/matricula/HC obligatorio y auditoria por canal no fue implementado en esta fase. |
| P0-06 | Abierto. | No se ejecuto smoke multirol ni se tocaron cuentas productivas. |

Detalle: `docs/qa/P0_GATE_EVIDENCE.md`.

## Addendum Fase 1 - P0 clinico/legal - 2026-06-21

Se cerraron localmente los bloqueos clinico-legales P0 sin deploy, push, secretos ni escrituras productivas:

| ID | Estado posterior | Evidencia |
|---|---|---|
| P0-03 | Cerrado localmente. | `/v1/consultas/:id/aprobar` asigna `numeroHC` dentro de la transaccion de aprobacion, conserva HC existente, falla cerrado si no puede asignarlo y no duplica consumo por reintentos/concurrencia. |
| P0-04 | Cerrado localmente para PDF individual. | PDF oficial server-side rechaza no aprobadas, rechaza HC vacio/`S/N`, exige matricula y firma textual/profesional, resuelve logo server-side con fallback controlado, omite secciones clinicas vacias y audita `download`, `whatsapp`, `email` por canal. |
| P0-06 | Abierto. | No se ejecuto smoke multirol con dataset controlado ni se validaron cuentas productivas; no declarar demo-ready todavia. |

Evidencia detallada: `docs/qa/P0_CLINICAL_LEGAL_EVIDENCE.md`.

## Addendum Fase 2 - Smoke multirol controlado - 2026-06-21

Se cerro localmente el bloqueo `DEMO-002` / P0-06 sin deploy, push, secretos reales, cuentas de clientes ni escrituras productivas:

| ID | Estado posterior | Evidencia |
|---|---|---|
| P0-06 | Cerrado local/controlado. | Seed sintetico en Firebase emulators con `veterinario`, `admin_veterinaria`, `admin_entidad`, `superadmin` y sistema/worker; smoke API `/v1` valido HC/PDF/share/auditoria, backoffice por rol y jobs minimos. |
| Superadmin V2 | Cerrado localmente. | El smoke detecto que `role=superadmin` sin `rol` no veia auditoria global; se corrigio `esSuperadmin` y se agrego test. |
| Sistema/jobs | Cerrado local/controlado. | `/v1/sistema/jobs/run` falla sin secreto y con secreto incorrecto, pasa con secreto local, genera `jobEventos` de vacuna/invitacion/consumo y auditoria `job.sistema`. |

Evidencia detallada: `docs/qa/SMOKE_MULTIROL_EVIDENCE.md`.

## P1 antes de demo comercial

| Area | Gap | Accion |
|---|---|---|
| Metricas por rol | `/metricas` en `roleNavigation.ts` solo permite `admin_entidad` y `superadmin`; PDF exige vet y admin veterinaria. | Habilitar ruta/panel dedicado por rol y probar `canAccessPath`. |
| Agenda | API/UI de creacion exige paciente; PDF permite cita rapida sin paciente y duraciones 15/30/45/60. | Extender DTO/UI y tests. |
| Pacientes | Faltan campos PDF de propietario separados (apellidos/documento) y filtro por ultima consulta/paginacion. | Completar DTO, UI y busqueda. |
| Signos vitales | No cubre TLLC/TRPC y deshidratacion % como contrato completo. | Extender tipos, formulario, PDF y tests. |
| Plan de vet independiente | Guard permite URL, pero `capabilities.ts` no incluye `veterinario` en modulo `suscripcion`. | Mostrar "Mi plan" al vet independiente. |
| Admin veterinaria/entidad | NIT no esta modelado como solo lectura/editable por superadmin; logo no alimenta PDF. | Agregar NIT y conectar logo a PDF. |
| Superadmin | Reset password, crear vet manual, extender trial y bloqueo/reactivacion de suscripcion no estan completos en UI. | Habilitar flujos seguros o declararlos fuera de demo. |
| Planes | Modelo de plan usa `individual`/`entidad`/`ambos`, no separa `veterinaria`. | Separar tipos PDF y migrar datos. |
| Cobros | Reconciliacion Wompi/orphan payments y acciones de cartera son parciales. | Definir modo demo/sandbox/productivo y completar panel. |
| Jobs security | `WorkerGuard` usa `x-worker-secret`; reglas internas piden OIDC en prod. | Agregar OIDC Cloud Tasks/Scheduler o excepcion aprobada. |
| Audit logs | No vi prueba/politica efectiva de retencion 12 meses ni before/after universal. | Agregar contrato de auditoria y retencion. |

## P2 mejora posterior

| Area | Gap | Accion |
|---|---|---|
| Diseno | Colores hardcoded y estilos inline siguen en componentes/paginas. | Migrar a tokens y agregar regla lint/grep. |
| Territorial | Mapas, zonas, censo animal y brigadas impact estan parciales. | Implementar cuando el dataset tenga zona normalizada. |
| Fase 2 billing | MRR, dunning automatico y DIAN son fase 2 del PDF. | Mantener rotulados como fase 2, fuera de demo F1. |
| Owner notifications | WhatsApp/SMS/API real al propietario no esta en fase actual. | Mantener safe link/email controlado y copy explicito. |
| Performance | Bundle principal frontend supera 500 kB minificado. | Code splitting por rutas pesadas antes de crecimiento comercial. |

## Plan por fases

### Fase 0 - Cierre de gates

1. Corregir test de vacunas o la expectativa temporal.
2. Corregir lint frontend sin cambios funcionales grandes.
3. Ejecutar build con variables live/preview controladas y flags `/v1` true.
4. Crear check estatico contra Firestore directo en builds comerciales.

### Fase 1 - Contrato clinico legal/demo

1. HC obligatorio en aprobacion.
2. PDF server-side con logo real, firma, matricula, HC, secciones dinamicas y auditoria por canal.
3. Perfil/firma/matricula via `/v1/me`, sin Firestore directo.
4. Smoke veterinario: paciente -> SOAP -> aprobar -> PDF -> WhatsApp/email controlado.

### Fase 2 - Roles y negocio

1. Arreglar visibilidad de metricas para veterinario/admin veterinaria.
2. Completar plan de vet independiente y Wompi demo/sandbox por cuenta.
3. Completar Admin Veterinaria y Admin Entidad con NIT, seats, invitaciones, area tecnica y dashboards.
4. Superadmin: acciones sensibles seguras o fuera de demo con copy claro.

### Fase 3 - Sistema y seguridad

1. OIDC para workers o excepcion de seguridad formal.
2. Jobs con fecha fija y evidencia de consumo/suscripcion/vacunas/citas.
3. Auditoria con retencion y before/after.
4. E2E multirol con dataset controlado.

## Comandos ejecutados

| Comando | Resultado |
|---|---|
| `npm ci --prefix api` | exit 0; 850 packages; npm audit reporta 47 vulnerabilidades (43 moderate, 4 high). |
| `npm run typecheck --prefix api` | exit 0. |
| `npm run lint --prefix api` | exit 0; 4 warnings (`suscripciones.service.ts`, `wompi.service.ts`, `tenant.service.ts`). |
| `npm run build --prefix api` | exit 0. |
| `npm run test:unit --prefix api` | exit 1; 42 suites pass, 1 fails: `VacunasService crea recordatorio interno al registrar vacuna proxima o vencida`; esperaba `dedupeKey` con `proxima_a_vencer`, recibio `vacuna:v1:vencida:2026-06-20`. |
| `npm ci --prefix frontend` | exit 0; 724 packages; npm audit reporta 2 vulnerabilidades (1 moderate, 1 high). |
| `npm run lint --prefix frontend` | exit 1; 9 errors, 3 warnings. Errores: hook `use` en `e2e/helpers/visual-auth.ts`, vars sin uso en `e2e/ia-mock-local.spec.ts`, setState en effect en `NotificationBell.tsx`, fast refresh en `Primitives.tsx`, vars sin uso en `features/brigadas/api.ts`. |
| `npm run typecheck --prefix frontend` | exit 0. |
| `npm run test:run --prefix frontend` | exit 0; 81 files, 350 tests passed. |
| `npm run build --prefix frontend` | exit 1; Vite build genera `dist`, falla `verify-prod-build` por missing `VITE_USE_API_HC/IA/DOCS/CRUD=true` y missing Firebase web config tokens/assignments. |

## Notas de evidencia

- `firestore.rules` todavia permite accesos clinicos legacy a `pacientes`, `consultas`, `citas`, `vacunas` por `orgId`/owner; varias colecciones sensibles bloquean writes cliente.
- `storage.rules` bloquea escritura cliente de `historiales/{orgId}/...`; logos y fotos usan paths scoping.
- `functions/` conserva Cloud Functions legacy: `generarNumeroHC` con contador global y `enviarHistorialEmail` callable. No debe ser camino productivo nuevo.
- Wompi esta planteado server-side por tenant; Superadmin muestra que checkout global esta deshabilitado. Esto es correcto para demo si se rotula como sandbox/demo/pendiente por cuenta.
- No se hizo deploy, push, staging ni escritura intencional a produccion durante esta auditoria.
