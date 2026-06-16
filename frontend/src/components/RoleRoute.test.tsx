import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import RoleRoute from './RoleRoute';

const mockUseMe = vi.fn();

vi.mock('../features/tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

function renderEntidadGuard(rol: string | null, loading = false) {
  mockUseMe.mockReturnValue({
    data: rol ? { rol } : null,
    isLoading: loading,
  });
  return render(
    <MemoryRouter initialEntries={['/entidad']}>
      <Routes>
        <Route element={<RoleRoute min="admin" />}>
          <Route path="/entidad" element={<div>Panel Entidad</div>} />
        </Route>
        <Route path="/" element={<div>Inicio</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RoleRoute /entidad', () => {
  it('redirige vet a inicio', () => {
    renderEntidadGuard('vet');
    expect(screen.getByText('Inicio')).toBeInTheDocument();
    expect(screen.queryByText('Panel Entidad')).not.toBeInTheDocument();
  });

  it('redirige asistente a inicio', () => {
    renderEntidadGuard('asistente');
    expect(screen.getByText('Inicio')).toBeInTheDocument();
  });

  it('permite admin', () => {
    renderEntidadGuard('admin');
    expect(screen.getByText('Panel Entidad')).toBeInTheDocument();
  });

  it('permite superadmin', () => {
    renderEntidadGuard('superadmin');
    expect(screen.getByText('Panel Entidad')).toBeInTheDocument();
  });
});
