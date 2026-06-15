import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { CitasService } from '../../src/modules/citas/citas.service';
import { CitasRepository } from '../../src/modules/citas/citas.repository';
import {
  puedeTransicionar,
  transicionesValidas,
  CitaDoc,
} from '../../src/modules/citas/cita.types';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

describe('cita state machine', () => {
  it('programada puede ir a realizada/cancelada/no_asistio', () => {
    expect(puedeTransicionar('programada', 'realizada')).toBe(true);
    expect(puedeTransicionar('programada', 'cancelada')).toBe(true);
    expect(puedeTransicionar('programada', 'no_asistio')).toBe(true);
  });
  it('los estados finales no transicionan', () => {
    expect(puedeTransicionar('cancelada', 'realizada')).toBe(false);
    expect(puedeTransicionar('realizada', 'programada')).toBe(false);
    expect(puedeTransicionar('no_asistio', 'realizada')).toBe(false);
    expect(transicionesValidas('cancelada')).toEqual([]);
  });
});

class FakeRepo {
  store = new Map<string, CitaDoc>();
  private seq = 0;
  async crear(data: Omit<CitaDoc, 'id'>): Promise<CitaDoc> {
    const id = `cita${++this.seq}`;
    const doc = { ...data, id } as CitaDoc;
    this.store.set(id, doc);
    return doc;
  }
  async getById(id: string): Promise<CitaDoc> {
    const d = this.store.get(id);
    if (!d) throw new Error('not found');
    return { ...d };
  }
  async actualizar(id: string, data: Partial<CitaDoc>): Promise<void> {
    this.store.set(id, { ...(this.store.get(id) as CitaDoc), ...data });
  }
  async listar(): Promise<CitaDoc[]> {
    return [...this.store.values()];
  }
}

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };
const otro: AuthUser = { uid: 'u2', orgId: 'orgB', rol: 'vet' };

function build(): { svc: CitasService; repo: FakeRepo } {
  const repo = new FakeRepo();
  return { svc: new CitasService(repo as unknown as CitasRepository), repo };
}

describe('CitasService', () => {
  it('crea cita en estado programada', async () => {
    const { svc } = build();
    const c = await svc.crear({ titulo: 'Control', fecha: '2026-07-01T10:00:00Z' }, user);
    expect(c.estado).toBe('programada');
    expect(c.orgId).toBe('orgA');
  });

  it('permite transicion valida programada -> realizada', async () => {
    const { svc } = build();
    const c = await svc.crear({ titulo: 'X', fecha: '2026-07-01T10:00:00Z' }, user);
    const upd = await svc.cambiarEstado(c.id, 'realizada', user);
    expect(upd.estado).toBe('realizada');
  });

  it('rechaza transicion invalida (cancelada -> realizada) con 400', async () => {
    const { svc } = build();
    const c = await svc.crear({ titulo: 'X', fecha: '2026-07-01T10:00:00Z' }, user);
    await svc.cambiarEstado(c.id, 'cancelada', user);
    await expect(svc.cambiarEstado(c.id, 'realizada', user)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('cita cancelada permanece en el listado (historial)', async () => {
    const { svc } = build();
    const c = await svc.crear({ titulo: 'X', fecha: '2026-07-01T10:00:00Z' }, user);
    await svc.cambiarEstado(c.id, 'cancelada', user);
    const lista = await svc.listar(user);
    const enLista = lista.find((x) => x.id === c.id);
    expect(enLista?.estado).toBe('cancelada');
  });

  it('no permite cambiar estado de cita de otro tenant', async () => {
    const { svc } = build();
    const c = await svc.crear({ titulo: 'X', fecha: '2026-07-01T10:00:00Z' }, user);
    await expect(svc.cambiarEstado(c.id, 'realizada', otro)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
