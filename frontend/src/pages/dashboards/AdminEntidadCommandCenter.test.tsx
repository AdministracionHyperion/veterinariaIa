import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminEntidadCommandCenter from './AdminEntidadCommandCenter';

vi.mock('../../features/metricas/api', () => ({
  obtenerMetricas: vi.fn().mockResolvedValue({
    alcance: 'entidad',
    pacientes: 10,
    consultas: 14,
    consultasAprobadas: 9,
    soapUsados: 12,
    soapLimite: 100,
    citas: 5,
    vacunas: 6,
    vacunasProximas: 2,
    vacunasVencidas: 1,
    cumplimientoVacunacion: 80,
    topDiagnosticos: [],
    consolidadoVeterinarias: [
      { veterinariaId: 'vetA', pacientes: 6, consultas: 8, soapGenerados: 7, vacunasVencidas: 1, citasProgramadas: 2 },
    ],
    consumoIaPorVeterinario: [
      { veterinarioId: 'vet1', usados: 4, limite: 20, porcentaje: 20, bloqueado: false },
    ],
  }),
  obtenerConsumo: vi.fn().mockResolvedValue({
    periodo: '2026-06',
    usados: 12,
    limite: 100,
    restante: 88,
    porcentaje: 12,
    alcanzo80: false,
    bloqueado: false,
  }),
}));

vi.mock('../../features/saas/api', () => ({
  miSuscripcion: vi.fn().mockResolvedValue({
    suscripcion: { id: 'sub1', planId: 'plan-entidad', estado: 'activa', ciclo: 'mensual' },
    asientos: { usados: 4, max: 20 },
  }),
}));

function renderCenter() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AdminEntidadCommandCenter
          me={{ uid: 'adminEnt', role: 'admin_entidad', rol: 'admin', entidadId: 'entA' } as never}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminEntidadCommandCenter', () => {
  it('muestra rutas principales sin duplicar submodulos internos de entidad', async () => {
    renderCenter();

    expect(await screen.findByTestId('admin-entidad-command-center')).toBeInTheDocument();
    const hero = screen.getByText(/Consola para entidades/i).closest('section');
    expect(hero).toBeTruthy();
    expect(hero).toHaveClass('command-hero');
    expect(hero).not.toHaveClass('premium-card');
    expect(screen.getByRole('heading', { name: /Operaci[oó]n multi-sede, consumo y brigadas/i })).toBeInTheDocument();
    expect(screen.getByText(/M[oó]dulos del rol/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Vista entidad$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^M[eé]tricas$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Brigadas$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Suscripci[oó]n$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Veterinarios por sede$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Freelancers$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cobertura territorial/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Soporte plataforma/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Nueva consulta/i)).not.toBeInTheDocument();
  });
});
