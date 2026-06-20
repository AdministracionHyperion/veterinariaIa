import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Paciente } from '../types';

const {
  mockAuthUser,
  mockUseMe,
  mockMiSuscripcion,
  mockObtenerConsumo,
  mockObtenerMetricas,
  mockFetchTodasConsultas,
} = vi.hoisted(() => ({
  mockAuthUser: { uid: 'u1', nombre: 'Vet Test' },
  mockUseMe: vi.fn(),
  mockMiSuscripcion: vi.fn(),
  mockObtenerConsumo: vi.fn(),
  mockObtenerMetricas: vi.fn(),
  mockFetchTodasConsultas: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: mockAuthUser }),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

const mockPacientes: Paciente[] = [
  {
    id: 'p1',
    nombre: 'انديل',
    especie: 'perro',
    sexo: 'macho',
    estadoReproductivo: 'entero',
    propietario: { nombre: 'Dueño', telefono: '300' },
    veterinarioId: 'u1',
    creadoEn: new Date(),
    foto: 'https://example.com/andiel.jpg',
  },
];

vi.mock('../hooks/usePacientes', () => ({
  usePacientes: () => ({
    pacientes: mockPacientes,
    loading: false,
  }),
}));

vi.mock('../hooks/useConsultas', () => ({
  useConsultas: () => ({
    fetchTodasConsultas: mockFetchTodasConsultas,
  }),
}));

vi.mock('../features/citas/api', () => ({
  listarCitas: vi.fn().mockResolvedValue([]),
  listarCitasProximas2h: vi.fn().mockResolvedValue([]),
}));

vi.mock('../features/saas/api', () => ({
  miSuscripcion: mockMiSuscripcion,
}));

vi.mock('../features/metricas/api', () => ({
  obtenerConsumo: mockObtenerConsumo,
  obtenerMetricas: mockObtenerMetricas,
}));

import Dashboard from './Dashboard';

function renderDashboard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Dashboard Pacientes Recientes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchTodasConsultas.mockResolvedValue([]);
    mockMiSuscripcion.mockResolvedValue({
      suscripcion: { id: 'sub1', planId: 'plan-pro', estado: 'activa', ciclo: 'mensual' },
      asientos: { usados: 1, max: 3 },
    });
    mockObtenerConsumo.mockResolvedValue({
      periodo: '2026-06',
      usados: 4,
      limite: 10,
      restante: 6,
      porcentaje: 40,
      alcanzo80: false,
      bloqueado: false,
    });
    mockObtenerMetricas.mockResolvedValue({
      alcance: 'individual',
      periodo: { consumo: '2026-06' },
      pacientes: 1,
      pacientesAtendidos: 1,
      consultas: 2,
      consultasAprobadas: 1,
      soapGenerados: 2,
      soapUsados: 4,
      soapLimite: 10,
      soapRestante: 6,
      soapPorcentaje: 40,
      tiempoAhorradoMinutos: 24,
      citas: 0,
      citasProgramadas: 0,
      citasRealizadas: 0,
      citasNoAsistio: 0,
      citasCanceladas: 0,
      vacunas: 0,
      vacunasAlDia: 0,
      vacunasProximas: 0,
      vacunasVencidas: 0,
      cumplimientoVacunacion: 100,
      topDiagnosticos: [{ nombre: 'Otitis', total: 1 }],
      distribucionEspecies: [{ clave: 'perro', total: 1 }],
      consumoIaPorVeterinario: [],
      consolidadoVeterinarias: [],
    });
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'vet' },
      isLoading: false,
      isFetching: false,
    });
  });

  it('muestra foto del paciente cuando paciente.foto existe', async () => {
    renderDashboard();

    const img = await screen.findByRole('img', { name: 'انديل' });
    expect(img).toHaveAttribute('src', 'https://example.com/andiel.jpg');
  });

  it('muestra widgets de metricas operativas del backend', async () => {
    renderDashboard();

    expect(await screen.findByText('SOAP usados vs limite')).toBeInTheDocument();
    expect(screen.getByText('4/10')).toBeInTheDocument();
    expect(screen.getByText('Otitis')).toBeInTheDocument();
    expect(screen.getByText('perro: 1')).toBeInTheDocument();
  });

  it('admin_entidad ve gestion agregada sin KPIs clinicos ni acciones criticas', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'admin_entidad' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Módulos disponibles')).toBeInTheDocument();
    expect(screen.queryByText(/^Hola, Dr\./i)).not.toBeInTheDocument();
    expect(screen.getByText(/Gestiona veterinarias, equipo, consumo/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ir al panel de la entidad/i })).toBeInTheDocument();
    expect(screen.getByText(/^Vista entidad$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Sedes$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Suscripcion$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Cobertura territorial$/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Configuracion pendiente/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Crear consulta desde paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/crear consulta desde paciente/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nuevo paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Total Pacientes')).not.toBeInTheDocument();
    expect(screen.queryByText('SOAP usados vs limite')).not.toBeInTheDocument();
    expect(mockFetchTodasConsultas).not.toHaveBeenCalled();
  });

  it('admin_veterinaria ve gestion de sede y flujo clinico propio', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'admin_veterinaria', veterinariaId: 'vet1' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Módulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Veterinarias$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Crear consulta desde paciente$/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Nuevo paciente$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Vista entidad$/i)).not.toBeInTheDocument();
    expect(screen.getByText('Total Pacientes')).toBeInTheDocument();
  });

  it('veterinario vinculado no ve bloque administrativo de plan ni suscripcion', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'vet', orgId: 'iVQURlMlESO5af6hbQ8I' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Módulos disponibles')).toBeInTheDocument();
    expect(screen.getAllByText(/^Pacientes$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Suscripcion$/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resumen de negocio' })).not.toBeInTheDocument();
    expect(screen.queryByText('Plan, consumo y estado')).not.toBeInTheDocument();
  });

  it('veterinario independiente conserva modulo de suscripcion propia', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'vet', orgId: null },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Módulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Suscripcion$/i)).toBeInTheDocument();
  });

  it('superadmin ve soporte plataforma sin KPIs clinicos', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'superadmin' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Módulos disponibles')).toBeInTheDocument();
    expect(screen.queryByText(/^Hola, Dr\./i)).not.toBeInTheDocument();
    expect(screen.getByText(/Soporte y operaciones globales/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ir a soporte plataforma/i })).toBeInTheDocument();
    expect(screen.getByText(/^Soporte plataforma$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Planes$/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Gestion centralizada/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Vista entidad$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Crear consulta desde paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nuevo paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Total Pacientes')).not.toBeInTheDocument();
    expect(mockFetchTodasConsultas).not.toHaveBeenCalled();
  });

  it('R123: asistente legacy no ve modulos ni KPIs clinicos', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'asistente' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText(/Centro operativo · Rol legacy/i)).toBeInTheDocument();
    expect(screen.queryByText('Módulos disponibles')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resumen de negocio' })).not.toBeInTheDocument();
    expect(screen.queryByText(/^Pacientes$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Agenda$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nuevo paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Crear consulta desde paciente$/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/crear consulta desde paciente/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Suscripcion$/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Total Pacientes')).not.toBeInTheDocument();
    expect(mockFetchTodasConsultas).not.toHaveBeenCalled();
  });
});
