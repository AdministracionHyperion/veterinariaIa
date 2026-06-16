import { describe, it, expect, vi, beforeEach } from 'vitest';

const { api } = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../lib/apiClient', () => ({ apiClient: api }));

import {
  listarVacunasPaciente,
  crearVacuna,
  actualizarVacuna,
  eliminarVacuna,
  vacunasPendientes,
  etiquetaEstadoVacuna,
  fechaVacuna,
  toDateInput,
} from './api';

describe('features/vacunas/api', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listarVacunasPaciente usa ruta anidada bajo paciente', async () => {
    api.get.mockResolvedValue({ data: [{ id: 'v1', pacienteId: 'p1', nombre: 'Rabia' }] });
    const res = await listarVacunasPaciente('p1');
    expect(api.get).toHaveBeenCalledWith('/v1/pacientes/p1/vacunas');
    expect(res).toHaveLength(1);
  });

  it('crearVacuna hace POST anidado sin pacienteId en body', async () => {
    api.post.mockResolvedValue({ data: { id: 'v2', pacienteId: 'p1', nombre: 'Parvo' } });
    await crearVacuna({ pacienteId: 'p1', nombre: 'Parvo', proximaDosis: '2026-12-01' });
    expect(api.post).toHaveBeenCalledWith('/v1/pacientes/p1/vacunas', {
      nombre: 'Parvo',
      proximaDosis: '2026-12-01',
    });
  });

  it('actualizarVacuna y eliminarVacuna usan PATCH/DELETE anidados', async () => {
    api.patch.mockResolvedValue({ data: { id: 'v1', nombre: 'Rabia anual' } });
    api.delete.mockResolvedValue({ data: { eliminado: true } });
    await actualizarVacuna('p1', 'v1', { nombre: 'Rabia anual' });
    await eliminarVacuna('p1', 'v1');
    expect(api.patch).toHaveBeenCalledWith('/v1/pacientes/p1/vacunas/v1', { nombre: 'Rabia anual' });
    expect(api.delete).toHaveBeenCalledWith('/v1/pacientes/p1/vacunas/v1');
  });

  it('vacunasPendientes sigue en /v1/vacunas/pendientes', async () => {
    api.get.mockResolvedValue({ data: { proximas: 2 } });
    expect(await vacunasPendientes()).toBe(2);
    expect(api.get).toHaveBeenCalledWith('/v1/vacunas/pendientes');
  });

  it('helpers de presentación', () => {
    expect(etiquetaEstadoVacuna('vencida')).toBe('Vencida');
    expect(fechaVacuna({ id: 'v1', pacienteId: 'p1', nombre: 'X', aplicada: '2026-01-01' })).toBe(
      '2026-01-01',
    );
    expect(toDateInput('2026-06-15T10:00:00Z')).toBe('2026-06-15');
  });
});
