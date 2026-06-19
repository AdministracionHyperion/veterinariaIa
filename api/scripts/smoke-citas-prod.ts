/* eslint-disable no-console */
/**
 * Smoke prod: POST/GET/PATCH /v1/citas con token real (gcloud SA impersonation + signJwt).
 * Uso: npx ts-node scripts/smoke-citas-prod.ts
 * No imprime secretos ni tokens completos.
 */
import { execSync } from 'child_process';
import axios from 'axios';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} es requerido para smoke prod; no usar defaults contra datos reales.`);
  }
  return value;
}

const API_BASE = process.env.SMOKE_BASE_URL ?? 'https://vetia-api-cwepwj6irq-uc.a.run.app';
const FIREBASE_API_KEY = requiredEnv('FIREBASE_WEB_API_KEY');
const UID = requiredEnv('SMOKE_UID');
const ORG_ID = requiredEnv('SMOKE_ORG_ID');
const PACIENTE_ID = requiredEnv('SMOKE_PACIENTE_ID');
const SA_EMAIL = requiredEnv('SMOKE_SA_EMAIL');
const FIREBASE_AUDIENCE =
  'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit';

function gcloudAccessToken(): string {
  const raw = execSync(
    `gcloud auth print-access-token --impersonate-service-account=${SA_EMAIL}`,
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  return raw
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.startsWith('ya29.')) ?? raw.trim();
}

async function idTokenForProd(uid: string, claims: Record<string, string>): Promise<string> {
  const accessToken = gcloudAccessToken();
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    uid,
    claims,
    iat: now,
    exp: now + 3600,
    aud: FIREBASE_AUDIENCE,
    iss: SA_EMAIL,
    sub: SA_EMAIL,
  };
  const signRes = await axios.post(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(SA_EMAIL)}:signJwt`,
    { payload: JSON.stringify(payload) },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const customToken = signRes.data.signedJwt as string;
  const res = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${FIREBASE_API_KEY}`,
    { token: customToken, returnSecureToken: true },
  );
  return res.data.idToken as string;
}

function fechaFuturaCercana(): string {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(10, 30, 0, 0);
  return d.toISOString();
}

async function main(): Promise<void> {
  console.log('[smoke-citas] auth...');
  const idToken = await idTokenForProd(UID, { orgId: ORG_ID, rol: 'admin' });
  const headers = { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' };

  const payload = {
    pacienteId: PACIENTE_ID,
    motivo: 'Smoke agenda automatizado',
    fecha: fechaFuturaCercana(),
  };

  console.log('[smoke-citas] POST /v1/citas', { pacienteId: payload.pacienteId, fecha: payload.fecha });
  const post = await axios.post(`${API_BASE}/v1/citas`, payload, { headers, validateStatus: () => true });
  console.log('[smoke-citas] POST status', post.status);
  if (post.status !== 201 && post.status !== 200) {
    console.error('[smoke-citas] POST body', post.data);
    process.exit(1);
  }

  const cita = post.data as Record<string, unknown>;
  const citaId = cita.id as string;
  console.log('[smoke-citas] citaId', citaId);
  console.log('[smoke-citas] campos', {
    orgId: cita.orgId,
    pacienteId: cita.pacienteId,
    pacienteNombre: cita.pacienteNombre,
    motivo: cita.motivo,
    fecha: cita.fecha,
    estado: cita.estado,
  });

  const checks = [
    cita.orgId === ORG_ID,
    cita.pacienteId === PACIENTE_ID,
    typeof cita.pacienteNombre === 'string' && (cita.pacienteNombre as string).length > 0,
    cita.motivo === payload.motivo,
    cita.estado === 'programada',
  ];
  if (!checks.every(Boolean)) {
    console.error('[smoke-citas] validación POST falló', checks);
    process.exit(1);
  }

  console.log('[smoke-citas] GET /v1/citas');
  const list = await axios.get(`${API_BASE}/v1/citas`, { headers });
  const found = (list.data as Array<{ id: string }>).some((c) => c.id === citaId);
  console.log('[smoke-citas] GET incluye cita', found);
  if (!found) process.exit(1);

  console.log('[smoke-citas] PATCH /v1/citas/:id/estado cancelada');
  const cancel = await axios.patch(
    `${API_BASE}/v1/citas/${citaId}/estado`,
    { estado: 'cancelada' },
    { headers, validateStatus: () => true },
  );
  console.log('[smoke-citas] cancel status', cancel.status, 'estado', cancel.data?.estado);
  if (cancel.status !== 200 || cancel.data?.estado !== 'cancelada') process.exit(1);

  console.log('[smoke-citas] OK');
  console.log('[smoke-citas] atender_flujo: Agenda.tsx cambia estado a en_atencion y navega a /pacientes/:id/consultas/nueva?citaId=:id');
}

main().catch((err) => {
  console.error('[smoke-citas] FALLO', err.response?.data ?? err.message);
  process.exit(1);
});
