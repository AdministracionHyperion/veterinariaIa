# PDF Scope Compliance Audit - 2026-06-26

Fuente principal de verdad: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.

## Resumen ejecutivo

El repositorio implementa una parte importante del alcance funcional del PDF, especialmente en la API NestJS: RBAC v2, aislamiento tenant, flujo SOAP con aprobacion transaccional, PDF clinico server-side, Wompi server-side, invitaciones v2, backoffice multirol, auditoria, jobs internos y pruebas unitarias amplias.

No cumple todavia al 100% el PDF como producto funcional completo. La brecha principal es de integracion y endurecimiento: el frontend aun mantiene caminos legacy directos a Firestore/Storage/Cloud Functions detras de feature flags que por defecto estan apagados, el consumo/cobro v2 por cadena no esta conectado de forma consistente al flujo principal de aprobacion, varios sistemas automaticos existen como endpoint/job interno pero no quedan verificados como scheduler productivo desde el repo, y notificaciones por email/plataforma son parciales.

Veredicto final: **Cumple parcialmente**.

Porcentaje global estimado: **58%**.

Este porcentaje no cuenta documentacion como cumplimiento. Se basa en codigo funcional, rutas, rules, tests y configuracion local.

## Lectura del PDF

El PDF no tenia capa de texto extraible: `pypdf` encontro 29 paginas con 0 caracteres extraidos. Se uso extraccion local segura renderizando las paginas a imagen con `pypdfium2` en una carpeta temporal y se inspecciono visualmente el contenido del PDF como fuente primaria.

Documento identificado visualmente: `Vethos - Alcances Funcionales v2.0`, actualizado el 16 de junio de 2026.

## Stack y repo

| Item | Resultado |
|---|---|
| Repo | `veterinariaIa` |
| Rama | `design/business-overview-visual-cleanup-vethos-20260621` |
| Commit | `5f5198f108dcf1d4c5029e64cb77f054de4f8457` |
| Package manager | npm por subproyecto (`api`, `frontend`, `functions`) |
| Backend | NestJS 10, TypeScript, Firebase Admin, Firestore, Storage, PDFKit, Wompi, Cloud Tasks opcional |
| Frontend | React 19, Vite 8, Firebase client, TanStack Query, Vitest, Playwright |
| Functions legacy | Firebase Functions v1 para `generarNumeroHC` y `enviarHistorialEmail` |
| Rules | `firestore.rules`, `storage.rules` |
| CI | `.github/workflows/ci.yml` |

Estado inicial observado: `docs/GUIA_DESPLIEGUE_PRODUCCION.md` modificado y `.codex/` sin trackear. No se tocaron.

## Porcentaje por rol

| Rol | Estimado | Estado | Motivo principal |
|---|---:|---|---|
| Veterinario | 64% | Parcial | Flujos clinicos existen, pero frontend default aun puede operar legacy directo y HC/PDF antes de flags API completos. |
| Admin Veterinaria | 58% | Parcial | Consola, equipo, invitaciones y consumo existen; faltan ultimo acceso, seats/plan chain robusto, datos fiscales completos y metricas completas. |
| Admin Entidad | 55% | Parcial | Sedes, freelancers, consumo y brigadas existen; faltan NIT, cobertura/censo avanzado, plan maestro 100% conectado al consumo real y metricas territoriales completas. |
| Super Admin | 62% | Parcial | Backoffice, planes, pagos, area tecnica, auditoria y configuracion existen; varios paneles son readonly/pending y conciliacion/cartera no es completa. |
| Sistema | 50% | Parcial | Jobs internos y tests existen; no queda verificado scheduler productivo en repo y algunas reglas automaticas no bloquean toda la superficie. |
| Transversales | 46% | Parcial | Auth y guards existen; email verification/onboarding/HTTPS no son plenamente verificables localmente, y el frontend no cumple "solo /v1" por defecto. |

## Matriz completa por modulo

