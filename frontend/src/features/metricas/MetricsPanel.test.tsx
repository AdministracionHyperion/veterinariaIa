import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MetricsPanel from './MetricsPanel';

vi.mock('./api', () => ({
  obtenerMetricas: vi.fn().mockResolvedValue({
    alcance: 'entidad',
    periodo: { consumo: '2026-06' },
    pacientes: 6,
    pacientesAtendidos: 4,
    consultas: 8,
    consultasAprobadas: 6,
    soapGenerados: 7,
    soapUsados: 4,
    soapLimite: 10,
    soapPorcentaje: 40,
    tiempoAhorradoMinutos: 120,
    citas: 3,
    citasProgramadas: 2,
    citasRealizadas: 1,
    citasNoAsistio: 0,
    vacunas: 5,
    vacunasProximas: 2,
    vacunasVencidas: 1,
    cumplimientoVacunacion: 80,
    topDiagnosticos: [{ nombre: 'Otitis', total: 3 }],
    distribucionEspecies: [{ clave: 'canino', total: 4 }],
    consumoIaPorVeterinario: [
      { veterinarioId: 'vet1', usados: 2, limite: 10, porcentaje: 20, bloqueado: false },
    ],
    consolidadoVeterinarias: [
      { veterinariaId: 'vetA', pacientes: 5, consultas: 8, soapGenerados: 7, vacunasVencidas: 1, citasProgramadas: 2 },
    ],
  }),
  obtenerConsumo: vi.fn().mockResolvedValue({
    periodo: '2026-06',
    usados: 4,
    limite: 10,
    restante: 6,
    porcentaje: 40,
    alcanzo80: false,
    bloqueado: false,
  }),
}));

function renderPanel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MetricsPanel rol="admin_entidad" />
    </QueryClientProvider>,
  );
}

describe('MetricsPanel', () => {
  it('renderiza métricas operativas y consumo real', async () => {
    renderPanel();

    expect(await screen.findByText(/Rendimiento operativo/i)).toBeInTheDocument();
    expect(screen.getByText('Pacientes')).toBeInTheDocument();
    expect(screen.getByText('Consultas')).toBeInTheDocument();
    expect(screen.getByText('Consumo de IA del periodo')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /uso de ia/i })).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByText('Otitis')).toBeInTheDocument();
    expect(screen.getByText('canino')).toBeInTheDocument();
  });
});
