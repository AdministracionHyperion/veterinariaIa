import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminEntidad from './AdminEntidad';

const {
  mockUseMe,
  mockCrearInvitacion,
  mockListarSolicitudesTecnicas,
  mockObtenerEntidadBackoffice,
  mockActualizarEntidadBackoffice,
  mockCrearVeterinariaBackoffice,
  mockListarVeterinariasBackoffice,
  mockListarMiembrosBackoffice,
  mockListarConsumosBackoffice,
  mockSetBloqueoMiembroBackoffice,
} = vi.hoisted(() => ({
  mockUseMe: vi.fn(),
  mockCrearInvitacion: vi.fn(),
  mockListarSolicitudesTecnicas: vi.fn(),
  mockObtenerEntidadBackoffice: vi.fn(),
  mockActualizarEntidadBackoffice: vi.fn(),
  mockCrearVeterinariaBackoffice: vi.fn(),
  mockListarVeterinariasBackoffice: vi.fn(),
  mockListarMiembrosBackoffice: vi.fn(),
  mockListarConsumosBackoffice: vi.fn(),
  mockSetBloqueoMiembroBackoffice: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('../features/tenant/api', () => ({
  crearInvitacion: mockCrearInvitacion,
  listarSolicitudesTecnicas: mockListarSolicitudesTecnicas,
}));

vi.mock('../features/backoffice/api', () => ({
  obtenerEntidadBackoffice: mockObtenerEntidadBackoffice,
  actualizarEntidadBackoffice: mockActualizarEntidadBackoffice,
  crearVeterinariaBackoffice: mockCrearVeterinariaBackoffice,
  listarVeterinariasBackoffice: mockListarVeterinariasBackoffice,
  listarMiembrosBackoffice: mockListarMiembrosBackoffice,
  listarConsumosBackoffice: mockListarConsumosBackoffice,
  setBloqueoMiembroBackoffice: mockSetBloqueoMiembroBackoffice,
}));

vi.mock('../features/metricas/MetricsPanel', () => ({
  MetricsPanel: () => <section aria-label="Metricas entidad" />,
}));

vi.mock('../features/saas/BusinessOverview', () => ({
  BusinessOverview: () => <section aria-label="Resumen entidad" />,
}));

function renderAdminEntidad() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AdminEntidad />
    </QueryClientProvider>,
  );
}

describe('AdminEntidad', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMe.mockReturnValue({
      data: {
        uid: 'adminEnt',
        email: 'admin.entidad@x.com',
        rol: 'admin',
        role: 'admin_entidad',
        orgId: 'orgA',
        entidadId: 'ent_1',
      },
    });
    mockObtenerEntidadBackoffice.mockResolvedValue({ id: 'ent_1', nombre: 'Entidad Norte', estado: 'activa' });
    mockActualizarEntidadBackoffice.mockResolvedValue({ id: 'ent_1', nombre: 'Entidad Norte' });
    mockCrearVeterinariaBackoffice.mockResolvedValue({ id: 'vetclin_2', nombre: 'Nueva sede' });
    mockListarVeterinariasBackoffice.mockResolvedValue([
      {
        id: 'vetclin_1',
        nombre: 'Clinica Norte',
        estado: 'activa',
        planOwnerType: 'entidad',
        planOwnerId: 'ent_1',
        accountType: 'veterinaria',
        accountId: 'vetclin_1',
      },
    ]);
    mockListarMiembrosBackoffice.mockResolvedValue([
      {
        id: 'm_vet1',
        uid: 'vet1',
        email: 'vet1@clinica.com',
        rol: 'vet',
        role: 'veterinario',
        bloqueado: false,
      },
    ]);
    mockListarConsumosBackoffice.mockResolvedValue([
      { id: 'vet1_2026-06', scopeId: 'vet1', periodo: '2026-06', usados: 8, limite: 10, bloqueado: false },
    ]);
    mockListarSolicitudesTecnicas.mockResolvedValue([
      {
        id: 'sol1',
        tipo: 'vinculacion_veterinario',
        estado: 'pendiente',
        emailInvitado: 'conflicto@vet.com',
        orgSolicitante: 'orgA',
        rolSolicitado: 'vet',
        creadoPor: 'adminEnt',
        conflicto: 'Usuario con organizacion activa.',
      },
    ]);
    mockCrearInvitacion.mockResolvedValue({ token: 'tok_entidad', expiraEn: '2026-06-19T00:00:00.000Z' });
    mockSetBloqueoMiembroBackoffice.mockResolvedValue({ id: 'm_vet1', uid: 'vet1', bloqueado: true });
  });

  it('muestra backoffice filtrado de la entidad', async () => {
    renderAdminEntidad();

    expect(await screen.findByDisplayValue('Entidad Norte')).toBeInTheDocument();
    expect(await screen.findByText(/Clinica Norte/)).toBeInTheDocument();
    expect(await screen.findByText(/vet1@clinica\.com/)).toBeInTheDocument();
    expect(await screen.findByText(/vet1 - 2026-06/)).toBeInTheDocument();
    expect(await screen.findByText('conflicto@vet.com')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /bloquear/i }));
    await waitFor(() => {
      expect(mockSetBloqueoMiembroBackoffice).toHaveBeenCalledWith('m_vet1', true);
    });
  });

  it('invita veterinario desde el scope de la entidad', async () => {
    renderAdminEntidad();

    fireEvent.change(screen.getByLabelText('Email del veterinario'), {
      target: { value: 'nuevo@clinica.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generar invitacion/i }));

    await waitFor(() => {
      expect(mockCrearInvitacion).toHaveBeenCalledWith('orgA', 'nuevo@clinica.com', 'vet');
    });
    expect(await screen.findByText(/tok_entidad/)).toBeInTheDocument();
  });
});
