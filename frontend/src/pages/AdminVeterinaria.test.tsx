import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminVeterinaria from './AdminVeterinaria';

const {
  mockUseMe,
  mockCrearInvitacionVeterinaria,
  mockListarSolicitudesTecnicas,
  mockObtenerVeterinariaBackoffice,
  mockActualizarVeterinariaBackoffice,
  mockListarMiembrosBackoffice,
  mockListarConsumosBackoffice,
  mockSetBloqueoMiembroBackoffice,
} = vi.hoisted(() => ({
  mockUseMe: vi.fn(),
  mockCrearInvitacionVeterinaria: vi.fn(),
  mockListarSolicitudesTecnicas: vi.fn(),
  mockObtenerVeterinariaBackoffice: vi.fn(),
  mockActualizarVeterinariaBackoffice: vi.fn(),
  mockListarMiembrosBackoffice: vi.fn(),
  mockListarConsumosBackoffice: vi.fn(),
  mockSetBloqueoMiembroBackoffice: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('../features/tenant/api', () => ({
  crearInvitacionVeterinaria: mockCrearInvitacionVeterinaria,
  listarSolicitudesTecnicas: mockListarSolicitudesTecnicas,
}));

vi.mock('../features/backoffice/api', () => ({
  obtenerVeterinariaBackoffice: mockObtenerVeterinariaBackoffice,
  actualizarVeterinariaBackoffice: mockActualizarVeterinariaBackoffice,
  listarMiembrosBackoffice: mockListarMiembrosBackoffice,
  listarConsumosBackoffice: mockListarConsumosBackoffice,
  setBloqueoMiembroBackoffice: mockSetBloqueoMiembroBackoffice,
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
    mockListarSolicitudesTecnicas.mockResolvedValue([]);
    mockObtenerVeterinariaBackoffice.mockResolvedValue({
      id: 'vetclin_1',
      nombre: 'Clinica Norte',
      estado: 'activa',
      planOwnerType: 'entidad',
      planOwnerId: 'ent_1',
      accountType: 'veterinaria',
      accountId: 'vetclin_1',
    });
    mockActualizarVeterinariaBackoffice.mockResolvedValue({ id: 'vetclin_1', nombre: 'Clinica Norte' });
    mockListarMiembrosBackoffice.mockResolvedValue([
      {
        id: 'm_vet1',
        uid: 'vet1',
        email: 'vet1@clinica.com',
        rol: 'vet',
        role: 'veterinario',
        veterinariaId: 'vetclin_1',
        bloqueado: false,
      },
    ]);
    mockListarConsumosBackoffice.mockResolvedValue([
      {
        id: 'vet_vet1_2026-06',
        scopeId: 'vet_vet1',
        veterinarioId: 'vet1',
        periodo: '2026-06',
        usados: 4,
        limite: 10,
        bloqueado: false,
      },
    ]);
    mockSetBloqueoMiembroBackoffice.mockResolvedValue({ id: 'm_vet1', uid: 'vet1', bloqueado: true });
  });

  it('muestra modulos de veterinaria sin Vista Entidad ni soporte', () => {
    renderAdminVeterinaria();

    expect(screen.getByText('Mi veterinaria')).toBeInTheDocument();
    expect(screen.getByText('Pacientes de la veterinaria')).toBeInTheDocument();
    expect(screen.getByText('Agenda operativa')).toBeInTheDocument();
    expect(screen.getAllByText('Equipo clinico').length).toBeGreaterThan(0);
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

  it('muestra datos, miembros y consumo filtrados de la clinica', async () => {
    renderAdminVeterinaria();

    expect(await screen.findByDisplayValue('Clinica Norte')).toBeInTheDocument();
    expect(await screen.findByText(/vet1@clinica\.com/)).toBeInTheDocument();
    expect(await screen.findByText(/vet1 - 2026-06/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /desactivar/i }));
    await waitFor(() => {
      expect(mockSetBloqueoMiembroBackoffice).toHaveBeenCalledWith('m_vet1', true);
    });
  });
});
