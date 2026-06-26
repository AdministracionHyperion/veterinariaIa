/* eslint-disable no-console */
/**
 * Smoke multirol local/controlado.
 * Requiere emuladores + API local + seed:smoke-multirole.
 */
import 'dotenv/config';
import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import * as admin from 'firebase-admin';
import {
  assertSmokeEmulatorEnv,
  SMOKE_IDS,
  SMOKE_USERS,
  type SmokeUserKey,
  type SmokeUserFixture,
} from './smoke-multirole-fixture';
import { consumoDocId, periodoActual } from '../src/common/firebase/collections';

const API_BASE = (process.env.SMOKE_API_BASE ?? process.env.E2E_API_BASE ?? 'http://127.0.0.1:8081').replace(/\/$/, '');
const AUTH_EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099';

interface SmokeEvidence {
  role: SmokeUserKey;
  uid: string;
  claims: Record<string, unknown>;
  me: Record<string, unknown>;
}

interface SmokeContext {
  db: admin.firestore.Firestore;
  calls: string[];
  evidence: SmokeEvidence[];
}

function initAdmin(): admin.app.App {
  assertSmokeEmulatorEnv();
  if (admin.apps.length && admin.apps[0]) return admin.apps[0];
  return admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'vethosia-production' });
}

function assertCondition(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function decodeClaims(idToken: string): Record<string, unknown> {
  const payload = idToken.split('.')[1];
  assertCondition(payload, 'ID token sin payload JWT.');
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
}

async function signIn(user: SmokeUserFixture): Promise<{ idToken: string; claims: Record<string, unknown> }> {
  const url = `http://${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`;
  const res = await axios.post(url, {
    email: user.email,
    password: user.password,
    returnSecureToken: true,
  });
  const idToken = String(res.data.idToken);
  return { idToken, claims: decodeClaims(idToken) };
}

function apiClient(ctx: SmokeContext, idToken?: string): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE,
    timeout: 20_000,
    headers: idToken ? { Authorization: `Bearer ${idToken}` } : undefined,
    validateStatus: () => true,
  });
  client.interceptors.request.use((config) => {
    const url = `${config.baseURL ?? ''}${config.url ?? ''}`;
    ctx.calls.push(`${String(config.method ?? 'get').toUpperCase()} ${url}`);
    return config;
  });
  return client;
}

function assertV1Calls(ctx: SmokeContext): void {
  const invalid = ctx.calls.filter((call) => {
    const [, url] = call.split(' ');
    if (!url?.startsWith(API_BASE)) return false;
    return !url.includes('/v1/');
  });
  assertCondition(invalid.length === 0, `Smoke hizo llamadas fuera de /v1: ${invalid.join(', ')}`);
  const legacy = ctx.calls.filter((call) => /cloudfunctions|functions\.net|\/api\//i.test(call));
  assertCondition(legacy.length === 0, `Smoke uso endpoint legacy/functions: ${legacy.join(', ')}`);
}

async function loginRole(ctx: SmokeContext, role: SmokeUserKey): Promise<AxiosInstance> {
  const user = SMOKE_USERS[role];
  const { idToken, claims } = await signIn(user);
  assertCondition(claims.role === user.claims.role, `${role}: claim role inesperado.`);
  if (role === 'superadmin') {
    assertCondition(claims.rol === undefined, 'superadmin smoke no debe depender de rol legacy.');
  }

  const client = apiClient(ctx, idToken);
  const me = await client.get('/v1/me');
  assertStatus(me, 200, `${role} /v1/me`);
  assertCondition(me.data?.role === user.claims.role, `${role}: /v1/me no devolvio role V2 esperado.`);
  ctx.evidence.push({ role, uid: user.uid, claims, me: me.data as Record<string, unknown> });
  console.log(`[smoke:multirol] ${role} login + /v1/me OK`);
  return client;
}

function assertStatus(res: AxiosResponse, status: number, label: string): void {
  assertCondition(
    res.status === status,
    `${label}: status esperado ${status}, recibido ${res.status} body=${JSON.stringify(res.data).slice(0, 300)}`,
  );
}

async function expectStatus(
  action: () => Promise<AxiosResponse>,
  statuses: number[],
  label: string,
): Promise<AxiosResponse> {
  try {
    const res = await action();
    assertCondition(
      statuses.includes(res.status),
      `${label}: status esperado ${statuses.join('/')} recibido ${res.status} body=${JSON.stringify(res.data).slice(0, 300)}`,
    );
    return res;
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      assertCondition(
        statuses.includes(err.response.status),
        `${label}: status esperado ${statuses.join('/')} recibido ${err.response.status}`,
      );
      return err.response;
    }
    throw err;
  }
}