| Modulo PDF | Estado | Evidencia funcional | Riesgo | Falta exacta | Prioridad |
|---|---|---|---|---|---|
| Modelo general: 3 tipos de cuenta/plan | PARCIAL | `AuthUser` v2, `access-v2.ts`, `tenant.service.ts`, `pagos-plan-owner.ts`, `plan.types.ts` | La teoria existe, pero parte del consumo usa scope legacy. | Conectar todos los flujos a `accountType`, `planOwnerType`, `planOwnerId`. | P0 |
| Roles: Veterinario, Admin Veterinaria, Admin Entidad, Super Admin, Sistema | PARCIAL | `rbac.ts`, `capabilities.ts`, `auth.guard.ts`, `roles.guard.ts`, `WorkerGuard` | UI/API tienen roles v2, pero `RolesGuard` mapea admins a legacy `admin` y no todos los endpoints tienen scope de servicio. | Auditar endpoint por endpoint con roles v2 estrictos, sin depender solo de jerarquia legacy. | P1 |
| RBAC por contexto | PARCIAL | `access-v2.ts`, `runtime-v2.ts`, `backoffice.service.ts`, tests `access-v2.spec.ts` | Buen backend; frontend legacy puede escribir directo segun flags. | Eliminar o cerrar paths Firestore/Storage/Functions desde frontend funcional. | P0 |
| Paciente pertenece a cuenta, no al vet | PARCIAL | `pacientes.repository.ts`, `tenantScopeForWrite`, `assertOperacionClinica`, tests `access-v2.spec.ts` | Backend v2 lo modela; frontend legacy filtra por `veterinarioId`. | Migrar CRUD paciente 100% a `/v1/pacientes` sin fallback legacy. | P0 |
| Vet vinculado hereda plan | PARCIAL | `tenant.service.ts` claims v2, `suscripciones.service.ts`, `plan-limits.ts`, `BusinessOverview.tsx` | Lectura de plan existe; consumo principal no siempre usa plan owner. | Usar plan owner v2 en consumo/aprobacion/jobs/backoffice. | P0 |
| Duenio del plan es nivel mas alto | PARCIAL | `planOwnerFromUser`, `puedeConfigurarPagos`, `puedeGestionarSuscripcion` | Correcto para pagos/config; incompleto para consumo real. | Resolver plan owner unico y obligatorio en cada flujo de uso/cobro. | P0 |
| Consumo y cobro suben por cadena | PARCIAL | `consumo-v2.ts` y tests; `pagos-plan-owner.ts`; `wompi.service.ts` | `ConsumoService.scopeId()` activo usa `orgId` o `vet_uid`; `consumo-v2.ts` no esta integrado al approve. | Sustituir `ConsumoService` por resolver v2 en aprobacion, jobs, metricas y backoffice. | P0 |
| Mapa entidad -> veterinaria -> veterinario | PARCIAL | `backoffice.service.ts`, `AdminEntidad.tsx`, `AdminVeterinaria.tsx`, tests backoffice | Estructura existe; falta vinculacion existente completa y algunos campos institucionales. | Flujo explicito de vincular sede existente y validaciones completas de jerarquia. | P1 |
| Paciente -> cita -> consulta/SOAP -> historia -> PDF | PARCIAL | `citas.service.ts`, `consultas.service.ts`, `pdf.service.ts`, `Agenda.tsx`, `DetalleConsulta.tsx` | Backend cumple bastante; frontend default aun puede aprobar por Firestore sin descuento/auditoria. | Encender/forzar `/v1` y eliminar aprobacion legacy. | P0 |
| Plan -> suscripcion -> pago/Wompi -> recibo | PARCIAL | `planes.service.ts`, `suscripciones.service.ts`, `wompi.service.ts`, `cobros.service.ts`, `Suscripcion.tsx` | Checkout y recibo existen; cartera/conciliacion global es parcial. | Conciliacion operativa Wompi completa y recibos por scope v2 en todas las vistas. | P1 |
| Ciclo cita | CUMPLE PARCIAL | `cita.types.ts`, `citas.service.ts`, `Agenda.tsx`, `citas.service.spec.ts` | Estados y transiciones existen; recordatorios scheduler no probados end-to-end. | Recordatorio dia anterior/proximas 2h automatico verificado. | P1 |
| Ciclo SOAP | PARCIAL | `consultas.service.ts`, `IaService`, `NuevaConsulta.tsx`, `DetalleConsulta.tsx`, tests SOAP/aprobacion | Backend cumple draft/approve/error/enmienda; frontend crea HC antes de aprobar cuando `useApiHC` esta on/off segun camino. | HC solo al aprobar tambien en frontend; eliminar `generarNumeroHC` en creacion. | P0 |
| Ciclo suscripcion | PARCIAL | `suscripcion.state.ts`, `system-jobs.service.ts`, `wompi.service.ts` | Estados existen; bloqueo de cuenta no cubre toda la superficie, scheduler no se verifica localmente. | Gate global por suscripcion en crear consulta, procesar IA, PDF y nuevas operaciones. | P0 |
| Ciclo invitacion/vinculo | PARCIAL | `invitaciones.service.ts`, `solicitudes-tecnicas.service.ts`, `Invitacion.tsx`, tests | TTL 48h y revision tecnica existen; estados no calzan 1:1 con PDF (`rechazada` usado para revocada/cancelada). | Estados canonicos: enviada, expirada, cancelada, en evaluacion, rechazada, vinculada. | P1 |
| Tabla de disparadores automaticos | PARCIAL | `system-jobs.service.ts`, `plataforma.controller.ts`, `plataforma.service.spec.ts` | Existe job idempotente, pero no se comprobo scheduler activo desde repo y varios canales son internos. | Scheduler productivo/IAM/Cloud Scheduler verificable y smoke con emulador. | P1 |
| Vet - pacientes listado/busqueda/filtros/ficha/propietario | PARCIAL | `Pacientes.tsx`, `features/pacientes`, `pacientes.service.ts`, repo soft delete | UI/API existen; fallback Firestore directo por flag. | Quitar fallback legacy y asegurar paginacion/filtros server-side. | P0 |
| Vet - archivo soft delete | PARCIAL | `PacientesRepository.softDelete`, `firestore.rules`, `Pacientes.tsx` | Backend lo hace; frontend legacy usa `deletedAt` directo. | Forzar `/v1/pacientes/:id` delete soft server-side. | P0 |
| Vet - historial, vacunas, evolucion | PARCIAL | `DetallePaciente`, `EvolucionClinicaPanel`, `VacunasPanel`, `vacunas.service.ts` | Buenas piezas; evolucion no cubre resumen longitudinal IA. | Unificar historial solo aprobado y evolucion clinica completa por cuenta. | P1 |
| Vet - audio/IA/SOAP/signos vitales | PARCIAL | `NuevaConsulta.tsx`, `AudioRecorder`, `IaService`, `consultas/hooks.ts` | IA pasa por `/v1`, pero `/v1/ia/transcribir` y `/v1/ia/soap` no aplican por si solos el gate de consumo/suscripcion; gate esta en `consultas/:id/procesar`. | Usar solo `POST /consultas/:id/procesar` para IA o agregar gate en endpoints sync. | P0 |
| Vet - borrador no descuenta, aprobar descuenta | PARCIAL | `ConsultasService.aprobar`, `reservarUsoEnTransaccion`, tests `aprobar.concurrency.spec.ts` | Backend API cumple; frontend legacy `aprobarConsultaDoc` no descuenta. | Deshabilitar aprobacion legacy y garantizar flags API en prod. | P0 |
| Vet - Nro HC unico al aprobar | PARCIAL | `hc.service.ts`, `ConsultasService.aprobar`; contra: `consultas/hooks.ts` genera HC al crear | Backend correcto; UI legacy/API flag puede asignar HC antes de aprobar. | Mover toda generacion HC al endpoint de aprobacion y eliminar boton/flag previo. | P0 |
| Vet - enmiendas | CUMPLE PARCIAL | `ConsultasService.crearEnmienda`, `enmiendas` rules | Endpoint existe; UI especifica de enmiendas no queda clara. | Pantalla/flujo de enmienda visible para aprobadas. | P1 |
| Vet - diagnostico y recetas | PARCIAL | `DiagnosticoEstructuradoPanel`, `PanelMedicamentos`, `soapNormalize.ts` | Captura y edicion existen; receta formal como documento/canal no esta completa. | Modelo formal de receta, firma, PDF/envio y auditoria especifica. | P2 |
| Vet - exportar PDF solo aprobadas | PARCIAL | `pdf.service.ts` bloquea no aprobadas; `ConsultaActions` solo muestra en aprobada | Backend cumple; legacy client PDF puede generarse/subirse si flags off. | Forzar PDF oficial server-side y eliminar `jsPDF` legacy para flujo productivo. | P0 |
| Vet - PDF completo, logo/firma/matricula/auditoria/canal | PARCIAL | `pdf.service.ts`, `consultas.controller.ts`, `EmailService`, `storage.rules` | Contrato oficial fuerte; email real por flag/proveedor y preview dinamica parcial. | Vista previa server-side, email habilitable por tenant y evidencia de firma/logo en todas las cuentas. | P1 |
| Vet - Agenda dia/semana/mes, crear/editar/cancelar/atender/no-show/walk-in | PARCIAL | `Agenda.tsx`, `citas.service.ts` | Dia/semana/mes, crear, cancelar, atender, no asistio existen; editar/walk-in dedicado parcial. | Editar cita completo y walk-in explicito. | P1 |
| Vet - Recordatorios vacunas | PARCIAL | `Vacunas.tsx`, `vacunas.service.ts`, `system-jobs.service.ts` | Listado/filtros/aplicar/proxima dosis existen; resumen semanal/scheduler no verificado. | Job semanal lunes y notificacion por email/plataforma. | P1 |
| Vet - Mis metricas | PARCIAL | `metricas.service.ts`, `MetricsPanel.tsx`, `VeterinarioCommandCenter` | Cubre pacientes, SOAP, IA time, especies, vacunas, asistencia; diagn/epidemiologia parcial. | Completar set exacto de metricas por PDF y filtros de periodo. | P1 |
| Vet - Mi plan solo independiente | PARCIAL | `puedeVerSuscripcion`, `puedeGestionarSuscripcion`, `Suscripcion.tsx` | UI restringe gestion; consumo chain incompleto. | Asegurar plan vet independiente con pagos/recibo reales y herencia bloqueada. | P1 |
| Vet - Notificaciones | PARCIAL | `notificaciones.service.ts`, `NotificationBell`, `Notificaciones.tsx` | Campana/listado/marcar leida/routing existen; email no generalizado. | Canal email para eventos requeridos y recursos siempre resolubles. | P1 |
| Vet - Perfil | PARCIAL | `Perfil.tsx`, `me.controller.ts`, `ActualizarPerfilDto` | Email no editable; faltan foto/firma/cambio contrasena completo desde `/v1`. | Foto/firma server-side, password flow documentado/implementado. | P1 |
| Vet - Dashboard | PARCIAL | `VeterinarioCommandCenter.tsx`, `Dashboard.tsx` | Widgets agregados existen; depende de metricas parciales y flags. | Completar widgets PDF exactos con datos server-side. | P1 |
| Admin Veterinaria - Mis veterinarios | PARCIAL | `AdminVeterinaria.tsx`, `backoffice.service.ts`, `invitaciones.service.ts` | Invitar, listar, activar/desactivar y consumo existen; ultimo acceso no evidenciado. | Ultimo acceso real, seats v2 conectado, estados activo/inactivo completos. | P1 |
| Admin Veterinaria - Mi veterinaria | PARCIAL | `AdminVeterinaria.tsx`, `backoffice.dto.ts`, storage logos | Datos/logo existen; datos fiscales no completos. | Campos fiscales y validacion fiscal. | P1 |
| Admin Veterinaria - Metricas veterinaria | PARCIAL | `metricas.service.ts`, `MetricsPanel`, `AdminVeterinariaCommandCenter` | Caseload/IA/vacunas/agenda/consumo parcial. | Epidemiologia local, dormidos, no-show y consumo por vet completos. | P1 |
| Admin Veterinaria - Plan y suscripcion solo independiente | PARCIAL | `puedeGestionarSuscripcion`, `Suscripcion.tsx` | Heredado queda solo lectura; plan propio gestionable. | Pruebas E2E por accountType y planOwner. | P1 |
| Admin Veterinaria - Dashboard/notificaciones/perfil | PARCIAL | `Dashboard.tsx`, `AdminVeterinariaCommandCenter`, `Notificaciones`, `Perfil` | Presentes, con brechas de canales/perfil. | Igualar widgets y email requerido por PDF. | P2 |
| Admin Entidad - Mis veterinarias | PARCIAL | `AdminEntidad.tsx`, `backoffice.service.ts` | Crear/listar/activar/desactivar/consumo por sede existen. | Vincular existente formal y consumo consolidado v2 definitivo. | P1 |
| Admin Entidad - Freelance directos | PARCIAL | `crearInvitacionEntidadFreelance`, `AdminEntidad.tsx`, tests tenant | Existe flujo de invitacion/listado. | Gestion operacional completa de freelancers y asignaciones clinicas. | P1 |
| Admin Entidad - Mi entidad | PARCIAL | `AdminEntidad.tsx`, `backoffice.dto.ts` | Direccion/ciudad/pais/logo/contacto existen. | NIT no esta en DTO/API/UI. | P1 |
| Admin Entidad - Plan maestro/Wompi | PARCIAL | `Suscripcion.tsx`, `PagosConfigService`, `WompiService` | Config/checkout/webhook existen. | Consumo/cobro maestro conectado 100% a planOwner entidad. | P0 |
| Admin Entidad - Metricas entidad | PARCIAL | `metricas.service.ts`, `AdminEntidadCommandCenter`, `features/metricas` | Multi-sede basico; mapas/censo/brigadas/zonas parcial. | Comparativo sedes, cobertura territorial, censo, vacunacion por zona y brigadas completo. | P1 |
| Admin Entidad - Brigadas | PARCIAL | `brigadas.service.ts`, `Brigadas.tsx`, tests | Estados planificada/en curso/finalizada y atenciones existen. | Metricas/atenciones integradas a censo/cobertura y workflows de campo completos. | P1 |
| Admin Entidad - Dashboard/notificaciones/perfil | PARCIAL | `Dashboard.tsx`, `AdminEntidadCommandCenter`, `Notificaciones`, `Perfil` | Presentes. | Completar widgets PDF y canal email. | P2 |
| Super Admin - Entidades/veterinarias/veterinarios | PARCIAL | `SuperAdmin.tsx`, `EntidadesPanel`, `VeterinariasPanel`, `UsuariosPanel`, `backoffice.service.ts` | CRUD/listados globales existen. | Campos faltantes y relaciones/vinculaciones existentes completas. | P1 |
| Super Admin - Area tecnica | PARCIAL | `solicitudes-tecnicas.service.ts`, `AreaTecnicaPanel` | Aprobar/rechazar/resolver solicitudes. | Estados y auditoria 1:1 con PDF. | P1 |
| Super Admin - Planes/precios parametrizables | PARCIAL | `PlanesPanel`, `PlanesService`, DTO SaaS | CRUD basico de planes/precios/limites. | Parametrizacion 100% comercial, historico de precios y validaciones de cambio de plan. | P1 |
| Super Admin - Cobros/suscripciones/Wompi | PARCIAL | `SaasController`, `WompiService`, `CobrosService`, `PagosPanel` | Webhook, recibo, pagos listados; panel dice pending en partes. | Cartera completa, conciliacion Wompi operativa, bloqueo/desbloqueo/trial integral. | P1 |
| Super Admin - Metricas globales | PARCIAL | `metricas.service.ts`, `SuperAdminOverview` | Resumen global basico. | Metricas globales completas de negocio/clinica por PDF. | P1 |
| Super Admin - Logs auditoria solo lectura, 12 meses | PARCIAL | `auditoria.service.ts`, `firestore.rules`, `AuditoriaPanel` | Logs append-only; retencion 365 dias en servicio. | Politica real de retencion/archivado y pruebas de solo lectura end-to-end. | P1 |
| Super Admin - Config global | PARCIAL | `system-config.ts`, `SystemConfigService`, `ConfiguracionPanel` | Trial/80/inactividad/avisos/vacunas parcialmente configurables. | Audio maximo, mora/aviso completo, catalogo base editable por superadmin. | P1 |
| Super Admin - Dashboard/notificaciones/perfil | PARCIAL | `SuperAdminCommandCenter`, `Notificaciones`, `Perfil` | Presentes. | Notificaciones globales y perfil/firma/foto completos. | P2 |
| Sistema - Contar SOAP por vet | PARCIAL | `ConsumoService`, `system-jobs.service`, `metricas.service` | Cuenta uso, pero scope principal es legacy. | Contador por vet + plan owner v2 integrado. | P0 |
| Sistema - Alertar 80% | PARCIAL | `ConsultasService.notificarConsumoSiAplica`, `system-jobs.service` | Existe notificacion in-app; email parcial. | Dedupe, email y admin/vet targets v2 verificados. | P1 |
| Sistema - Bloquear IA 100% | PARCIAL | `ConsumoService.puedeGenerar`, `prepararProcesamiento` | Bloquea `consultas/:id/procesar`; endpoints sync IA no tienen gate propio. | Gate unico antes de cualquier llamada IA. | P0 |
| Sistema - Reiniciar contador dia 1 | PARCIAL | `periodoActual`, `system-jobs.service` | Periodo mensual modelado; job no verificado como scheduler real. | Prueba job mensual con fecha fija y ejecucion programada. | P1 |
| Sistema - Suscripcion por vencer/vencida/bloqueada | PARCIAL | `system-jobs.service`, `suscripcion.state.ts` | Transiciones existen. | Bloqueo read-only global y scheduler verificado. | P0 |
| Sistema - Recordatorios citas/vacunas | PARCIAL | `system-jobs.service`, `vacunas.service.ts`, `citas.service.ts` | Jobs/notificaciones internas existen. | Canales email/plataforma completos y job calendarizado. | P1 |
| Sistema - Conciliacion Wompi | PARCIAL | `WompiService.procesarWebhook`, `listarPagos` | Webhook idempotente y recibo; conciliacion backoffice limitada. | Conciliacion contra Wompi/eventos y estados administrativos. | P1 |
| Sistema - Sesion inactividad | PARCIAL | `SESSION_INACTIVITY_HOURS`, `system-config.ts`, frontend auth/hooks | Config existe; cierre automatico/auditoria no totalmente verificado. | Implementar y probar logout por inactividad configurable. | P1 |
| Sistema - Nro HC al aprobar | PARCIAL | `ConsultasService.aprobar`, `HcService`; contra `consultas/hooks.ts` | Backend cumple; frontend puede preasignar. | Quitar preasignacion. | P0 |
| Sistema - Auditoria eventos | PARCIAL | `auditoria.service.ts`, usos en consulta/pdf/pago/jobs/backoffice | Bastante cubierto; eventos legacy/client direct no quedan auditados. | Eliminar direct writes y auditar cada disparador PDF. | P0 |
| Auth email/password y Google OAuth | PARCIAL | `features/auth/hooks.tsx`, `firebase.ts`, `Login.tsx` | Login/registro/Google/reset existen. | Probar/forzar providers reales; manejo de email verification como requisito de acceso. | P1 |
| Verificacion email | PARCIAL | `sendEmailVerification` en registro | Se envia, pero no se evidencio bloqueo hasta verificar. | Enforce `emailVerified` en login/API o onboarding. | P1 |
| Invitacion link unico 48h | PARCIAL | `invitaciones.service.ts`, HMAC token, env `INVITE_TTL_HORAS` | Existe TTL y token firmado. | Estado/cancelacion exactos y una sola aceptacion con UI completa. | P1 |
| Recuperacion contrasena | CUMPLE PARCIAL | `sendPasswordResetEmail`, `Login.tsx` | Frontend existe; depende de Firebase config. | Prueba integrada/provider config. | P2 |
| HTTPS obligatorio | NO VERIFICABLE | Hosting/Cloud Run no auditados; repo tiene config deploy docs | No se hizo deploy ni inspeccion externa por instruccion. | Verificar infraestructura productiva aparte. | P1 |
| RBAC estricto | PARCIAL | Guards, rules, tests; contra frontend legacy | Backend fuerte, cliente no. | "Frontend solo /v1" real y sin fallbacks en prod. | P0 |
| Onboarding por tipo cuenta | PARCIAL | `TenantService`, invitaciones, `Invitacion.tsx`, role dashboards | No se vio flujo completo de creacion por tipo de cuenta desde UI. | Wizard por vet individual/veterinaria/entidad con plan owner. | P1 |
| Notificaciones plataforma y email | PARCIAL | `NotificacionesService`, `EmailService` | In-app existe; email solo historial/PDF y provider opcional. | Email transaccional para eventos PDF. | P1 |
| Dashboard por rol solo agrega widgets | PARCIAL | `Dashboard.tsx`, command centers por rol, `capabilities.ts` | Buen diseno; widgets dependen de metricas parciales. | Completar widgets exactos y evitar modulos internos duplicados. | P2 |
| Firestore rules | PARCIAL | `firestore.rules`, tests rules | Bloquea aprobacion cliente y writes sensibles; permite legacy CRUD por cliente con claims. | Cerrar escrituras directas de cliente para datos funcionales una vez `/v1` sea obligatorio. | P0 |
| Storage rules | PARCIAL | `storage.rules`, tests storage | Aisla audios/PDF/logo; permite audios y logos directos. | Validar rutas v2 y evitar PDF legacy cliente. | P1 |
| Functions legacy | PARCIAL | `functions/index.js` | Mantiene HC global y email callable legacy. | Retirar `generarNumeroHC` legacy y migrar email a API server-side. | P0 |
| Tests/seeders/smoke | PARCIAL | `api/test/unit`, frontend tests, `api/scripts/smoke-multirole.ts` | Cobertura amplia local; no rules/integration/emulator ejecutado en esta auditoria. | Smoke multirol con emuladores y scheduler/Cloud Tasks controlado antes de reclamar 100%. | P1 |

