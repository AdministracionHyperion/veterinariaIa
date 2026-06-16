import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Paciente } from '../types';

vi.mock('../features/auth/hooks', () => ({
  useAuth: () => ({ user: { uid: 'u1', nombre: 'Vet Test' } }),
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

describe('Dashboard Pacientes Recientes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra foto del paciente cuando paciente.foto existe', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    const img = await screen.findByRole('img', { name: 'انديل' });
    expect(img).toHaveAttribute('src', 'https://example.com/andiel.jpg');
  });
});