async function withTemporaryPatch(
  db: admin.firestore.Firestore,
  ref: admin.firestore.DocumentReference,
  patch: Record<string, unknown>,
  run: () => Promise<void>,
): Promise<void> {
  const before = await ref.get();
  const data = before.data() ?? {};
  await ref.set(patch, { merge: true });
  try {
    await run();
  } finally {
    await ref.set(data);
  }
}

async function assertAuditChannels(
  db: admin.firestore.Firestore,
  consultaId: string,
  expectedChannels: string[],
): Promise<void> {
  const snap = await db.collection('auditoria').where('recurso', '==', consultaId).get();
  const channels = new Set(
    snap.docs
      .map((doc) => doc.data())
      .filter((item) => item.accion === 'pdf.compartir')
      .map((item) => (item.meta as Record<string, unknown> | undefined)?.canal)
      .filter((channel): channel is string => typeof channel === 'string'),
  );
  for (const channel of expectedChannels) {
    assertCondition(channels.has(channel), `No se encontro auditoria pdf.compartir canal=${channel}`);
  }
}

function asArray(res: AxiosResponse, label: string): Record<string, unknown>[] {
  assertCondition(Array.isArray(res.data), `${label}: respuesta no es lista.`);
  return res.data as Record<string, unknown>[];
}

function assertContainsId(items: Record<string, unknown>[], id: string, label: string): void {
  assertCondition(items.some((item) => item.id === id), `${label}: no contiene id=${id}`);
}