## Hallazgos P0 bloqueantes

1. **El frontend no cumple "solo /v1" como producto actual.**
   Evidencia: `features/pacientes/api.ts`, `features/consultas/data.ts`, `features/brigadas/api.ts`, `features/auth/hooks.tsx`, `Perfil.tsx`, `DetalleConsulta.tsx`, `logoStorage.ts`. Los flags por defecto estan apagados en `featureFlags.ts`, por lo que hay caminos directos a Firestore, Storage y Functions.

2. **Aprobacion SOAP correcta solo en backend API; el camino legacy no descuenta, no audita y puede asignar HC antes de aprobar.**
   Evidencia: backend correcto en `api/src/modules/consultas/consultas.service.ts`; brecha en `frontend/src/features/consultas/hooks.ts` y `frontend/src/features/consultas/data.ts`.

3. **Consumo/cobro por cadena v2 no esta conectado de punta a punta.**
   Evidencia: `api/src/modules/saas/consumo.service.ts` usa `orgId` o `vet_${uid}`; `consumo-v2.ts` existe y tiene tests, pero no es el servicio activo en aprobacion.

4. **Bloqueo por suscripcion/100% de consumo no cubre toda la superficie.**
   Evidencia: gate en `prepararProcesamiento` y `aprobar`, pero endpoints sync `POST /v1/ia/transcribir` y `POST /v1/ia/soap` no validan consumo/suscripcion por si solos.

