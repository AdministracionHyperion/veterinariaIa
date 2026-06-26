export type SmokeUserKey =
  | 'veterinario_individual'
  | 'veterinario'
  | 'admin_veterinaria_independiente'
  | 'admin_veterinaria'
  | 'admin_entidad'
  | 'superadmin';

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
  vetIndividualPlanOwnerId: 'vet_uid_smoke_vet_individual_20260621',
  orgVeterinariaIndependienteId: 'org_vetclin_ind_smoke_vethos_20260621',
  veterinariaIndependienteId: 'vetclin_ind_smoke_vethos_20260621',
  pacienteId: 'pac_smoke_vethos_20260621',
  consultaId: 'cons_smoke_vethos_20260621',
  vacunaId: 'vac_smoke_vethos_20260621',
  invitacionId: 'inv_smoke_vethos_20260621',
  suscripcionId: 'sub_smoke_vethos_20260621',
  suscripcionVetIndividualId: 'sub_smoke_vet_individual_20260621',
  suscripcionVeterinariaIndependienteId: 'sub_smoke_vetclin_ind_20260621',
  consumoJobScopeId: 'scope_smoke_job_vethos_20260621',
  consumoJobDocPrefix: 'scope_smoke_job_vethos_20260621',
  contadorHcId: 'contadorHC_vetclin_smoke_vethos_20260621',
} as const;

export const SMOKE_USERS: Record<SmokeUserKey, SmokeUserFixture> = {
  veterinario_individual: {
    key: 'veterinario_individual',
    uid: 'uid_smoke_vet_individual_20260621',
    email: 'smoke.vet.individual@vetia.local',
    displayName: 'Dr. Ivan Individual Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      rol: 'vet',
      v: 2,
      role: 'veterinario',
      accountType: 'vet_individual',
      accountId: SMOKE_IDS.vetIndividualPlanOwnerId,
      membershipId: 'm_smoke_vet_individual_20260621',
      planOwnerType: 'vet',
      planOwnerId: SMOKE_IDS.vetIndividualPlanOwnerId,
      vinculoTipo: 'owner',
    },
  },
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
  admin_veterinaria_independiente: {
    key: 'admin_veterinaria_independiente',
    uid: 'uid_smoke_admin_vet_ind_20260621',
    email: 'smoke.admin.vet.ind@vetia.local',
    displayName: 'Admin Veterinaria Independiente Smoke',
    password: SMOKE_LOCAL_PASSWORD,
    claims: {
      orgId: SMOKE_IDS.orgVeterinariaIndependienteId,
      rol: 'admin',
      v: 2,
      role: 'admin_veterinaria',
      accountType: 'veterinaria',
      accountId: SMOKE_IDS.veterinariaIndependienteId,
      veterinariaId: SMOKE_IDS.veterinariaIndependienteId,
      membershipId: 'm_smoke_admin_vet_ind_20260621',
      planOwnerType: 'veterinaria',
      planOwnerId: SMOKE_IDS.veterinariaIndependienteId,
      vinculoTipo: 'owner',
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
