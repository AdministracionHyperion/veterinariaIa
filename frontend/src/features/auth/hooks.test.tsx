import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// Estado compartido controlable por cada test (hoisted para usarse en los vi.mock)
const h = vi.hoisted(() => ({
  authCallback: null as null | ((u: unknown) => Promise<void> | void),
  signOutMock: vi.fn().mockResolvedValue(undefined),
  signInMock: vi.fn().mockResolvedValue(undefined),
  configAcceso: { exists: true, emails: [] as string[], throws: false },
  vetExists: true,
}));

vi.mock('../../lib/firebase', () => ({ auth: {}, db: {}, googleProvider: {} }));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_a: unknown, cb: (u: unknown) => void) => {
    h.authCallback = cb;
    return () => {};
  },
  signInWithPopup: (...args: unknown[]) => h.signInMock(...args),
  signOut: (...args: unknown[]) => h.signOutMock(...args),
}));

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, col: string, id: string) => ({ path: `${col}/${id}` }),
  getDoc: vi.fn(async (ref: { path: string }) => {
    if (ref.path === 'configuracion/acceso') {
      if (h.configAcceso.throws) throw new Error('firestore down');
      return {
        exists: () => h.configAcceso.exists,
        data: () => ({ emailsPermitidos: h.configAcceso.emails }),
      };
    }
    // veterinarios/{uid}
    return {
      exists: () => h.vetExists,
      id: 'u1',
      data: () => ({ uid: 'u1', nombre: 'Vet', email: 'a@b.com', creadoEn: new Date() }),
    };
  }),
  setDoc: vi.fn().mockResolvedValue(undefined),
}));

import { AuthProvider, useAuth } from './hooks';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

const fakeUser = { uid: 'u1', email: 'a@b.com', displayName: 'Vet', photoURL: null };

describe('useAuth - verificacion de acceso (whitelist)', () => {
  beforeEach(() => {
    h.signOutMock.mockClear();
    h.configAcceso = { exists: true, emails: [], throws: false };
    h.vetExists = true;
  });

  it('PERMITE si el email esta en la whitelist', async () => {
    h.configAcceso = { exists: true, emails: ['a@b.com'], throws: false };
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });
    expect(result.current.user?.email).toBe('a@b.com');
    expect(result.current.accessDeniedMessage).toBeNull();
    expect(h.signOutMock).not.toHaveBeenCalled();
  });

  it('PERMITE si la whitelist esta vacia (sin configurar)', async () => {
    h.configAcceso = { exists: true, emails: [], throws: false };
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });
    expect(result.current.user).not.toBeNull();
  });

  it('DENIEGA si el email NO esta en la whitelist (fail-closed por exclusion)', async () => {
    h.configAcceso = { exists: true, emails: ['otro@b.com'], throws: false };
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });
    expect(result.current.user).toBeNull();
    expect(result.current.accessDeniedMessage).toMatch(/no tiene acceso/i);
    expect(h.signOutMock).toHaveBeenCalled();
  });

  it('FAIL-CLOSED: si no se puede leer la whitelist, DENIEGA', async () => {
    h.configAcceso = { exists: true, emails: [], throws: true };
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });
    expect(result.current.user).toBeNull();
    expect(result.current.accessDeniedMessage).toMatch(/no pudimos verificar/i);
    expect(h.signOutMock).toHaveBeenCalled();
  });
});