5. **PDF clinico oficial convive con generacion legacy en cliente.**
   Evidencia: backend oficial en `pdf.service.ts`; fallback `renderHistoriaClinicaPDF` + upload cliente en `frontend/src/features/consultas/api.ts` y `DetalleConsulta.tsx`.

6. **Firestore rules aun permiten CRUD funcional cliente en rutas legacy.**
   Evidencia: `firestore.rules` permite create/update de `pacientes`, `consultas`, `citas`, `brigadas`, `vacunas` bajo claims. Esto es incompatible con la regla no negociable de que el frontend solo hable con `/v1`.

7. **Functions legacy conserva contador HC global.**
   Evidencia: `functions/index.js` exporta `generarNumeroHC` con contador `configuracion/contadorHC`; el PDF exige Nro HC al aprobar y el backend nuevo ya tiene contador por tenant.

## Hallazgos P1 importantes

1. Scheduler/jobs: `POST /v1/sistema/jobs/run` existe y esta protegido por `WorkerGuard`, pero el repo no prueba la programacion real del scheduler.
2. Email transaccional: `EmailService` existe, pero las notificaciones generales son in-app; email real depende de provider/flag.
3. Admin Entidad no modela NIT en DTO/UI (`backoffice.dto.ts`, `AdminEntidad.tsx`).
4. Admin Veterinaria no evidencia ultimo acceso por vet.
5. Metricas por rol son parciales frente a epidemiologia, cobertura territorial, censo, brigadas y no-show completo.
6. Invitaciones no usan exactamente todos los estados del PDF.
7. Perfil no cubre foto/firma/cambio de contrasena desde `/v1`; email no editable si esta cubierto visualmente.
8. Config global no cubre completo audio/sesion/mora/aviso/catalogo editable.
9. HTTPS no es verificable sin inspeccion de infraestructura; no se hizo deploy ni consulta de produccion.
10. Vistas Super Admin tienen partes `readonly`/`pending` segun `capabilities.ts` y paneles.

