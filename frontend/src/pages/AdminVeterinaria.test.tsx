import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminVeterinaria from './AdminVeterinaria';

const { mockUseMe, mockCrearInvitacionVeterinaria } = vi.hoisted(() => ({
  mockUseMe: vi.fn(),
  mockCrearInvitacionVeterinaria: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('../features/tenant/api', () => ({
  crearInvitacionVeterinaria: mockCrearInvitacionVeterinaria,
}));

vi.mock('../features/metricas/MetricsPanel', () => ({
  MetricsPanel: () => <section aria-label="Metricas de clinica" />,
}));

vi.mock('../features/saas/BusinessOverview', () => ({
  BusinessOverview: () => <section aria-label="Resumen de negocio" />,
}));

function renderAdminVeterinaria() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AdminVeterinaria />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminVeterinaria', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMe.mockReturnValue({
      data: {
        uid: 'adminVet',
        email: 'admin.veterinaria@x.com',
        rol: 'admin',
        role: 'admin_veterinaria',
        orgId: 'orgA',
        veterinariaId: 'vetclin_1',
        entidadId: 'ent_1',
        planOwnerType: 'entidad',
        planOwnerId: 'ent_1',
      },
    });
    mockCrearInvitacionVeterinaria.mockResolvedValue({
      token: 'tok_vet',
      expiraEn: '2026-06-19T00:00:00.000Z',
    });
  });

  it('muestra modulos de veterinaria sin Vista Entidad ni soporte', () => {
    renderAdminVeterinaria();

    expect(screen.getByText('Mi veterinaria')).toBeInTheDocument();
    expect(screen.getByText('Pacientes de la veterinaria')).toBeInTheDocument();
    expect(screen.getByText('Agenda operativa')).toBeInTheDocument();
    expect(screen.getByText('Equipo clinico')).toBeInTheDocument();
    expect(screen.queryByText(/Vista Entidad/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Soporte Plataforma/i)).not.toBeInTheDocument();
  });

  it('invita veterinario usando el scope de su veterinaria', async () => {
    renderAdminVeterinaria();

    fireEvent.change(screen.getByLabelText('Email del veterinario'), {
      target: { value: 'nuevo@clinica.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generar invitacion/i }));

    await waitFor(() => {
      expect(mockCrearInvitacionVeterinaria).toHaveBeenCalledWith({
        email: 'nuevo@clinica.com',
        veterinariaId: 'vetclin_1',
        orgId: 'orgA',
        entidadId: 'ent_1',
        planOwnerType: 'entidad',
        planOwnerId: 'ent_1',
      });
    });
    expect(await screen.findByText(/tok_vet/)).toBeInTheDocument();
  });
});
