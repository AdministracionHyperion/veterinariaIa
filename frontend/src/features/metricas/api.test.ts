import { describe, it, expect, vi, beforeEach } from 'vitest';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn() } }));
vi.mock('../../lib/apiClient', () => ({ apiClient: api }));

import { obtenerMetricas, obtenerConsumo } from './api';

describe('metricas/api', () => {
  beforeEach(() => vi.clearAllMocks());

  it('obtiene metricas por rol', async () => {
    api.get.mockResolvedValue({ data: { alcance: 'individual', pacientes: 3, consultas: 5, citas: 2, vacunas: 1 } });
    const m = await obtenerMetricas();
    expect(api.get).toHaveBeenCalledWith('/v1/metricas');
    expect(m.alcance).toBe('individual');
    expect(m.pacientes).toBe(3);
  });

  it('obtiene consumo actual', async () => {
    api.get.mockResolvedValue({ data: { periodo: '2026-06', usados: 4, limite: 5, restante: 1, porcentaje: 80, alcanzo80: true, bloqueado: false } });
    const c = await obtenerConsumo();
    expect(c.porcentaje).toBe(80);
    expect(c.alcanzo80).toBe(true);
  });
});