async function smokeVeterinario(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'veterinario');
  const consultaPath = `/v1/consultas/${SMOKE_IDS.consultaId}`;
  const pdfPath = `${consultaPath}/pdf`;
  const downloadPath = `${consultaPath}/pdf/download`;
  const whatsappPath = `${consultaPath}/whatsapp`;
  const emailPath = `${consultaPath}/email`;

  const paciente = await client.get(`/v1/pacientes/${SMOKE_IDS.pacienteId}`);
  assertStatus(paciente, 200, 'veterinario abre paciente demo');

  const consulta = await client.get(consultaPath);
  assertStatus(consulta, 200, 'veterinario abre consulta demo');
  assertCondition(consulta.data?.estado === 'borrador', 'La consulta smoke debe iniciar en borrador; ejecuta el seed.');

  await expectStatus(() => client.post(pdfPath, {}), [400], 'PDF bloqueado antes de aprobar');

  const aprobar = await client.post(`${consultaPath}/aprobar`, {});
  assertStatus(aprobar, 200, 'aprobar consulta');
  assertCondition(aprobar.data?.estado === 'aprobada', 'Aprobacion no devolvio estado aprobada.');
  assertCondition(/^HC\d{6}$/.test(String(aprobar.data?.numeroHC)), 'Aprobacion no devolvio numeroHC valido.');
  const numeroHC = String(aprobar.data.numeroHC);

  const consultaAprobada = await client.get(consultaPath);
  assertStatus(consultaAprobada, 200, 'consulta aprobada');
  assertCondition(consultaAprobada.data?.numeroHC === numeroHC, 'La consulta aprobada no conserva numeroHC.');

  const consultaRef = ctx.db.collection('consultas').doc(SMOKE_IDS.consultaId);
  const vetRef = ctx.db.collection('veterinarios').doc(SMOKE_USERS.veterinario.uid);

  await withTemporaryPatch(
    ctx.db,
    consultaRef,
    { numeroHC: admin.firestore.FieldValue.delete() },
    async () => {
      await expectStatus(() => client.post(pdfPath, {}), [422], 'PDF exige numeroHC');
    },
  );

  await withTemporaryPatch(
    ctx.db,
    vetRef,
    { matriculaProfesional: admin.firestore.FieldValue.delete() },
    async () => {
      await expectStatus(() => client.post(pdfPath, {}), [422], 'PDF exige matricula profesional');
    },
  );

  await withTemporaryPatch(
    ctx.db,
    vetRef,
    {
      nombre: 'Veterinario',
      firmaTexto: admin.firestore.FieldValue.delete(),
      firmaProfesional: admin.firestore.FieldValue.delete(),
      firmaDigitalTexto: admin.firestore.FieldValue.delete(),
      firma: admin.firestore.FieldValue.delete(),
    },
    async () => {
      await expectStatus(() => client.post(pdfPath, {}), [422], 'PDF exige firma profesional');
    },
  );

  const pdf = await client.post(pdfPath, {});
  assertStatus(pdf, 200, 'generar PDF oficial');
  assertCondition(String(pdf.data?.url).includes('/v1/consultas/'), 'PDF no devolvio URL /v1.');
  assertCondition(String(pdf.data?.url).includes('/pdf/download'), 'PDF no devolvio URL de download.');

  const download = await client.get(downloadPath, { responseType: 'arraybuffer' });
  assertStatus(download, 200, 'download PDF oficial');
  assertCondition(Buffer.byteLength(download.data) > 1000, 'PDF descargado demasiado pequeno.');

  const whatsapp = await client.post(whatsappPath, {});
  assertStatus(whatsapp, 200, 'WhatsApp auditado');
  assertCondition(/^https:\/\/wa\.me\//.test(String(whatsapp.data?.url)), 'WhatsApp no devolvio wa.me server-side.');
  assertCondition(String(whatsapp.data?.url).includes(encodeURIComponent('/pdf/download')), 'WhatsApp no incluye PDF server-side.');

  const email = await client.post(emailPath, {
    emailDestinatario: `propietario.smoke+${Date.now()}@vetia.local`,
    nombrePropietario: 'Propietario Smoke',
    nombrePaciente: 'Luna Smoke',
    nombreVet: 'Dra. Valeria Smoke',
  });
  assertStatus(email, 200, 'email mock auditado');
  assertCondition(email.data?.success === true, 'Email mock no devolvio success=true.');

  await assertAuditChannels(ctx.db, SMOKE_IDS.consultaId, ['download', 'whatsapp', 'email']);
  console.log(`[smoke:multirol] veterinario contrato clinico OK numeroHC=${numeroHC}`);
}

async function smokeVeterinarioIndividual(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'veterinario_individual');

  const suscripcion = await client.get('/v1/suscripciones/me');
  assertStatus(suscripcion, 200, 'veterinario_individual suscripcion');
  assertCondition(
    suscripcion.data?.suscripcion?.planOwnerType === 'vet',
    'Vet individual debe tener planOwnerType=vet.',
  );
  assertCondition(
    suscripcion.data?.suscripcion?.planOwnerId === SMOKE_IDS.vetIndividualPlanOwnerId,
    'Vet individual debe consumir su propio plan owner.',
  );
  assertCondition(suscripcion.data?.asientos?.max === 1, 'Vet individual debe tener asiento unico.');

  const consumo = await client.get('/v1/consumo');
  assertStatus(consumo, 200, 'veterinario_individual consumo');
  assertCondition(consumo.data?.limite === 10, 'Vet individual no leyo limite de trial propio.');

  await expectStatus(
    () => client.get(`/v1/pacientes/${SMOKE_IDS.pacienteId}`),
    [403, 404],
    'vet individual no accede a paciente de veterinaria vinculada',
  );
  console.log('[smoke:multirol] veterinario_individual plan propio OK');
}

