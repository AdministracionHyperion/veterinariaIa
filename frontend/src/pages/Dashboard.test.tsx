import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Paciente } from '../types';

vi.mock('../features/auth/hooks', () => ({
  useAuth: () => ({ user: { uid: 'u1', nombre: 'Vet Test' } }),
}));

const mockUseMe = vi.fn();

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
    fetchTodasConsultas: vi.fn().mockResolvedValue([]),
  }),
}));

vi.mock('../features/citas/api', () => ({
  listarCitas: vi.fn().mockResolvedValue([]),
}));

import Dashboard from './Dashboard';

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
}

describe('Dashboard Pacientes Recientes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('admin_entidad ve gestion agregada sin acciones clinicas criticas', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'admin_entidad' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Modulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Vista entidad$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Veterinarias$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Suscripcion$/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Nueva consulta$/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/nueva consulta/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nuevo paciente$/i)).not.toBeInTheDocument();
  });

  it('admin_veterinaria ve gestion de sede y flujo clinico propio', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'admin_veterinaria' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Modulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Veterinarias$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Nueva consulta$/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Nuevo paciente$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Vista entidad$/i)).not.toBeInTheDocument();
  });

  it('superadmin ve soporte plataforma sin acciones clinicas directas', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'superadmin' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Modulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Soporte plataforma$/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Vista entidad$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nueva consulta$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Nuevo paciente$/i)).not.toBeInTheDocument();
  });

  it('asistente no ve nueva consulta ni suscripcion', async () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'u1', rol: 'asistente' },
      isLoading: false,
      isFetching: false,
    });

    renderDashboard();

    expect(await screen.findByText('Modulos disponibles')).toBeInTheDocument();
    expect(screen.getByText(/^Pacientes$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Agenda$/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Nuevo paciente$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Nueva consulta$/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/nueva consulta/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Suscripcion$/i)).not.toBeInTheDocument();
  });
});
