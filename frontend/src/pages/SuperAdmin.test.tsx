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
  mockCrearEntidadBackoffice,
  mockActualizarEntidadGlobalBackoffice,
  mockListarVeterinariasBackoffice,
  mockCrearVeterinariaBackoffice,
  mockActualizarVeterinariaBackoffice,
  mockListarMiembrosBackoffice,
  mockSetBloqueoMiembroBackoffice,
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
  mockCrearEntidadBackoffice: vi.fn(),
  mockActualizarEntidadGlobalBackoffice: vi.fn(),
  mockListarVeterinariasBackoffice: vi.fn(),
  mockCrearVeterinariaBackoffice: vi.fn(),
  mockActualizarVeterinariaBackoffice: vi.fn(),
  mockListarMiembrosBackoffice: vi.fn(),
  mockSetBloqueoMiembroBackoffice: vi.fn(),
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
  crearEntidadBackoffice: mockCrearEntidadBackoffice,
  actualizarEntidadGlobalBackoffice: mockActualizarEntidadGlobalBackoffice,
  listarVeterinariasBackoffice: mockListarVeterinariasBackoffice,
  crearVeterinariaBackoffice: mockCrearVeterinariaBackoffice,
  actualizarVeterinariaBackoffice: mockActualizarVeterinariaBackoffice,
  listarMiembrosBackoffice: mockListarMiembrosBackoffice,
  setBloqueoMiembroBackoffice: mockSetBloqueoMiembroBackoffice,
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
    mockUseMe.mockReturnValue({ data: { uid: 'super1', rol: 'superadmin', membershipId: 'm_root' } });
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
    mockListarEntidadesBackoffice.mockResolvedValue([
      {
        id: 'ent_1',
        nombre: 'Entidad Norte',
        tipo: 'cadena',
        ciudad: 'Bogota',
        estado: 'activa',
      },
    ]);
    mockCrearEntidadBackoffice.mockResolvedValue({
      id: 'ent_2',
      nombre: 'Entidad Global',
      tipo: 'ong',
      estado: 'activa',
    });
    mockActualizarEntidadGlobalBackoffice.mockResolvedValue({
      id: 'ent_1',
      nombre: 'Entidad Norte Editada',
      tipo: 'ong',
      ciudad: 'Medellin',
      estado: 'inactiva',
    });
    mockListarVeterinariasBackoffice.mockResolvedValue([
      {
        id: 'vetclin_1',
        nombre: 'Clinica Norte',
        ciudad: 'Bogota',
        estado: 'activa',
        entidadId: 'ent_1',
        planOwnerType: 'entidad',
        planOwnerId: 'ent_1',
        accountType: 'veterinaria',
        accountId: 'vetclin_1',
      },
    ]);
    mockActualizarVeterinariaBackoffice.mockResolvedValue({
      id: 'vetclin_1',
      nombre: 'Clinica Norte 24h',
      ciudad: 'Cali',
      estado: 'inactiva',
      entidadId: 'ent_1',
      planOwnerType: 'entidad',
      planOwnerId: 'ent_1',
      accountType: 'veterinaria',
      accountId: 'vetclin_1',
    });
    mockCrearVeterinariaBackoffice.mockResolvedValue({
      id: 'vetclin_2',
      nombre: 'Sede Global',
      ciudad: 'Cali',
      estado: 'activa',
      entidadId: 'ent_1',
      planOwnerType: 'entidad',
      planOwnerId: 'ent_1',
      accountType: 'veterinaria',
      accountId: 'vetclin_2',
    });
    mockListarMiembrosBackoffice.mockResolvedValue([
      {
        id: 'm_root',
        uid: 'super1',
        email: 'root@vetia.test',
        rol: 'superadmin',
        role: 'superadmin',
        bloqueado: false,
      },
      {
        id: 'm_vet1',
        uid: 'vet1',
        email: 'vet1@clinica.com',
        rol: 'vet',
        role: 'veterinario',
        accountType: 'veterinaria',
        accountId: 'vetclin_1',
        entidadId: 'ent_1',
        veterinariaId: 'vetclin_1',
        planOwnerId: 'ent_1',
        bloqueado: false,
      },
    ]);
    mockSetBloqueoMiembroBackoffice.mockResolvedValue({ id: 'm_vet1', uid: 'vet1', bloqueado: true });
    mockListarConsumosBackoffice.mockResolvedValue([
      {
        id: 'vet1_2026-06',
        scopeId: 'vet1',
        entidadId: 'ent_1',
        veterinariaId: 'vetclin_1',
        periodo: '2026-06',
        usados: 8,
        limite: 10,
        bloqueado: false,
      },
    ]);
    mockListarSuscripcionesBackoffice.mockResolvedValue([
      { id: 'sub1', planOwnerType: 'entidad', planOwnerId: 'ent_1', planId: 'plan_pro', estado: 'activa' },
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

  it('muestra backoffice global de entidades, sedes, usuarios, consumo, suscripciones y auditoria', async () => {
    renderSuperAdmin();

    expect((await screen.findAllByText('Entidad Norte')).length).toBeGreaterThan(0);
    expect(await screen.findByText('Clinica Norte')).toBeInTheDocument();
    expect(await screen.findByText('vet1@clinica.com')).toBeInTheDocument();
    expect(await screen.findByText(/vet1 - 2026-06/)).toBeInTheDocument();
    expect(await screen.findByText(/Plan plan_pro/i)).toBeInTheDocument();
    expect(await screen.findByText(/miembro\.desactivar/)).toBeInTheDocument();
    expect(mockListarEntidadesBackoffice).toHaveBeenCalled();
    expect(mockListarVeterinariasBackoffice).toHaveBeenCalled();
    expect(mockListarMiembrosBackoffice).toHaveBeenCalled();
    expect(mockListarAuditoriaBackoffice).toHaveBeenCalled();
  });

  it('renderiza formularios globales y muestra validaciones controladas', async () => {
    renderSuperAdmin();

    expect(await screen.findByRole('heading', { name: /gestion global/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /crear entidad global/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /crear sede global/i })).toBeInTheDocument();
    expect(screen.getByText(/completa nombre de entidad/i)).toBeInTheDocument();
    expect(screen.getByText(/selecciona entidad objetivo/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^crear entidad$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^crear sede$/i })).toBeDisabled();
  });

  it('crea entidad global y sede global con payload seguro', async () => {
    renderSuperAdmin();

    fireEvent.change(await screen.findByLabelText(/nombre entidad global/i), {
      target: { value: 'Entidad Global' },
    });
    fireEvent.change(screen.getByLabelText(/tipo entidad global/i), {
      target: { value: 'ong' },
    });
    fireEvent.change(screen.getByLabelText(/ciudad entidad global/i), {
      target: { value: 'Cali' },
    });
    fireEvent.change(screen.getByLabelText(/correo entidad global/i), {
      target: { value: 'global@entidad.test' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^crear entidad$/i }));

    await waitFor(() => {
      expect(mockCrearEntidadBackoffice).toHaveBeenCalledWith({
        nombre: 'Entidad Global',
        tipo: 'ong',
        direccion: undefined,
        ciudad: 'Cali',
        pais: undefined,
        telefono: undefined,
        emailContacto: 'global@entidad.test',
        logoUrl: undefined,
        estado: 'activa',
      });
    });

    fireEvent.change(screen.getByLabelText(/entidad objetivo sede/i), {
      target: { value: 'ent_1' },
    });
    fireEvent.change(screen.getByLabelText(/nombre sede global/i), {
      target: { value: 'Sede Global' },
    });
    fireEvent.change(screen.getByLabelText(/ciudad sede global/i), {
      target: { value: 'Cali' },
    });
    fireEvent.change(screen.getByLabelText(/correo sede global/i), {
      target: { value: 'sede@entidad.test' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^crear sede$/i }));

    await waitFor(() => {
      expect(mockCrearVeterinariaBackoffice).toHaveBeenCalledWith({
        entidadId: 'ent_1',
        nombre: 'Sede Global',
        ciudad: 'Cali',
        pais: undefined,
        emailContacto: 'sede@entidad.test',
        planOwnerType: 'entidad',
      });
    });
  });

  it('edita una entidad existente usando endpoint global por entidadId', async () => {
    renderSuperAdmin();

    fireEvent.click(await screen.findByRole('button', { name: /editar entidad entidad norte/i }));
    fireEvent.change(screen.getByLabelText(/nombre entidad entidad norte/i), {
      target: { value: 'Entidad Norte Editada' },
    });
    fireEvent.change(screen.getByLabelText(/tipo entidad entidad norte/i), {
      target: { value: 'ong' },
    });
    fireEvent.change(screen.getByLabelText(/ciudad entidad entidad norte/i), {
      target: { value: 'Medellin' },
    });
    fireEvent.change(screen.getByLabelText(/estado entidad entidad norte/i), {
      target: { value: 'inactiva' },
    });
    fireEvent.click(screen.getByRole('button', { name: /guardar entidad entidad norte/i }));

    await waitFor(() => {
      expect(mockActualizarEntidadGlobalBackoffice).toHaveBeenCalledWith('ent_1', {
        nombre: 'Entidad Norte Editada',
        tipo: 'ong',
        direccion: undefined,
        ciudad: 'Medellin',
        pais: undefined,
        telefono: undefined,
        emailContacto: undefined,
        logoUrl: undefined,
        estado: 'inactiva',
      });
    });
  });

  it('edita una sede existente usando el endpoint backoffice seguro', async () => {
    renderSuperAdmin();

    fireEvent.click(await screen.findByRole('button', { name: /editar sede clinica norte/i }));
    fireEvent.change(screen.getByLabelText(/nombre sede clinica norte/i), {
      target: { value: 'Clinica Norte 24h' },
    });
    fireEvent.change(screen.getByLabelText(/ciudad sede clinica norte/i), {
      target: { value: 'Cali' },
    });
    fireEvent.change(screen.getByLabelText(/estado sede clinica norte/i), {
      target: { value: 'inactiva' },
    });
    fireEvent.click(screen.getByRole('button', { name: /guardar sede clinica norte/i }));

    await waitFor(() => {
      expect(mockActualizarVeterinariaBackoffice).toHaveBeenCalledWith('vetclin_1', {
        nombre: 'Clinica Norte 24h',
        ciudad: 'Cali',
        estado: 'inactiva',
      });
    });
  });

  it('bloquea usuarios globales pero no permite desactivar la cuenta actual', async () => {
    renderSuperAdmin();

    expect(await screen.findByRole('button', { name: /cuenta actual sin accion/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /desactivar usuario vet1@clinica\.com/i }));

    await waitFor(() => {
      expect(mockSetBloqueoMiembroBackoffice).toHaveBeenCalledWith('m_vet1', true);
    });
  });

  it('no expone enlaces tenant como panel principal de superadmin', async () => {
    renderSuperAdmin();

    expect(await screen.findByText('Super Admin')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /vista entidad/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /veterinarias/i })).not.toBeInTheDocument();
  });
});
