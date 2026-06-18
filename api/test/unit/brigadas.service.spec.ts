import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { BrigadasService } from '../../src/modules/brigadas/brigadas.service';
import { BrigadasRepository } from '../../src/modules/brigadas/brigadas.repository';
import { AuthUser, AuthUserV2 } from '../../src/common/auth/auth-user.interface';
import { BrigadaDoc } from '../../src/modules/brigadas/brigada.types';

const user: AuthUser = { uid: 'vet-a', orgId: 'orgA', rol: 'vet' };
const other: AuthUser = { uid: 'vet-b', orgId: 'orgB', rol: 'vet' };
const asistente: AuthUser = { uid: 'assist', orgId: 'orgA', rol: 'asistente' };
const superadmin: AuthUser = { uid: 'root', rol: 'superadmin' };
const adminEntidadV2: AuthUserV2 = {
  uid: 'admin-ent-a',
  orgId: 'orgA',
  rol: 'admin',
  v: 2,
  role: 'admin_entidad',
  accountType: 'entidad',
  accountId: 'entA',
  entidadId: 'entA',
  membershipId: 'm-ent-a',
  planOwnerType: 'entidad',
  planOwnerId: 'entA',
};
const adminVeterinariaV2: AuthUserV2 = {
  uid: 'admin-vet-a',
  orgId: 'orgA',
  rol: 'admin',
  v: 2,
  role: 'admin_veterinaria',
  accountType: 'veterinaria',
  accountId: 'vetA',
  entidadId: 'entA',
  veterinariaId: 'vetA',
  membershipId: 'm-vet-a',
  planOwnerType: 'entidad',
  planOwnerId: 'entA',
};

const brigadaOrgA: BrigadaDoc = {
  id: 'b1',
  nombre: 'Brigada Norte',
  fecha: '2026-06-01',
  ubicacion: { direccion: 'Calle 1', ciudad: 'Bogotá' },
  veterinarioIds: ['vet-a'],
  orgId: 'orgA',
  estado: 'planificada',
};

const brigadaVetA: BrigadaDoc = {
  ...brigadaOrgA,
  id: 'b-vet-a',
  orgId: 'orgA',
  veterinarioIds: ['admin-vet-a'],
  accountType: 'veterinaria',
  accountId: 'vetA',
  entidadId: 'entA',
  veterinariaId: 'vetA',
  planOwnerType: 'entidad',
  planOwnerId: 'entA',
};

function build() {
  const repo = {
    listar: jest.fn().mockResolvedValue([brigadaOrgA]),
    getById: jest.fn().mockResolvedValue(brigadaOrgA),
    crear: jest.fn().mockImplementation(async (data: Omit<BrigadaDoc, 'id'>) => ({
      id: 'b-new',
      ...data,
      creadoEn: '2026-06-15T00:00:00.000Z',
    })),
    mergeRaw: jest.fn().mockResolvedValue(undefined),
  } as unknown as BrigadasRepository;
  const svc = new BrigadasService(repo);
  return { svc, repo };
}

describe('BrigadasService', () => {
  it('listar filtra por orgId del usuario tenant', async () => {
    const { svc, repo } = build();
    await svc.listar(user);
    expect(repo.listar).toHaveBeenCalledWith({ orgId: 'orgA' });
  });

  it('obtener permite brigada del mismo tenant', async () => {
    const { svc } = build();
    const res = await svc.obtener('b1', user);
    expect(res.id).toBe('b1');
  });

  it('obtener rechaza cross-tenant', async () => {
    const { svc } = build();
    await expect(svc.obtener('b1', other)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('crear asigna orgId server-side e incluye uid en veterinarioIds', async () => {
    const { svc, repo } = build();
    await svc.crear(
      {
        nombre: 'Nueva',
        fecha: '2026-07-01',
        ubicacion: { direccion: '', ciudad: 'Medellín' },
        veterinarioIds: [],
      },
      user,
    );
    expect(repo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId: 'orgA',
        veterinarioIds: ['vet-a'],
        estado: 'planificada',
      }),
    );
  });

  it('admin veterinaria crea brigada dentro de su veterinaria', async () => {
    const { svc, repo } = build();
    await svc.crear(
      {
        nombre: 'Nueva',
        fecha: '2026-07-01',
        ubicacion: { direccion: '', ciudad: 'Medellin' },
        veterinarioIds: [],
      },
      adminVeterinariaV2,
    );
    expect(repo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        accountType: 'veterinaria',
        accountId: 'vetA',
        veterinariaId: 'vetA',
        membershipId: 'm-vet-a',
      }),
    );
  });

  it.each([
    ['asistente legacy', asistente],
    ['superadmin legacy', superadmin],
    ['admin entidad V2', adminEntidadV2],
  ])('%s no crea brigadas por endpoint clinico', async (_label, actor) => {
    const { svc } = build();
    await expect(
      svc.crear(
        {
          nombre: 'Nueva',
          fecha: '2026-07-01',
          ubicacion: { direccion: '', ciudad: 'Medellin' },
          veterinarioIds: [],
        },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('actualizar propia persiste campos y actualizadoEn', async () => {
    const { svc, repo } = build();
    await svc.actualizar('b1', { estado: 'en_curso' }, user);
    expect(repo.mergeRaw).toHaveBeenCalledWith('b1', expect.objectContaining({ estado: 'en_curso' }));
  });

  it('actualizar cross-tenant falla', async () => {
    const { svc, repo } = build();
    await expect(svc.actualizar('b1', { estado: 'finalizada' }, other)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repo.mergeRaw).not.toHaveBeenCalled();
  });

  it.each([
    ['asistente legacy', asistente],
    ['superadmin legacy', superadmin],
    ['admin entidad V2', adminEntidadV2],
  ])('%s no actualiza brigadas por endpoint clinico', async (_label, actor) => {
    const { svc, repo } = build();
    (repo.getById as jest.Mock).mockResolvedValue(brigadaVetA);
    await expect(svc.actualizar('b-vet-a', { estado: 'en_curso' }, actor)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repo.mergeRaw).not.toHaveBeenCalled();
  });

  it('admin veterinaria no actualiza brigada de veterinaria hermana', async () => {
    const { svc, repo } = build();
    (repo.getById as jest.Mock).mockResolvedValue({
      ...brigadaVetA,
      id: 'b-vet-b',
      accountId: 'vetB',
      veterinariaId: 'vetB',
    });
    await expect(
      svc.actualizar('b-vet-b', { estado: 'en_curso' }, adminVeterinariaV2),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.mergeRaw).not.toHaveBeenCalled();
  });

  it('obtener inexistente lanza 404', async () => {
    const { svc, repo } = build();
    (repo.getById as jest.Mock).mockRejectedValue(new NotFoundException());
    await expect(svc.obtener('x', user)).rejects.toBeInstanceOf(NotFoundException);
  });
});
