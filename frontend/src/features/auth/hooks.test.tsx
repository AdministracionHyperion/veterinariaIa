import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  authCallback: null as null | ((u: unknown) => Promise<void> | void),
  signOutMock: vi.fn().mockResolvedValue(undefined),
  signInMock: vi.fn().mockResolvedValue(undefined),
  meProfile: {
    uid: 'u1',
    email: 'a@b.com',
    orgId: 'orgA',
    rol: 'vet' as const,
    nombre: 'Vet API',
    foto: null,
    telefono: null,
    whatsapp: null,
    ciudad: null,
    sede: null,
    veterinaria: null,
    matriculaProfesional: null,
    organizacionNombre: null,
  },
}));

vi.mock('../tenant/api', () => ({
  obtenerMe: vi.fn(async () => h.meProfile),
}));

vi.mock('../../lib/firebase', () => ({ auth: {}, googleProvider: {} }));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_a: unknown, cb: (u: unknown) => void) => {
    h.authCallback = cb;
    return () => {};
  },
  signInWithPopup: (...args: unknown[]) => h.signInMock(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => h.signInMock(...args),
  signOut: (...args: unknown[]) => h.signOutMock(...args),
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  sendEmailVerification: vi.fn(),
}));

import { AuthProvider, useAuth } from './hooks';
import { obtenerMe } from '../tenant/api';

const fakeUser = {
  uid: 'u1',
  email: 'a@b.com',
  displayName: 'Vet',
  photoURL: null,
  getIdToken: vi.fn().mockResolvedValue('fresh-token'),
};

const makeWrapper = (qc: QueryClient) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };

const axiosError = (status: number, message: string): AxiosError =>
  new AxiosError(
    'API error',
    String(status),
    {} as InternalAxiosRequestConfig,
    undefined,
    {
      status,
      data: { message },
      headers: {},
      statusText: 'Error',
      config: {} as InternalAxiosRequestConfig,
    },
  );

describe('useAuth', () => {
  beforeEach(() => {
    h.signOutMock.mockClear();
    vi.mocked(obtenerMe).mockClear();
  });

  it('carga perfil via /v1/me despues de Firebase Auth', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(new QueryClient()) });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });

    expect(obtenerMe).toHaveBeenCalled();
    expect(result.current.user?.nombre).toBe('Vet API');
    expect(result.current.user?.email).toBe('a@b.com');
    expect(result.current.accessDeniedMessage).toBeNull();
    expect(h.signOutMock).not.toHaveBeenCalled();
  });

  it('deniega acceso si /v1/me responde 403', async () => {
    vi.mocked(obtenerMe).mockRejectedValueOnce(
      axiosError(403, 'Tu cuenta no tiene acceso a Vethos AI.'),
    );
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(new QueryClient()) });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.accessDeniedMessage).toMatch(/no tiene acceso/i);
    expect(h.signOutMock).toHaveBeenCalled();
  });

  it('fail-closed si /v1/me responde 503', async () => {
    vi.mocked(obtenerMe).mockRejectedValueOnce(
      axiosError(503, 'No pudimos verificar tu acceso'),
    );
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(new QueryClient()) });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.accessDeniedMessage).toMatch(/no pudimos verificar/i);
    expect(h.signOutMock).toHaveBeenCalled();
  });

  it('fail-closed ante errores no Axios de /v1/me', async () => {
    vi.mocked(obtenerMe).mockRejectedValueOnce(new Error('network'));
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(new QueryClient()) });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.accessDeniedMessage).toMatch(/no pudimos verificar/i);
    expect(h.signOutMock).toHaveBeenCalled();
  });

  it('logout limpia cache de /v1/me', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(qc) });
    await act(async () => {
      await h.authCallback?.(fakeUser);
    });
    await act(async () => {
      qc.setQueryData(['me', 'u1'], h.meProfile);
    });
    expect(qc.getQueryCache().findAll({ queryKey: ['me'] })).toHaveLength(1);

    await act(async () => {
      await result.current.logout();
    });

    expect(h.signOutMock).toHaveBeenCalled();
    expect(qc.getQueryCache().findAll({ queryKey: ['me'] })).toHaveLength(0);
  });
});
