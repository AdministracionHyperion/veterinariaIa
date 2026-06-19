import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SuperAdmin from './SuperAdmin';

const {
  mockUseMe,
  mockListarPlanes,
  mockCrearPlan,
  mockListarPagos,
  mockListarSolicitudesTecnicas,
  mockAprobarSolicitudTecnica,
  mockRechazarSolicitudTecnica,
  mockListarEntidadesBackoffice,
  mockListarVeterinariasBackoffice,
  mockListarVeterinariosBackoffice,
  mockListarConsumosBackoffice,
  mockListarSuscripcionesBackoffice,
  mockListarAuditoriaBackoffice,
} = vi.hoisted(() => ({
  mockUseMe: vi.fn(),
  mockListarPlanes: vi.fn(),
  mockCrearPlan: vi.fn(),
  mockListarPagos: vi.fn(),
  mockListarSolicitudesTecnicas: vi.fn(),
  mockAprobarSolicitudTecnica: vi.fn(),
  mockRechazarSolicitudTecnica: vi.fn(),
  mockListarEntidadesBackoffice: vi.fn(),
  mockListarVeterinariasBackoffice: vi.fn(),
  mockListarVeterinariosBackoffice: vi.fn(),
  mockListarConsumosBackoffice: vi.fn(),
  mockListarSuscripcionesBackoffice: vi.fn(),
  mockListarAuditoriaBackoffice: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('../features/saas/api', () => ({
  listarPlanes: mockListarPlanes,
  crearPlan: mockCrearPlan,
  listarPagos: mockListarPagos,
}));

vi.mock('../features/tenant/api', () => ({
  listarSolicitudesTecnicas: mockListarSolicitudesTecnicas,
  aprobarSolicitudTecnica: mockAprobarSolicitudTecnica,
  rechazarSolicitudTecnica: mockRechazarSolicitudTecnica,
}));

vi.mock('../features/backoffice/api', () => ({
  listarEntidadesBackoffice: mockListarEntidadesBackoffice,
  listarVeterinariasBackoffice: mockListarVeterinariasBackoffice,
  listarVeterinariosBackoffice: mockListarVeterinariosBackoffice,
  listarConsumosBackoffice: mockListarConsumosBackoffice,
  listarSuscripcionesBackoffice: mockListarSuscripcionesBackoffice,
  listarAuditoriaBackoffice: mockListarAuditoriaBackoffice,
}));

vi.mock('../features/metricas/MetricsPanel', () => ({
  MetricsPanel: () => <section aria-label="Metricas globales" />,
}));

vi.mock('../features/saas/BillingSummary', () => ({
  BillingSummary: () => <section aria-label="Pagos recientes" />,
}));

function renderSuperAdmin() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <SuperAdmin />
    </QueryClientProvider>,
  );
}

describe('SuperAdmin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMe.mockReturnValue({ data: { uid: 'super1', rol: 'superadmin' } });
    mockListarPlanes.mockResolvedValue([]);
    mockListarPagos.mockResolvedValue([]);
    mockListarSolicitudesTecnicas.mockResolvedValue([
      {
        id: 'sol1',
        tipo: 'vinculacion_veterinario',
        estado: 'pendiente',
        emailInvitado: 'vet@x.com',
        orgSolicitante: 'orgA',
        rolSolicitado: 'vet',
        creadoPor: 'adminA',
        conflicto: 'El usuario ya pertenece a una organizacion.',
      },
    ]);
    mockAprobarSolicitudTecnica.mockResolvedValue({ id: 'sol1', estado: 'aprobada' });
    mockRechazarSolicitudTecnica.mockResolvedValue({ id: 'sol1', estado: 'rechazada' });
    mockListarEntidadesBackoffice.mockResolvedValue([{ id: 'ent_1', nombre: 'Entidad Norte', estado: 'activa' }]);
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
    mockListarVeterinariosBackoffice.mockResolvedValue([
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
    mockListarSuscripcionesBackoffice.mockResolvedValue([
      { id: 'sub1', planOwnerId: 'ent_1', estado: 'activa' },
    ]);
    mockListarAuditoriaBackoffice.mockResolvedValue([
      { id: 'log1', accion: 'miembro.desactivar', actorUid: 'root', orgId: 'orgA' },
    ]);
  });

  it('permite aprobar solicitudes tecnicas pendientes', async () => {
    renderSuperAdmin();

    expect(await screen.findByText('vet@x.com')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /aprobar vinculacion/i }));

    await waitFor(() => {
      expect(mockAprobarSolicitudTecnica).toHaveBeenCalledWith(
        'sol1',
        'Vinculacion aprobada por Area Tecnica.',
      );
    });
  });

  it('muestra backoffice global de entidades, veterinarias, veterinarios y consumo', async () => {
    renderSuperAdmin();

    expect(await screen.findByText('Entidad Norte')).toBeInTheDocument();
    expect(await screen.findByText('Clinica Norte')).toBeInTheDocument();
    expect(await screen.findByText('vet1@clinica.com')).toBeInTheDocument();
    expect(await screen.findByText(/vet1 - 2026-06/)).toBeInTheDocument();
    expect(await screen.findByText(/miembro\.desactivar/)).toBeInTheDocument();
    expect(mockListarEntidadesBackoffice).toHaveBeenCalled();
    expect(mockListarVeterinariasBackoffice).toHaveBeenCalled();
    expect(mockListarVeterinariosBackoffice).toHaveBeenCalled();
    expect(mockListarAuditoriaBackoffice).toHaveBeenCalled();
  });
});
