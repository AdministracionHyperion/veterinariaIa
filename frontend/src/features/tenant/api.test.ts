import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

import { apiClient } from '../../lib/apiClient';
import { actualizarMe, obtenerMe } from './api';

describe('tenant/api me', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('obtenerMe llama GET /v1/me', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        uid: 'u1',
        email: 'a@b.com',
        orgId: 'orgA',
        rol: 'vet',
        nombre: 'Vet',
        foto: null,
        telefono: '+57 1',
        whatsapp: null,
        ciudad: null,
        sede: null,
        veterinaria: null,
        matriculaProfesional: null,
        organizacionNombre: null,
      },
    });
    const me = await obtenerMe();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/me');
    expect(me.uid).toBe('u1');
  });

  it('actualizarMe llama PATCH /v1/me', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({
      data: { uid: 'u1', telefono: '999' },
    });
    await actualizarMe({ telefono: '999' });
    expect(apiClient.patch).toHaveBeenCalledWith('/v1/me', { telefono: '999' });
  });
});
