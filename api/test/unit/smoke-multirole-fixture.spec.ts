import {
  assertSmokeEmulatorEnv,
  SMOKE_IDS,
  SMOKE_LOCAL_PASSWORD,
  SMOKE_USERS,
  smokeUsers,
} from '../../scripts/smoke-multirole-fixture';

describe('smoke multirole fixture', () => {
  it('usa usuarios locales no productivos y cubre seis contextos humanos', () => {
    expect(smokeUsers().map((u) => u.key).sort()).toEqual([
      'admin_entidad',
      'admin_veterinaria',
      'admin_veterinaria_independiente',
      'superadmin',
      'veterinario',
      'veterinario_individual',
    ]);
    for (const user of smokeUsers()) {
      expect(user.email).toMatch(/@vetia\.local$/);
      expect(user.password).toBe(SMOKE_LOCAL_PASSWORD);
    }
  });

  it('define claims V2 obligatorios para usuarios tenant', () => {
    for (const key of ['veterinario', 'admin_veterinaria', 'admin_entidad'] as const) {
      const claims = SMOKE_USERS[key].claims;
      expect(claims).toMatchObject({
        v: 2,
        role: key,
        accountId: expect.any(String),
        entidadId: SMOKE_IDS.entidadId,
        membershipId: expect.any(String),
        planOwnerId: SMOKE_IDS.entidadId,
      });
    }
    expect(SMOKE_USERS.veterinario_individual.claims).toMatchObject({
      v: 2,
      role: 'veterinario',
      accountType: 'vet_individual',
      planOwnerType: 'vet',
      planOwnerId: SMOKE_IDS.vetIndividualPlanOwnerId,
    });
    expect(SMOKE_USERS.admin_veterinaria_independiente.claims).toMatchObject({
      v: 2,
      role: 'admin_veterinaria',
      accountType: 'veterinaria',
      veterinariaId: SMOKE_IDS.veterinariaIndependienteId,
      planOwnerType: 'veterinaria',
      planOwnerId: SMOKE_IDS.veterinariaIndependienteId,
    });
    expect(SMOKE_USERS.veterinario.claims.veterinariaId).toBe(SMOKE_IDS.veterinariaId);
    expect(SMOKE_USERS.admin_veterinaria.claims.veterinariaId).toBe(SMOKE_IDS.veterinariaId);
  });

  it('superadmin depende de role V2 y no de rol legacy', () => {
    expect(SMOKE_USERS.superadmin.claims).toEqual({ v: 2, role: 'superadmin' });
  });

  it('falla cerrado sin emuladores', () => {
    expect(() => assertSmokeEmulatorEnv({} as NodeJS.ProcessEnv)).toThrow(/FIRESTORE_EMULATOR_HOST/);
    expect(() =>
      assertSmokeEmulatorEnv({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' } as NodeJS.ProcessEnv),
    ).toThrow(/FIREBASE_AUTH_EMULATOR_HOST/);
  });
});