## Hallazgos P2 posteriores

1. Receta formal como documento independiente no esta completa.
2. Preview PDF server-side dedicada no esta separada de download/generacion.
3. Onboarding por tipo de cuenta necesita wizard completo y pruebas.
4. Dashboards deben ajustar widgets exactos por PDF cuando metricas base esten completas.
5. UI de enmiendas debe ser explicita sobre aprobadas inmutables y correcciones.
6. DIAN/dunning avanzado queda fuera o pendiente, aunque el PDF pide cobros/recibos/conciliacion operativa.

## Evidencia tecnica por archivo/ruta

### Backend API

- `/v1` global: `api/src/main.ts`.
- Auth/RBAC: `api/src/common/auth/auth.guard.ts`, `roles.guard.ts`, `access.ts`, `access-v2.ts`, `runtime-v2.ts`.
- Pacientes: `api/src/modules/pacientes/pacientes.service.ts`, `pacientes.repository.ts`.
- Citas: `api/src/modules/citas/citas.service.ts`, `cita.types.ts`.
- Consultas/SOAP/HC: `api/src/modules/consultas/consultas.service.ts`, `consultas.controller.ts`, `hc.service.ts`, `consulta.types.ts`.
- PDF oficial: `api/src/modules/consultas/pdf.service.ts`, `api/src/modules/storage/storage.service.ts`.
- IA: `api/src/modules/ia/ia.controller.ts`, `ia.service.ts`, `queue/*`.
- Vacunas: `api/src/modules/vacunas/vacunas.service.ts`, `vacunas.repository.ts`.
- Brigadas: `api/src/modules/brigadas/brigadas.service.ts`.
- Tenant/invitaciones: `tenant.service.ts`, `invitaciones.service.ts`, `solicitudes-tecnicas.service.ts`.
- Backoffice: `backoffice.service.ts`, `backoffice.controller.ts`.
- SaaS: `planes.service.ts`, `suscripciones.service.ts`, `consumo.service.ts`, `consumo-v2.ts`, `wompi.service.ts`, `cobros.service.ts`, `pagos-config.service.ts`.
- Sistema/jobs/config: `system-jobs.service.ts`, `system-config.service.ts`, `plataforma.controller.ts`.
- Auditoria/notificaciones/metricas: `auditoria.service.ts`, `notificaciones.service.ts`, `metricas.service.ts`.

