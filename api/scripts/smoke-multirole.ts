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

async function main(): Promise<void> {
  const app = initAdmin();
  const ctx: SmokeContext = { db: app.firestore(), calls: [], evidence: [] };

  const health = await apiClient(ctx).get('/v1/health');
  assertStatus(health, 200, 'health');
  await smokeVeterinario(ctx);
  assertV1Calls(ctx);

  console.log('[smoke:multirol] OK veterinario.');
}

main().catch((err) => {
  console.error('[smoke:multirol] FALLO:', err instanceof Error ? err.message : err);
  process.exit(1);
});
