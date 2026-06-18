import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockUseMe = vi.fn();

vi.mock('../tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

vi.mock('./api', () => ({
  listarVacunasPaciente: vi.fn(),
  crearVacuna: vi.fn(),
  actualizarVacuna: vi.fn(),
  eliminarVacuna: vi.fn(),
  etiquetaEstadoVacuna: (e?: string) => (e === 'vencida' ? 'Vencida' : 'Al dia'),
  fechaVacuna: (v: { aplicada?: string; proximaDosis?: string }) => v.proximaDosis ?? v.aplicada,
  toDateInput: (iso?: string) => (iso ? iso.slice(0, 10) : ''),
}));

import VacunasPanel from './VacunasPanel';
import {
  listarVacunasPaciente,
  crearVacuna,
  actualizarVacuna,
  eliminarVacuna,
} from './api';

const vacunasMock = vi.mocked({
  listarVacunasPaciente,
  crearVacuna,
  actualizarVacuna,
  eliminarVacuna,
});

function renderPanel(
  pacienteId = 'p1',
  pacienteEspecie: 'perro' | 'gato' | 'ave' | 'reptil' | 'otro' = 'otro',
) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <VacunasPanel pacienteId={pacienteId} pacienteEspecie={pacienteEspecie} />
    </QueryClientProvider>,
  );
}

describe('VacunasPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMe.mockReturnValue({ data: { rol: 'vet' } });
    vacunasMock.listarVacunasPaciente.mockResolvedValue([
      {
        id: 'v1',
        pacienteId: 'p1',
        nombre: 'Rabia',
        proximaDosis: '2026-12-01',
        estado: 'al_dia',
      },
    ]);
    vacunasMock.crearVacuna.mockResolvedValue({
      id: 'v2',
      pacienteId: 'p1',
      nombre: 'Parvo',
    });
    vacunasMock.actualizarVacuna.mockResolvedValue({
      id: 'v1',
      pacienteId: 'p1',
      nombre: 'Rabia anual',
    });
    vacunasMock.eliminarVacuna.mockResolvedValue(undefined);
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  it('muestra vacunas con nombre, fecha y estado', async () => {
    renderPanel();
    expect(await screen.findByText('Rabia')).toBeInTheDocument();
    expect(screen.getByText('Al dia')).toBeInTheDocument();
  });

  it('muestra catalogo base por especie y permite usarlo como selector', async () => {
    const user = userEvent.setup();
    renderPanel('p1', 'gato');

    expect(await screen.findByText('Catalogo base por especie')).toBeInTheDocument();
    expect(screen.getByText('Triple felina')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Seleccionar vacuna del catalogo'),
      'gato-triple-felina',
    );

    expect(screen.getByLabelText('Nombre de la vacuna')).toHaveValue('Triple felina');
  });

  it('permite editar una vacuna', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('Rabia');
    await user.click(screen.getByRole('button', { name: /editar rabia/i }));
    const input = screen.getByLabelText('Editar nombre');
    await user.clear(input);
    await user.type(input, 'Rabia anual');
    await user.click(screen.getByRole('button', { name: /guardar/i }));
    await waitFor(() => {
      expect(vacunasMock.actualizarVacuna).toHaveBeenCalledWith('p1', 'v1', {
        nombre: 'Rabia anual',
        proximaDosis: '2026-12-01',
      });
    });
  });

  it('vet elimina con confirmacion', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('Rabia');
    await user.click(screen.getByRole('button', { name: /eliminar rabia/i }));
    expect(window.confirm).toHaveBeenCalled();
    await waitFor(() => {
      expect(vacunasMock.eliminarVacuna).toHaveBeenCalledWith('p1', 'v1');
    });
  });

  it('admin veterinaria con scope ve boton eliminar', async () => {
    mockUseMe.mockReturnValue({
      data: { role: 'admin_veterinaria', rol: 'admin', veterinariaId: 'vetclin_1' },
    });
    renderPanel();
    await screen.findByText('Rabia');
    expect(screen.getByRole('button', { name: /eliminar rabia/i })).toBeInTheDocument();
  });

  it('admin entidad NO ve boton eliminar', async () => {
    mockUseMe.mockReturnValue({ data: { rol: 'admin' } });
    renderPanel();
    await screen.findByText('Rabia');
    expect(screen.queryByRole('button', { name: /eliminar rabia/i })).not.toBeInTheDocument();
  });

  it('asistente NO ve boton eliminar', async () => {
    mockUseMe.mockReturnValue({ data: { rol: 'asistente' } });
    renderPanel();
    await screen.findByText('Rabia');
    expect(screen.queryByRole('button', { name: /eliminar rabia/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /editar rabia/i })).toBeInTheDocument();
  });
});
