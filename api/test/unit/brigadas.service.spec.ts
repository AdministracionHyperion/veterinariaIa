import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { BrigadasService } from '../../src/modules/brigadas/brigadas.service';
import { BrigadasRepository } from '../../src/modules/brigadas/brigadas.repository';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { BrigadaDoc } from '../../src/modules/brigadas/brigada.types';

const user: AuthUser = { uid: 'vet-a', orgId: 'orgA', rol: 'vet' };
const other: AuthUser = { uid: 'vet-b', orgId: 'orgB', rol: 'vet' };

const brigadaOrgA: BrigadaDoc = {
  id: 'b1',
  nombre: 'Brigada Norte',
  fecha: '2026-06-01',
  ubicacion: { direccion: 'Calle 1', ciudad: 'Bogotá' },
  veterinarioIds: ['vet-a'],
  orgId: 'orgA',
  estado: 'planificada',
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

  it('obtener inexistente lanza 404', async () => {
    const { svc, repo } = build();
    (repo.getById as jest.Mock).mockRejectedValue(new NotFoundException());
    await expect(svc.obtener('x', user)).rejects.toBeInstanceOf(NotFoundException);
  });
});
