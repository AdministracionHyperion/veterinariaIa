import { describe, it, expect, vi, beforeEach } from 'vitest';

const { flagState, api, firestoreCalls } = vi.hoisted(() => ({
  flagState: { useApiCRUD: false },
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  firestoreCalls: { updateDoc: vi.fn() },
}));
vi.mock('../../lib/featureFlags', () => ({
  getFeatureFlags: () => ({
    useApiHC: false,
    useApiIA: false,
    useApiDocs: false,
    useApiCRUD: flagState.useApiCRUD,
  }),
}));
vi.mock('../../lib/apiClient', () => ({ apiClient: api }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: (...a: unknown[]) => firestoreCalls.updateDoc(...a),
  deleteDoc: vi.fn(),
}));
vi.mock('../../lib/firebase', () => ({ db: {} }));

import { actualizarConsultaDoc } from './data';

describe('features/consultas/data actualizarConsultaDoc', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    flagState.useApiCRUD = true;
  });

  it('usa PATCH /v1/consultas/:id cuando useApiCRUD esta on', async () => {
    api.patch.mockResolvedValue({ data: {} });
    await actualizarConsultaDoc('c1', { estado: 'procesando', motivo: 'tos' });
    expect(api.patch).toHaveBeenCalledWith('/v1/consultas/c1', {
      estado: 'procesando',
      motivo: 'tos',
    });
    expect(firestoreCalls.updateDoc).not.toHaveBeenCalled();
  });

  it('con flag off usa Firestore legacy', async () => {
    flagState.useApiCRUD = false;
    firestoreCalls.updateDoc.mockResolvedValue(undefined);
    await actualizarConsultaDoc('c1', { transcripcion: 'texto' });
    expect(api.patch).not.toHaveBeenCalled();
    expect(firestoreCalls.updateDoc).toHaveBeenCalled();
  });
});
