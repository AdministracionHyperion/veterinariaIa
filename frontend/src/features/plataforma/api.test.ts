import { describe, expect, it, vi, beforeEach } from 'vitest';

const { api } = vi.hoisted(() => ({
  api: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock('../../lib/apiClient', () => ({
  apiClient: api,
}));

describe('plataforma/api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lee configuracion segura de sistema por /v1', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        defaults: { consumoAlertaPorcentaje: 80 },
        integrations: { whatsapp: { mode: 'safe_link_only', realApiEnabled: false } },
        notes: [],
      },
    });

    const result = await import('./api').then((m) => m.obtenerConfiguracionPlataforma());

    expect(api.get).toHaveBeenCalledWith('/v1/sistema/configuracion');
    expect(result.integrations.whatsapp.realApiEnabled).toBe(false);
  });

  it('actualiza configuracion segura de sistema por /v1', async () => {
    api.patch.mockResolvedValueOnce({
      data: {
        defaults: { consumoAlertaPorcentaje: 75 },
        operational: { schedulerAutoRunEnabled: true },
        integrations: { jobs: { schedulerAutoRunEnabled: true } },
        notes: [],
      },
    });

    const result = await import('./api').then((m) =>
      m.actualizarConfiguracionPlataforma({
        consumoAlertaPorcentaje: 75,
        schedulerAutoRunEnabled: true,
      }),
    );

    expect(api.patch).toHaveBeenCalledWith('/v1/sistema/configuracion', {
      consumoAlertaPorcentaje: 75,
      schedulerAutoRunEnabled: true,
    });
    expect(result.operational.schedulerAutoRunEnabled).toBe(true);
  });
});