### Frontend

- API client: `frontend/src/lib/apiClient.ts`.
- Feature flags legacy/API: `frontend/src/lib/featureFlags.ts`.
- RBAC UI: `frontend/src/lib/rbac.ts`, `roleNavigation.ts`, `capabilities.ts`, `RoleRoute.tsx`, `ClinicalRoute.tsx`, `SubscriptionRoute.tsx`.
- Dashboards: `Dashboard.tsx`, `pages/dashboards/*`.
- Veterinario: `Pacientes.tsx`, `NuevaConsulta.tsx`, `DetalleConsulta.tsx`, `Agenda.tsx`, `Vacunas.tsx`, `Metricas`, `Notificaciones.tsx`, `Perfil.tsx`.
- Admin Veterinaria: `AdminVeterinaria.tsx`.
- Admin Entidad: `AdminEntidad.tsx`.
- Super Admin: `SuperAdmin.tsx`, `pages/superadmin/*`.
- Funcional API `/v1`: `features/backoffice/api.ts`, `features/tenant/api.ts`, `features/saas/api.ts`, `features/citas/api.ts`, `features/vacunas/api.ts`, `features/notificaciones/api.ts`, `features/metricas/api.ts`.
- Funcional legacy directo: `features/pacientes/api.ts`, `features/consultas/data.ts`, `features/brigadas/api.ts`, `features/auth/hooks.tsx`, `Perfil.tsx`, `DetalleConsulta.tsx`.

