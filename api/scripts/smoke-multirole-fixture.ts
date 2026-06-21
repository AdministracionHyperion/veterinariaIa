export type SmokeUserKey = 'veterinario' | 'admin_veterinaria' | 'admin_entidad' | 'superadmin';

export interface SmokeUserFixture {
  key: SmokeUserKey;
  uid: string;
  email: string;
  displayName: string;
  password: string;
  claims: Record<string, unknown>;
}

export const SMOKE_LOCAL_PASSWORD = 'VetIA-Smoke-Local-2026!';

export const SMOKE_IDS = {
  smokeId: 'smoke_vethos_20260621',
  orgId: 'org_smoke_vethos_20260621',
  entidadId: 'ent_smoke_vethos_20260621',
  veterinariaId: 'vetclin_smoke_vethos_20260621',
  pacienteId: 'pac_smoke_vethos_20260621',
  consultaId: 'cons_smoke_vethos_20260621',
  vacunaId: 'vac_smoke_vethos_20260621',
  invitacionId: 'inv_smoke_vethos_20260621',
  suscripcionId: 'sub_smoke_vethos_20260621',
  consumoJobScopeId: 'scope_smoke_job_vethos_20260621',
  consumoJobDocPrefix: 'scope_smoke_job_vethos_20260621',
  contadorHcId: 'contadorHC_vetclin_smoke_vethos_20260621',
} as const;

export const SMOKE_USERS: Record<SmokeUserKey, SmokeUserFixture> = {
  veterinario: {
    key: 'veterinario',
    uid: 'uid_smoke_veterinario_20260621',
    email: 'smoke.veterinario@vetia.local',
    displayName: 'Dra. Valeria Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      orgId: SMOKE_IDS.orgId,
      rol: 'vet',
      v: 2,
      role: 'veterinario',
      accountType: 'veterinaria',
      accountId: SMOKE_IDS.veterinariaId,
      entidadId: SMOKE_IDS.entidadId,
      veterinariaId: SMOKE_IDS.veterinariaId,
      membershipId: 'm_smoke_veterinario_20260621',
      planOwnerType: 'entidad',
      planOwnerId: SMOKE_IDS.entidadId,
      vinculoTipo: 'staff',
    },
  },
  admin_veterinaria: {
    key: 'admin_veterinaria',
    uid: 'uid_smoke_admin_veterinaria_20260621',
    email: 'smoke.admin.veterinaria@vetia.local',
    displayName: 'Admin Veterinaria Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      orgId: SMOKE_IDS.orgId,
      rol: 'admin',
      v: 2,
      role: 'admin_veterinaria',
      accountType: 'veterinaria',
      accountId: SMOKE_IDS.veterinariaId,
      entidadId: SMOKE_IDS.entidadId,
      veterinariaId: SMOKE_IDS.veterinariaId,
      membershipId: 'm_smoke_admin_veterinaria_20260621',
      planOwnerType: 'entidad',
      planOwnerId: SMOKE_IDS.entidadId,
      vinculoTipo: 'owner',
    },
  },
  admin_entidad: {
    key: 'admin_entidad',
    uid: 'uid_smoke_admin_entidad_20260621',
    email: 'smoke.admin.entidad@vetia.local',
    displayName: 'Admin Entidad Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      orgId: SMOKE_IDS.orgId,
      rol: 'admin',
      v: 2,
      role: 'admin_entidad',
      accountType: 'entidad',
      accountId: SMOKE_IDS.entidadId,
      entidadId: SMOKE_IDS.entidadId,
      membershipId: 'm_smoke_admin_entidad_20260621',
      planOwnerType: 'entidad',
      planOwnerId: SMOKE_IDS.entidadId,
      vinculoTipo: 'owner',
    },
  },
  superadmin: {
    key: 'superadmin',
    uid: 'uid_smoke_superadmin_20260621',
    email: 'smoke.superadmin@vetia.local',
    displayName: 'Superadmin Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      v: 2,
      role: 'superadmin',
    },
  },
};

export function smokeUsers(): SmokeUserFixture[] {
  return Object.values(SMOKE_USERS);
}

export function assertSmokeEmulatorEnv(env: NodeJS.ProcessEnv = process.env): void {
  if (!env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Sin FIRESTORE_EMULATOR_HOST: el smoke multirole SOLO corre contra emulador.');
  }
  if (!env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Sin FIREBASE_AUTH_EMULATOR_HOST: el smoke multirole SOLO corre contra emulador.');
  }
}

export function userByRole(role: SmokeUserKey): SmokeUserFixture {
  return SMOKE_USERS[role];
}
