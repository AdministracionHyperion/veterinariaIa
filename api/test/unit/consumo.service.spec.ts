import { ConsumoService } from '../../src/modules/saas/consumo.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { fakeFirebase } from './saas.fakes';

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };
const indep: AuthUser = { uid: 'u9', rol: 'vet' };
const vetIndividualV2: AuthUser = {
  uid: 'u9',
  v: 2,
  role: 'veterinario',
  accountType: 'vet_individual',
  accountId: 'vet_u9',
  planOwnerType: 'vet',
  planOwnerId: 'vet_u9',
};
const vetClinicaIndependiente: AuthUser = {
  uid: 'vet1',
  v: 2,
  role: 'veterinario',
  accountType: 'veterinaria',
  accountId: 'vetclin_1',
  veterinariaId: 'vetclin_1',
  planOwnerType: 'veterinaria',
  planOwnerId: 'vetclin_1',
  vinculoTipo: 'staff',
};
const vetClinicaEntidad: AuthUser = {
  uid: 'vet2',
  v: 2,
  role: 'veterinario',
  accountType: 'veterinaria',
  accountId: 'vetclin_2',
  entidadId: 'ent_1',
  veterinariaId: 'vetclin_2',
  planOwnerType: 'entidad',
  planOwnerId: 'ent_1',
  vinculoTipo: 'staff',
};
const freelanceEntidad: AuthUser = {
  uid: 'free1',
  v: 2,
  role: 'veterinario',
  accountType: 'entidad',
  accountId: 'ent_1',
  entidadId: 'ent_1',
  planOwnerType: 'entidad',
  planOwnerId: 'ent_1',
  vinculoTipo: 'freelance',
};
const MARZO = new Date('2026-03-10T12:00:00Z');
const ABRIL = new Date('2026-04-01T00:00:00Z');

describe('ConsumoService', () => {
  it('scope: entidad usa orgId; independiente usa vet_<uid>', () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    expect(svc.scopeId(user)).toBe('orgA');
    expect(svc.scopeId(indep)).toBe('vet_u9');
  });

  it('scope V2 usa planOwnerId en vez de orgId/vet legacy', () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    expect(svc.scopeId(vetIndividualV2)).toBe('vet_u9');
    expect(svc.scopeId(vetClinicaIndependiente)).toBe('vetclin_1');
    expect(svc.scopeId(vetClinicaEntidad)).toBe('ent_1');
    expect(svc.scopeId(freelanceEntidad)).toBe('ent_1');
  });

  it('registrarUso incrementa el contador del periodo', async () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    const e1 = await svc.registrarUso(user, 10, MARZO);
    expect(e1.usados).toBe(1);
    const e2 = await svc.registrarUso(user, 10, MARZO);
    expect(e2.usados).toBe(2);
  });

  it('marca alcanzo80 y bloqueado en las fronteras', async () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    let estado;
    for (let i = 0; i < 4; i++) estado = await svc.registrarUso(user, 5, MARZO);
    // 4/5 = 80% -> alcanzo80, aun no bloqueado
    expect(estado!.alcanzo80).toBe(true);
    expect(estado!.bloqueado).toBe(false);
    estado = await svc.registrarUso(user, 5, MARZO); // 5/5
    expect(estado!.bloqueado).toBe(true);
  });

  it('puedeGenerar es false cuando se alcanzo el limite', async () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    await svc.registrarUso(user, 1, MARZO);
    expect(await svc.puedeGenerar(user, 1, MARZO)).toBe(false);
    expect(await svc.puedeGenerar(user, 2, MARZO)).toBe(true);
  });

  it('reinicio mensual: otro mes arranca en 0', async () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);
    await svc.registrarUso(user, 10, MARZO);
    await svc.registrarUso(user, 10, MARZO);
    const marzo = await svc.estado(user, 10, MARZO);
    expect(marzo.usados).toBe(2);
    const abril = await svc.estado(user, 10, ABRIL);
    expect(abril.usados).toBe(0);
  });

  it('vet individual V2 descuenta en el doc del plan owner vet y guarda dimension por veterinario', async () => {
    const { fb, fs } = fakeFirebase();
    const svc = new ConsumoService(fb);
    const estado = await svc.registrarUso(vetIndividualV2, 10, MARZO);

    expect(estado.scopeId).toBe('vet_u9');
    expect(estado.usados).toBe(1);
    expect(estado.usadosConsolidados).toBe(1);
    expect(fs.store.get('consumos/vet_u9_2026-03')).toMatchObject({
      scopeId: 'vet_u9',
      planOwnerType: 'vet',
      planOwnerId: 'vet_u9',
      accountType: 'vet_individual',
      accountId: 'vet_u9',
      veterinarios: {
        u9: {
          veterinarioId: 'u9',
          usados: 1,
          limite: 10,
          planOwnerId: 'vet_u9',
        },
      },
    });
  });

  it('vet vinculado a veterinaria independiente hereda planOwner veterinaria y limita por vet', async () => {
    const { fb, fs } = fakeFirebase();
    const svc = new ConsumoService(fb);

    await svc.registrarUso(vetClinicaIndependiente, 2, MARZO);
    await svc.registrarUso({ ...vetClinicaIndependiente, uid: 'vet3' }, 2, MARZO);
    const estadoVet1 = await svc.estado(vetClinicaIndependiente, 2, MARZO);
    const estadoVet3 = await svc.estado({ ...vetClinicaIndependiente, uid: 'vet3' }, 2, MARZO);

    expect(estadoVet1.scopeId).toBe('vetclin_1');
    expect(estadoVet1.usados).toBe(1);
    expect(estadoVet1.usadosConsolidados).toBe(2);
    expect(estadoVet3.usados).toBe(1);
    expect(fs.store.get('consumos/vetclin_1_2026-03')).toMatchObject({
      usados: 2,
      planOwnerType: 'veterinaria',
      planOwnerId: 'vetclin_1',
      veterinarios: {
        vet1: { usados: 1, veterinariaId: 'vetclin_1' },
        vet3: { usados: 1, veterinariaId: 'vetclin_1' },
      },
    });
  });

  it('veterinaria bajo entidad y freelance directo consumen del plan maestro entidad', async () => {
    const { fb, fs } = fakeFirebase();
    const svc = new ConsumoService(fb);

    await svc.registrarUso(vetClinicaEntidad, 5, MARZO);
    await svc.registrarUso(freelanceEntidad, 5, MARZO);

    const doc = fs.store.get('consumos/ent_1_2026-03');
    expect(doc).toMatchObject({
      scopeId: 'ent_1',
      planOwnerType: 'entidad',
      planOwnerId: 'ent_1',
      usados: 2,
      veterinarios: {
        vet2: { usados: 1, entidadId: 'ent_1', veterinariaId: 'vetclin_2' },
        free1: { usados: 1, entidadId: 'ent_1', veterinariaId: null },
      },
    });
  });

  it('bloqueo 100% se evalua por veterinario aunque el doc sea consolidado', async () => {
    const { fb } = fakeFirebase();
    const svc = new ConsumoService(fb);

    await svc.registrarUso(vetClinicaEntidad, 1, MARZO);
    await svc.registrarUso({ ...vetClinicaEntidad, uid: 'vet3' }, 1, MARZO);

    expect(await svc.puedeGenerar(vetClinicaEntidad, 1, MARZO)).toBe(false);
    expect(await svc.puedeGenerar({ ...vetClinicaEntidad, uid: 'vet4' }, 1, MARZO)).toBe(true);
  });
});