### Rules y Functions

- Firestore: `firestore.rules`.
- Storage: `storage.rules`.
- Functions legacy: `functions/index.js`.

### Tests relevantes

- Backend unit: `access-v2.spec.ts`, `consultas.service.spec.ts`, `aprobar.concurrency.spec.ts`, `pdf.service.spec.ts`, `wompi.service.spec.ts`, `invitaciones.service.spec.ts`, `backoffice.service.spec.ts`, `plataforma.service.spec.ts`, `vacunas.service.spec.ts`.
- Rules: `api/test/rules/firestore.rules.spec.ts`, `storage.rules.spec.ts` (no ejecutadas en esta auditoria).
- Frontend: `capabilities.test.ts`, `ConsultaActions.test.tsx`, `BusinessOverview.test.tsx`, `AdminEntidad.test.tsx`, `AdminVeterinaria.test.tsx`, `SuperAdmin.test.tsx`, `noClientAiKeys.test.ts`.

## Proximas tareas exactas para llegar al 100%

1. Eliminar o bloquear en produccion todos los fallbacks Firestore/Storage/Functions del frontend funcional.
2. Hacer que `VITE_USE_API_CRUD`, `VITE_USE_API_HC`, `VITE_USE_API_DOCS` ya no sean opcionales para produccion; idealmente borrar los flags legacy.
3. Mover la generacion de HC exclusivamente a `POST /v1/consultas/:id/aprobar`; quitar `generarNumeroHC` en creacion y retirar la Function legacy.
4. Reemplazar `ConsumoService.scopeId()` por resolucion v2 de `planOwnerId` y `planOwnerType` en aprobacion, metricas, jobs y backoffice.
5. Aplicar gate de suscripcion/consumo en cualquier entrada IA, no solo en `consultas/:id/procesar`.
6. Cerrar Firestore rules para datos funcionales cuando `/v1` sea obligatorio: pacientes, consultas, citas, vacunas, brigadas.
7. Forzar PDF oficial server-side y retirar generacion/subida PDF cliente en flujo productivo.
8. Agregar bloqueo read-only por suscripcion vencida/bloqueada en crear paciente, cita, consulta, SOAP, PDF e IA.
9. Configurar y probar scheduler real/controlado para jobs de suscripcion, consumo, citas, vacunas e invitaciones.
10. Implementar email transaccional para notificaciones requeridas, con dedupe, opt-in y provider server-side.
11. Completar modelos de Admin Entidad: NIT, cobertura territorial, censo, vacunacion por zona y brigadas consolidadas.
12. Completar Admin Veterinaria: datos fiscales, ultimo acceso por vet, seats reales, consumo por vet y metricas PDF.
13. Completar Super Admin: conciliacion Wompi, cartera, trial/bloqueo/desbloqueo integral, configuracion global completa y catalogo de vacunas editable.
14. Implementar onboarding por tipo de cuenta con plan owner y claims v2 desde el primer login.
15. Enforce email verification para acceso operativo.
16. Implementar inactividad configurable con logout/auditoria.
17. Agregar UI de enmiendas para consultas aprobadas.
18. Ejecutar smoke multirol con emuladores y rules; luego smoke productivo controlado sin tocar datos reales.
19. Verificar HTTPS/Cloud Run/Hosting/IAM en infraestructura separada antes de afirmar cumplimiento productivo.
20. Actualizar tests E2E para cubrir roles PDF completos y bloqueo por plan/consumo.

