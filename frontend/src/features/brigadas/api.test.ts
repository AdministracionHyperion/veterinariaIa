import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

import { apiClient } from '../../lib/apiClient';
import {
  actualizarBrigadaDoc,
  crearBrigada,
  listarAtencionesBrigada,
  listarBrigadas,
  obtenerBrigada,
  obtenerConsolidadoBrigada,
  registrarAtencionBrigada,
} from './api';

describe('brigadas/api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listarBrigadas usa GET /v1/brigadas', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: [
        {
          id: 'b1',
          nombre: 'API',
          fecha: '2026-01-01',
          ubicacion: { direccion: '', ciudad: 'Bogota' },
          veterinarioIds: ['u1'],
          estado: 'planificada',
          creadoEn: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    const list = await listarBrigadas('u1');
    expect(apiClient.get).toHaveBeenCalledWith('/v1/brigadas');
    expect(list[0]?.nombre).toBe('API');
  });

  it('obtenerBrigada usa GET /v1/brigadas/:id', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        id: 'b1',
        nombre: 'API',
        fecha: '2026-01-01',
        ubicacion: { direccion: '', ciudad: 'Bogota' },
        veterinarioIds: ['u1'],
        estado: 'planificada',
        creadoEn: '2026-01-01T00:00:00.000Z',
      },
    });
    const brigada = await obtenerBrigada('b1', 'u1');
    expect(apiClient.get).toHaveBeenCalledWith('/v1/brigadas/b1');
    expect(brigada?.id).toBe('b1');
  });

  it('crearBrigada usa POST /v1/brigadas sin autoagregar uid cliente', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        id: 'b2',
        nombre: 'Nueva',
        fecha: '2026-02-01',
        ubicacion: { direccion: '', ciudad: 'Medellin' },
        veterinarioIds: ['vet1'],
        estado: 'planificada',
        creadoEn: '2026-02-01T00:00:00.000Z',
      },
    });
    await crearBrigada('admin1', {
      nombre: 'Nueva',
      fecha: '2026-02-01',
      ubicacion: { direccion: '', ciudad: 'Medellin' },
      veterinarioIds: ['vet1'],
      estado: 'planificada',
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/brigadas',
      expect.objectContaining({ nombre: 'Nueva', veterinarioIds: ['vet1'] }),
    );
    expect(vi.mocked(apiClient.post).mock.calls[0]?.[1]).not.toEqual(
      expect.objectContaining({ veterinarioIds: expect.arrayContaining(['admin1']) }),
    );
  });

  it('actualizarBrigadaDoc usa PATCH /v1/brigadas/:id y limpia campos server-owned', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({ data: {} });
    await actualizarBrigadaDoc('b1', {
      id: 'otro',
      creadoEn: new Date(),
      estado: 'en_curso',
    });
    expect(apiClient.patch).toHaveBeenCalledWith('/v1/brigadas/b1', { estado: 'en_curso' });
  });

  it('listarAtencionesBrigada usa GET /v1/brigadas/:id/atenciones', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: [
        {
          id: 'a1',
          brigadaId: 'b1',
          veterinarioId: 'vet1',
          motivo: 'Vacunacion',
          fechaHora: '2026-06-01T10:00:00.000Z',
          createdBy: 'vet1',
        },
      ],
    });
    const list = await listarAtencionesBrigada('b1');
    expect(apiClient.get).toHaveBeenCalledWith('/v1/brigadas/b1/atenciones');
    expect(list[0]?.motivo).toBe('Vacunacion');
  });

  it('registrarAtencionBrigada usa POST /v1/brigadas/:id/atenciones', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        id: 'a1',
        brigadaId: 'b1',
        veterinarioId: 'vet1',
        motivo: 'Control',
        fechaHora: '2026-06-01T10:00:00.000Z',
        createdBy: 'vet1',
      },
    });
    await registrarAtencionBrigada('b1', { motivo: 'Control', pacienteId: 'p1' });
    expect(apiClient.post).toHaveBeenCalledWith('/v1/brigadas/b1/atenciones', {
      motivo: 'Control',
      pacienteId: 'p1',
    });
  });

  it('obtenerConsolidadoBrigada usa GET /v1/brigadas/:id/consolidado', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        brigadaId: 'b1',
        nombre: 'Brigada',
        estado: 'planificada',
        fecha: '2026-06-01',
        totalAtenciones: 2,
        pacientesUnicos: 1,
        veterinariosParticipantes: 2,
        veterinariosConAtencion: 1,
      },
    });
    const res = await obtenerConsolidadoBrigada('b1');
    expect(apiClient.get).toHaveBeenCalledWith('/v1/brigadas/b1/consolidado');
    expect(res.totalAtenciones).toBe(2);
  });
});
