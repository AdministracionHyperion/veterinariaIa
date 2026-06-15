import { VacunasService } from '../../src/modules/vacunas/vacunas.service';
import { VacunasRepository } from '../../src/modules/vacunas/vacunas.repository';
import { calcularEstadoVacuna, VacunaDoc } from '../../src/modules/vacunas/vacuna.types';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

const HOY = new Date('2026-06-14T12:00:00Z');

describe('calcularEstadoVacuna (fronteras)', () => {
  it('sin proxima dosis -> al_dia', () => {
    expect(calcularEstadoVacuna(undefined, HOY)).toBe('al_dia');
  });
  it('proxima en el pasado -> vencida', () => {
    expect(calcularEstadoVacuna('2026-06-13T12:00:00Z', HOY)).toBe('vencida');
  });
  it('proxima hoy -> proxima (frontera 0 dias)', () => {
    expect(calcularEstadoVacuna('2026-06-14T12:00:00Z', HOY)).toBe('proxima');
  });
  it('proxima en +7 dias -> proxima', () => {
    expect(calcularEstadoVacuna('2026-06-21T12:00:00Z', HOY)).toBe('proxima');
  });
  it('proxima en el limite de la ventana (+30) -> proxima', () => {
    expect(calcularEstadoVacuna('2026-07-14T12:00:00Z', HOY)).toBe('proxima');
  });
  it('proxima mas alla de la ventana (+31) -> al_dia', () => {
    expect(calcularEstadoVacuna('2026-07-15T13:00:00Z', HOY)).toBe('al_dia');
  });
});

class FakeRepo {
  store = new Map<string, VacunaDoc>();
  private seq = 0;
  async crear(data: Omit<VacunaDoc, 'id' | 'estado'>): Promise<VacunaDoc> {
    const id = `v${++this.seq}`;
    const doc = { ...data, id } as VacunaDoc;
    this.store.set(id, doc);
    return doc;
  }
  async getById(id: string): Promise<VacunaDoc> {
    return { ...(this.store.get(id) as VacunaDoc) };
  }
  async actualizar(): Promise<void> {}
  async eliminar(id: string): Promise<void> {
    this.store.delete(id);
  }
  async listarPorPaciente(pacienteId: string): Promise<VacunaDoc[]> {
    return [...this.store.values()].filter((v) => v.pacienteId === pacienteId);
  }
  async listarPorTenant(): Promise<VacunaDoc[]> {
    return [...this.store.values()];
  }
}

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };

describe('VacunasService', () => {
  it('crear devuelve la vacuna con estado calculado', async () => {
    const svc = new VacunasService(new FakeRepo() as unknown as VacunasRepository);
    const v = await svc.crear(
      { pacienteId: 'p1', nombre: 'Rabia', proximaDosis: '2026-06-13T12:00:00Z' },
      user,
    );
    expect(v.estado).toBe('vencida');
    expect(v.orgId).toBe('orgA');
  });

  it('contarProximas cuenta solo las proximas a vencer', async () => {
    const repo = new FakeRepo();
    const svc = new VacunasService(repo as unknown as VacunasRepository);
    await svc.crear({ pacienteId: 'p1', nombre: 'A', proximaDosis: '2026-06-20T12:00:00Z' }, user); // proxima
    await svc.crear({ pacienteId: 'p1', nombre: 'B', proximaDosis: '2026-12-20T12:00:00Z' }, user); // al_dia
    await svc.crear({ pacienteId: 'p1', nombre: 'C', proximaDosis: '2026-01-01T12:00:00Z' }, user); // vencida
    const n = await svc.contarProximas(user, HOY);
    expect(n).toBe(1);
  });
});