## Validaciones ejecutadas

| Comando | Resultado |
|---|---|
| `git status --short` | Paso; cambios preexistentes: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/` |
| `git branch --show-current` | `design/business-overview-visual-cleanup-vethos-20260621` |
| `git rev-parse HEAD` | `5f5198f108dcf1d4c5029e64cb77f054de4f8457` |
| `rg --files ...package.json/lockfiles` | npm por `api`, `frontend`, `functions`; sin `package.json` raiz |
| Extraccion PDF con `pypdf` | 29 paginas, 0 chars extraidos |
| Render PDF con `pypdfium2` | OK, inspeccion visual local |
| `npm run typecheck` en `api` | OK |
| `npm run typecheck` en `frontend` | OK |
| `npm run lint` en `api` | OK con 4 warnings, 0 errores |
| `npm run lint` en `frontend` | OK con 3 warnings, 0 errores |
| `npm run test:unit` en `api` | OK: 44 suites, 473 tests |
| `npm run test:run` en `frontend` | OK: 82 files, 362 tests |
| Build | Omitido: no era seguro bajo la restriccion "solo crear reporte"; los builds escriben `dist`/artefactos |
| E2E/integration/rules emulator | Omitido: pueden requerir emuladores/estado externo; no se hizo produccion |

## Cierre de auditoria

- Rama actual: `design/business-overview-visual-cleanup-vethos-20260621`.
- Commit actual: `5f5198f108dcf1d4c5029e64cb77f054de4f8457`.
- Ruta del PDF usada: `C:\Users\pc\Downloads\Funcionalidades x rol (1).pdf`.
- Resultado de tests/build: typecheck y tests seguros pasaron; lint paso con warnings; build omitido por restriccion read-only/solo reporte.
- Archivos creados por esta auditoria: `docs/qa/PDF_SCOPE_COMPLIANCE_AUDIT_20260626.md`.
- Cambios preexistentes no tocados: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`.
- Confirmacion: no hubo deploy, push, merge, cambios de secrets ni cambios de `.env`.
