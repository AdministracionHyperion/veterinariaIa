import { beforeEach, describe, expect, it, vi } from 'vitest';

const { api } = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock('../../lib/apiClient', () => ({ apiClient: api }));

import {
  listarPacientes,
  crearPaciente,
  actualizarPacienteDoc,
  eliminarPaciente,
  obtenerPaciente,
} from './api';

describe('features/pacientes/api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listarPacientes usa GET /v1/pacientes', async () => {
    api.get.mockResolvedValue({ data: [{ id: 'p1', nombre: 'Rex' }] });
    const res = await listarPacientes('u1');
    expect(api.get).toHaveBeenCalledWith('/v1/pacientes');
    expect(res).toEqual([{ id: 'p1', nombre: 'Rex' }]);
  });

  it('obtenerPaciente usa GET /v1/pacientes/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 'p1', nombre: 'Rex' } });
    await expect(obtenerPaciente('p1', 'u1')).resolves.toEqual({ id: 'p1', nombre: 'Rex' });
    expect(api.get).toHaveBeenCalledWith('/v1/pacientes/p1');
  });

  it('crearPaciente usa POST /v1/pacientes', async () => {
    api.post.mockResolvedValue({ data: { id: 'p2', nombre: 'Michi' } });
    const res = await crearPaciente('u1', { nombre: 'Michi' } as never);
    expect(api.post).toHaveBeenCalledWith('/v1/pacientes', { nombre: 'Michi' });
    expect(res.id).toBe('p2');
  });

  it('actualizar usa PATCH y eliminar usa DELETE', async () => {
    api.patch.mockResolvedValue({ data: {} });
    api.delete.mockResolvedValue({ data: { eliminado: true } });
    await actualizarPacienteDoc('p1', { nombre: 'Rex II' });
    await eliminarPaciente('p1');
    expect(api.patch).toHaveBeenCalledWith('/v1/pacientes/p1', { nombre: 'Rex II' });
    expect(api.delete).toHaveBeenCalledWith('/v1/pacientes/p1');
  });
});
