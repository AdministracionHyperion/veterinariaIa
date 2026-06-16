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

const meAdmin = {
  uid: 'u1',
  email: 'gerencia@vethosia.com',
  nombre: 'Veterinario',
  rol: 'admin' as const,
  orgId: 'org-new',
  organizacionNombre: 'Vethosia Operaciones',
  foto: null,
  telefono: null,
  whatsapp: null,
  ciudad: null,
  sede: null,
  veterinaria: null,
  matriculaProfesional: null,
};

describe('Navbar (roles y entidad)', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      firebaseUser: { uid: 'u1' },
      logout: vi.fn(),
    });
    mockUseMe.mockReturnValue({
      data: meAdmin,
      isLoading: false,
      isFetching: false,
    });
  });

  it('muestra email, rol y tenant desde /v1/me (no nombre genérico stale)', () => {
    renderNavbar();
    expect(screen.getByText('gerencia@vethosia.com')).toBeInTheDocument();
    expect(screen.getByText('Admin Entidad')).toBeInTheDocument();
    expect(screen.getByText('Vethosia Operaciones')).toBeInTheDocument();
    expect(screen.queryByText('Prueba Veterinario Vethosia')).not.toBeInTheDocument();
  });

  it('muestra Veterinario en el header cuando rol=vet', () => {
    mockUseMe.mockReturnValue({
      data: { ...meAdmin, rol: 'vet' },
      isLoading: false,
      isFetching: false,
    });
    renderNavbar();
    expect(screen.getByText('Veterinario')).toBeInTheDocument();
  });

  it('no mezcla perfil si me.uid no coincide con firebaseUser', () => {
    mockUseAuth.mockReturnValue({
      firebaseUser: { uid: 'u2' },
      logout: vi.fn(),
    });
    mockUseMe.mockReturnValue({
      data: meAdmin,
      isLoading: true,
      isFetching: true,
    });
    renderNavbar();
    expect(screen.getByText('Cargando perfil…')).toBeInTheDocument();
    expect(screen.queryByText('gerencia@vethosia.com')).not.toBeInTheDocument();
  });

  it('vet no ve enlace Entidad; admin si', () => {
    mockUseMe.mockReturnValue({
      data: { ...meAdmin, rol: 'vet' },
      isLoading: false,
      isFetching: false,
    });
    renderNavbar();
    expect(screen.queryByRole('link', { name: /entidad/i })).not.toBeInTheDocument();

    mockUseMe.mockReturnValue({
      data: meAdmin,
      isLoading: false,
      isFetching: false,
    });
    renderNavbar();
    expect(screen.getByRole('link', { name: /entidad/i })).toBeInTheDocument();
  });

  it('asistente no ve enlace Entidad', () => {
    mockUseMe.mockReturnValue({
      data: { ...meAdmin, rol: 'asistente' },
      isLoading: false,
      isFetching: false,
    });
    renderNavbar();
    expect(screen.queryByRole('link', { name: /entidad/i })).not.toBeInTheDocument();
  });
});
