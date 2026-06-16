import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Navbar from './Navbar';

const mockUseAuth = vi.fn();
const mockUseMe = vi.fn();

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

function renderNavbar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Navbar (roles y entidad)', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { uid: 'u1', nombre: 'Ana', email: 'ana@test.com', foto: null },
      logout: vi.fn(),
    });
  });

  it('muestra Admin Entidad en el header cuando rol=admin', () => {
    mockUseMe.mockReturnValue({ data: { rol: 'admin' } });
    renderNavbar();
    expect(screen.getByText('Admin Entidad')).toBeInTheDocument();
    expect(screen.queryByText('Veterinario')).not.toBeInTheDocument();
  });

  it('muestra Veterinario en el header cuando rol=vet', () => {
    mockUseMe.mockReturnValue({ data: { rol: 'vet' } });
    renderNavbar();
    expect(screen.getByText('Veterinario')).toBeInTheDocument();
  });

  it('vet no ve enlace Entidad; admin si', () => {
    mockUseMe.mockReturnValue({ data: { rol: 'vet' } });
    renderNavbar();
    expect(screen.queryByRole('link', { name: /entidad/i })).not.toBeInTheDocument();

    mockUseMe.mockReturnValue({ data: { rol: 'admin' } });
    renderNavbar();
    expect(screen.getByRole('link', { name: /entidad/i })).toBeInTheDocument();
  });

  it('asistente no ve enlace Entidad', () => {
    mockUseMe.mockReturnValue({ data: { rol: 'asistente' } });
    renderNavbar();
    expect(screen.queryByRole('link', { name: /entidad/i })).not.toBeInTheDocument();
  });
});
