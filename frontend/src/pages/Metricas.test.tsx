import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Metricas from './Metricas';

const { mockUseMe } = vi.hoisted(() => ({
  mockUseMe: vi.fn(),
}));

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('../features/metricas/MetricsPanel', () => ({
  MetricsPanel: ({ rol }: { rol?: string | null }) => (
    <section aria-label="Panel real de métricas">Rol activo: {rol}</section>
  ),
}));

function renderMetricas(initialPath = '/metricas') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/metricas" element={<Metricas />} />
        <Route path="/" element={<div data-testid="home" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Metricas page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el panel dedicado para admin_entidad', () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'adminEnt', role: 'admin_entidad', rol: 'admin', entidadId: 'entA' },
      isLoading: false,
    });

    renderMetricas();

    expect(screen.getByTestId('metricas-page')).toBeInTheDocument();
    expect(screen.getByText(/Rendimiento clínico y consumo/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /panel real de métricas/i })).toHaveTextContent(
      /admin_entidad/i,
    );
  });

  it('redirecciona roles sin acceso directo al módulo', () => {
    mockUseMe.mockReturnValue({
      data: { uid: 'vet1', role: 'veterinario', rol: 'vet', veterinariaId: 'vetA' },
      isLoading: false,
    });

    renderMetricas();

    expect(screen.getByTestId('home')).toBeInTheDocument();
    expect(screen.queryByTestId('metricas-page')).not.toBeInTheDocument();
  });
});