async function smokeAdminVeterinaria(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'admin_veterinaria');

  const permisos = await client.get('/v1/backoffice/permisos');
  assertStatus(permisos, 200, 'admin_veterinaria permisos');
  assertCondition(permisos.data?.rol === 'admin_veterinaria', 'Permisos no reconocen admin_veterinaria.');
  assertCondition(permisos.data?.alcance === 'veterinaria', 'Admin veterinaria no queda en alcance veterinaria.');

  const veterinaria = await client.get('/v1/backoffice/veterinaria');
  assertStatus(veterinaria, 200, 'admin_veterinaria veterinaria actual');
  assertCondition(veterinaria.data?.id === SMOKE_IDS.veterinariaId, 'Admin veterinaria ve otra veterinaria.');

  const miembros = await client.get('/v1/backoffice/miembros');
  assertStatus(miembros, 200, 'admin_veterinaria miembros');
  const miembrosList = asArray(miembros, 'admin_veterinaria miembros');
  assertContainsId(miembrosList, 'm_smoke_veterinario_20260621', 'admin_veterinaria miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_veterinaria_20260621', 'admin_veterinaria miembros');
  assertCondition(
    !miembrosList.some((m) => m.id === 'm_smoke_admin_entidad_20260621'),
    'Admin veterinaria no debe ver admin entidad como miembro propio de sede.',
  );

  const consumos = await client.get('/v1/backoffice/consumos');
  assertStatus(consumos, 200, 'admin_veterinaria consumos');
  assertCondition(asArray(consumos, 'admin_veterinaria consumos').length > 0, 'Admin veterinaria no ve consumo.');

  await expectStatus(() => client.get('/v1/backoffice/auditoria'), [403], 'admin_veterinaria sin auditoria global');
  console.log('[smoke:multirol] admin_veterinaria OK');
}

async function smokeAdminVeterinariaIndependiente(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'admin_veterinaria_independiente');

  const permisos = await client.get('/v1/backoffice/permisos');
  assertStatus(permisos, 200, 'admin_veterinaria_independiente permisos');
  assertCondition(permisos.data?.rol === 'admin_veterinaria', 'Permisos no reconocen admin_veterinaria independiente.');
  assertCondition(permisos.data?.alcance === 'veterinaria', 'Admin veterinaria independiente no queda en alcance veterinaria.');

  const veterinaria = await client.get('/v1/backoffice/veterinaria');
  assertStatus(veterinaria, 200, 'admin_veterinaria_independiente veterinaria actual');
  assertCondition(
    veterinaria.data?.id === SMOKE_IDS.veterinariaIndependienteId,
    'Admin veterinaria independiente ve otra veterinaria.',
  );
  assertCondition(
    veterinaria.data?.planOwnerType === 'veterinaria',
    'Veterinaria independiente debe conservar planOwnerType=veterinaria.',
  );

  const miembros = await client.get('/v1/backoffice/miembros');
  assertStatus(miembros, 200, 'admin_veterinaria_independiente miembros');
  const miembrosList = asArray(miembros, 'admin_veterinaria_independiente miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_vet_ind_20260621', 'admin_veterinaria_independiente miembros');
  assertCondition(
    !miembrosList.some((m) => m.id === 'm_smoke_admin_entidad_20260621'),
    'Admin veterinaria independiente no debe ver admin entidad.',
  );

  const suscripcion = await client.get('/v1/suscripciones/me');
  assertStatus(suscripcion, 200, 'admin_veterinaria_independiente suscripcion');
  assertCondition(
    suscripcion.data?.suscripcion?.planOwnerType === 'veterinaria',
    'Admin veterinaria independiente debe leer plan propio de veterinaria.',
  );
  console.log('[smoke:multirol] admin_veterinaria_independiente OK');
}

