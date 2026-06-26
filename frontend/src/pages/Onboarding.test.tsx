import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { completarOnboardingMock, getIdTokenMock, requestFreshIdTokenMock, useMeMock } = vi.hoisted(() => ({
  completarOnboardingMock: vi.fn(),
  getIdTokenMock: vi.fn(),
  requestFreshIdTokenMock: vi.fn(),
  useMeMock: vi.fn(),
}));

vi.mock('../features/tenant/api', () => ({
  completarOnboarding: (...args: unknown[]) => completarOnboardingMock(...args),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => useMeMock(),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ firebaseUser: { uid: 'u1', getIdToken: getIdTokenMock } }),
}));

vi.mock('../lib/apiClient', () => ({
  requestFreshIdToken: () => requestFreshIdTokenMock(),
}));

import Onboarding from './Onboarding';

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Onboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMeMock.mockReturnValue({ data: { uid: 'u1', rol: null, role: null }, isLoading: false });
    getIdTokenMock.mockResolvedValue('token');
    completarOnboardingMock.mockResolvedValue({
      refreshTokenRequired: true,
      subscriptionId: 'trial_ent_1',
      uid: 'u1',
    });
  });

  it('crea onboarding de entidad y refresca claims', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Entidad/i }));
    await user.type(screen.getByLabelText(/Nombre de la cuenta/i), 'Entidad Norte');
    await user.clear(screen.getByLabelText(/Ciudad/i));
    await user.type(screen.getByLabelText(/Ciudad/i), 'Bogota');
    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    await waitFor(() => {
      expect(completarOnboardingMock).toHaveBeenCalledWith({
        accountType: 'entidad',
        nombreCuenta: 'Entidad Norte',
        ciudad: 'Bogota',
        pais: 'Colombia',
      });
    });
    expect(requestFreshIdTokenMock).toHaveBeenCalled();
    expect(getIdTokenMock).toHaveBeenCalledWith(true);
  });
});
