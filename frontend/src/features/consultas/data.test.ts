import { beforeEach, describe, expect, it, vi } from 'vitest';

const { api } = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock('../../lib/apiClient', () => ({ apiClient: api }));

import {
  actualizarConsultaDoc,
  aprobarConsultaDoc,
  crearConsultaDoc,
  eliminarConsultaDoc,
  listarConsultasPorPaciente,
  listarTodasConsultas,
  obtenerConsulta,
} from './data';

describe('features/consultas/data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista consultas por paciente con GET /v1/consultas?pacienteId', async () => {
    api.get.mockResolvedValue({ data: [{ id: 'c1', pacienteId: 'p1' }] });
    const res = await listarConsultasPorPaciente('u1', 'p1');
    expect(api.get).toHaveBeenCalledWith('/v1/consultas?pacienteId=p1');
    expect(res[0]?.id).toBe('c1');
  });

  it('lista todas las consultas con GET /v1/consultas', async () => {
    api.get.mockResolvedValue({ data: [] });
    await listarTodasConsultas('u1');
    expect(api.get).toHaveBeenCalledWith('/v1/consultas');
  });

  it('obtiene consulta con GET /v1/consultas/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 'c1', pacienteId: 'p1' } });
    const res = await obtenerConsulta('c1', 'u1');
    expect(api.get).toHaveBeenCalledWith('/v1/consultas/c1');
    expect(res?.id).toBe('c1');
  });

  it('crearConsultaDoc crea borrador sin numeroHC desde cliente', async () => {
    api.post.mockResolvedValue({ data: { id: 'c1' } });
    const id = await crearConsultaDoc('u1', 'p1', 'HC-CLIENTE-NO-PERMITIDO', 'cita1');
    expect(api.post).toHaveBeenCalledWith('/v1/consultas', {
      pacienteId: 'p1',
      citaId: 'cita1',
    });
    expect(api.post.mock.calls[0]?.[1]).not.toHaveProperty('numeroHC');
    expect(id).toBe('c1');
  });

  it('actualizarConsultaDoc usa PATCH /v1/consultas/:id', async () => {
    api.patch.mockResolvedValue({ data: {} });
    await actualizarConsultaDoc('c1', { estado: 'procesando', motivo: 'tos' });
    expect(api.patch).toHaveBeenCalledWith('/v1/consultas/c1', {
      estado: 'procesando',
      motivo: 'tos',
    });
  });

  it('aprobarConsultaDoc usa POST /v1/consultas/:id/aprobar y devuelve numeroHC', async () => {
    api.post.mockResolvedValue({ data: { estado: 'aprobada', numeroHC: 'HC000123' } });
    const res = await aprobarConsultaDoc('c1');
    expect(api.post).toHaveBeenCalledWith('/v1/consultas/c1/aprobar');
    expect(res).toEqual({ estado: 'aprobada', numeroHC: 'HC000123' });
  });

  it('eliminarConsultaDoc usa DELETE /v1/consultas/:id', async () => {
    api.delete.mockResolvedValue({ data: { eliminado: true } });
    await eliminarConsultaDoc('c1');
    expect(api.delete).toHaveBeenCalledWith('/v1/consultas/c1');
  });
});