async function smokeAdminEntidad(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'admin_entidad');

  const permisos = await client.get('/v1/backoffice/permisos');
  assertStatus(permisos, 200, 'admin_entidad permisos');
  assertCondition(permisos.data?.rol === 'admin_entidad', 'Permisos no reconocen admin_entidad.');
  assertCondition(permisos.data?.alcance === 'entidad', 'Admin entidad no queda en alcance entidad.');

  const entidad = await client.get('/v1/backoffice/entidad');
  assertStatus(entidad, 200, 'admin_entidad entidad actual');
  assertCondition(entidad.data?.id === SMOKE_IDS.entidadId, 'Admin entidad ve otra entidad.');

  const veterinarias = await client.get('/v1/backoffice/veterinarias');
  assertStatus(veterinarias, 200, 'admin_entidad veterinarias');
  assertContainsId(asArray(veterinarias, 'admin_entidad veterinarias'), SMOKE_IDS.veterinariaId, 'admin_entidad veterinarias');

  const miembros = await client.get('/v1/backoffice/miembros');
  assertStatus(miembros, 200, 'admin_entidad miembros');
  const miembrosList = asArray(miembros, 'admin_entidad miembros');
  assertContainsId(miembrosList, 'm_smoke_veterinario_20260621', 'admin_entidad miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_veterinaria_20260621', 'admin_entidad miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_entidad_20260621', 'admin_entidad miembros');

  const consumos = await client.get('/v1/backoffice/consumos');
  assertStatus(consumos, 200, 'admin_entidad consumos');
  assertCondition(asArray(consumos, 'admin_entidad consumos').length > 0, 'Admin entidad no ve consumo agregado.');

  await expectStatus(() => client.get('/v1/backoffice/auditoria'), [403], 'admin_entidad sin auditoria global');
  console.log('[smoke:multirol] admin_entidad OK');
}

async function smokeSuperadmin(ctx: SmokeContext): Promise<void> {
  const client = await loginRole(ctx, 'superadmin');

  const permisos = await client.get('/v1/backoffice/permisos');
  assertStatus(permisos, 200, 'superadmin permisos');
  assertCondition(permisos.data?.rol === 'superadmin', 'Permisos no reconocen superadmin V2.');
  assertCondition(permisos.data?.alcance === 'global', 'Superadmin no queda en alcance global.');

  const entidades = await client.get('/v1/backoffice/entidades');
  assertStatus(entidades, 200, 'superadmin entidades');
  assertContainsId(asArray(entidades, 'superadmin entidades'), SMOKE_IDS.entidadId, 'superadmin entidades');

  const veterinarias = await client.get('/v1/backoffice/veterinarias');
  assertStatus(veterinarias, 200, 'superadmin veterinarias');
  assertContainsId(asArray(veterinarias, 'superadmin veterinarias'), SMOKE_IDS.veterinariaId, 'superadmin veterinarias');

  const miembros = await client.get('/v1/backoffice/miembros');
  assertStatus(miembros, 200, 'superadmin miembros');
  const miembrosList = asArray(miembros, 'superadmin miembros');
  assertContainsId(miembrosList, 'm_smoke_veterinario_20260621', 'superadmin miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_veterinaria_20260621', 'superadmin miembros');
  assertContainsId(miembrosList, 'm_smoke_admin_entidad_20260621', 'superadmin miembros');

  const auditoria = await client.get('/v1/backoffice/auditoria');
  assertStatus(auditoria, 200, 'superadmin auditoria global');
  assertCondition(asArray(auditoria, 'superadmin auditoria').length > 0, 'Superadmin no ve auditoria global.');

  await expectStatus(() => client.get('/v1/pacientes'), [403], 'superadmin sin tenant clinico normal');
  console.log('[smoke:multirol] superadmin role=superadmin OK');
}

async function smokeAdminRoles(ctx: SmokeContext): Promise<void> {
  await smokeAdminVeterinariaIndependiente(ctx);
  await smokeAdminVeterinaria(ctx);
  await smokeAdminEntidad(ctx);
  await smokeSuperadmin(ctx);
}

