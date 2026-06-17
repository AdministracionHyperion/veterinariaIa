import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Suscripcion from './Suscripcion';

const { mockMiSuscripcion, mockListarPlanes, mockCrearCheckout, mockEstadoCuentaPagos, mockObtenerConsumo } = vi.hoisted(() => ({
  mockMiSuscripcion: vi.fn(),
  mockListarPlanes: vi.fn(),
  mockCrearCheckout: vi.fn(),
  mockEstadoCuentaPagos: vi.fn(),
  mockObtenerConsumo: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => ({ data: { uid: 'u1', rol: 'admin_entidad' } }),
}));

vi.mock('../features/saas/api', () => ({
  miSuscripcion: mockMiSuscripcion,
  listarPlanes: mockListarPlanes,
  crearCheckout: mockCrearCheckout,
  estadoCuentaPagos: mockEstadoCuentaPagos,
}));

vi.mock('../features/metricas/api', () => ({
  obtenerConsumo: mockObtenerConsumo,
}));

function renderSuscripcion() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Suscripcion />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Suscripcion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMiSuscripcion.mockResolvedValue({
      suscripcion: {
        id: 'sub1',
        planId: 'plan-pro',
        estado: 'activa',
        ciclo: 'mensual',
        vigenteHasta: '2026-07-01T00:00:00.000Z',
      },
      asientos: { usados: 2, max: 5 },
    });
    mockListarPlanes.mockResolvedValue([
      {
        id: 'plan-plus',
        nombre: 'Plan Plus',
        precioMensualCOP: 99000,
        precioAnualCOP: 999000,
        asientosMax: 5,
        limiteHistoriasMes: 100,
        historiasGratisTrial: 10,
        tipo: 'ambos',
        activo: true,
      },
    ]);
    mockObtenerConsumo.mockResolvedValue({
      periodo: '2026-06',
      usados: 65,
      limite: 100,
      restante: 35,
      porcentaje: 65,
      alcanzo80: false,
      bloqueado: false,
    });
    mockEstadoCuentaPagos.mockResolvedValue({
      cartera: { estado: 'al_dia', diasVencido: 0, requierePago: false },
      recibos: [],
    });
    mockCrearCheckout.mockResolvedValue({
      reference: 'ref-safe',
      amountInCents: 99900000,
      currency: 'COP',
      publicKey: 'pk',
      signature: 'sig',
      planId: 'plan-plus',
      subscriptionId: 'sub1',
    });
  });

  it('muestra plan, consumo y estado vacio de recibos sin datos falsos', async () => {
    renderSuscripcion();

    expect(await screen.findByText('plan-pro')).toBeInTheDocument();
    expect(screen.getAllByText('Al dia').length).toBeGreaterThan(0);
    expect(screen.getByRole('progressbar', { name: /uso del plan/i })).toHaveAttribute('aria-valuenow', '65');
    expect(screen.getByText('Sin recibos recientes')).toBeInTheDocument();
  });

  it('inicia checkout enviando solo planId y ciclo', async () => {
    renderSuscripcion();

    fireEvent.change(await screen.findByLabelText('Plan'), { target: { value: 'plan-plus' } });
    fireEvent.change(screen.getByLabelText('Ciclo de facturacion'), { target: { value: 'anual' } });
    fireEvent.click(screen.getByRole('button', { name: /iniciar pago con wompi/i }));

    await waitFor(() => {
      expect(mockCrearCheckout).toHaveBeenCalledWith({ planId: 'plan-plus', ciclo: 'anual' });
    });
    expect(mockCrearCheckout.mock.calls[0][0]).not.toHaveProperty('amountInCents');
    expect(mockCrearCheckout.mock.calls[0][0]).not.toHaveProperty('reference');
    expect(await screen.findByText(/ref-safe/)).toBeInTheDocument();
  });
});