async function smokeSystemJobs(ctx: SmokeContext): Promise<void> {
  const workerSecret = process.env.SMOKE_WORKER_SECRET ?? process.env.IA_WORKER_SECRET;
  assertCondition(
    workerSecret && workerSecret.length >= 16,
    'SMOKE_WORKER_SECRET o IA_WORKER_SECRET local requerido para validar WorkerGuard.',
  );

  const client = apiClient(ctx);
  const jobsPath = '/v1/sistema/jobs/run';
  await expectStatus(() => client.post(jobsPath, {}), [401], 'jobs bloqueado sin worker secret');
  await expectStatus(
    () => client.post(jobsPath, {}, { headers: { 'x-worker-secret': 'wrong-local-smoke-secret' } }),
    [401],
    'jobs bloqueado con worker secret incorrecto',
  );

  const run = await client.post(jobsPath, {}, { headers: { 'x-worker-secret': workerSecret } });
  assertStatus(run, 200, 'jobs con worker secret local');
  assertCondition(run.data?.errors === 0, `Jobs reporto errores: ${JSON.stringify(run.data?.errorDetails ?? [])}`);
  assertCondition(Array.isArray(run.data?.events), 'Jobs no devolvio lista de eventos.');
  const events = run.data.events as Array<Record<string, unknown>>;
  const kinds = new Set(events.map((event) => event.kind));
  assertCondition(
    kinds.has('vacuna_vencida') || kinds.has('vacuna_proxima') || kinds.has('vacunas_resumen_semanal'),
    'Jobs no genero evento de vacunas controlado.',
  );
  assertCondition(kinds.has('invitacion_expirada'), 'Jobs no genero invitacion_expirada.');
  assertCondition(kinds.has('consumo_80'), 'Jobs no genero consumo_80 controlado.');

  const vacuna = await ctx.db.collection('vacunas').doc(SMOKE_IDS.vacunaId).get();
  assertCondition(vacuna.exists, 'Vacuna smoke no existe tras jobs.');
  assertCondition(vacuna.data()?.estado === 'vencida', 'Jobs no recalculo vacuna smoke a vencida.');

  const invitacion = await ctx.db.collection('invitaciones').doc(SMOKE_IDS.invitacionId).get();
  assertCondition(invitacion.exists, 'Invitacion smoke no existe tras jobs.');
  assertCondition(invitacion.data()?.expiradaEn, 'Jobs no marco invitacion expirada.');

  const consumoJobDocId = consumoDocId(SMOKE_IDS.consumoJobScopeId, periodoActual());
  const jobEvents = await ctx.db
    .collection('jobEventos')
    .where('resourceId', 'in', [SMOKE_IDS.vacunaId, SMOKE_IDS.invitacionId, consumoJobDocId])
    .get();
  const storedKinds = new Set(jobEvents.docs.map((doc) => doc.data().kind));
  assertCondition(storedKinds.has('invitacion_expirada'), 'jobEventos no persistio invitacion_expirada.');
  assertCondition(storedKinds.has('consumo_80'), 'jobEventos no persistio consumo_80.');
  assertCondition(
    storedKinds.has('vacuna_vencida') || storedKinds.has('vacuna_proxima'),
    'jobEventos no persistio evento de vacuna.',
  );

  const audit = await ctx.db.collection('auditoria').where('accion', '==', 'job.sistema').get();
  assertCondition(!audit.empty, 'No se encontro auditoria job.sistema.');
  console.log('[smoke:multirol] sistema/jobs OK');
}

async function main(): Promise<void> {
  const app = initAdmin();
  const ctx: SmokeContext = { db: app.firestore(), calls: [], evidence: [] };

  const health = await apiClient(ctx).get('/v1/health');
  assertStatus(health, 200, 'health');
  await smokeVeterinarioIndividual(ctx);
  await smokeVeterinario(ctx);
  await smokeAdminRoles(ctx);
  await smokeSystemJobs(ctx);
  assertV1Calls(ctx);

  console.log('[smoke:multirol] OK veterinario + roles administrativos + sistema/jobs.');
}

main().catch((err) => {
  console.error('[smoke:multirol] FALLO:', err instanceof Error ? err.message : err);
  process.exit(1);
});
