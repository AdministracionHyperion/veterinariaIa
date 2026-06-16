import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Consulta, Paciente } from '../../../types';
import ConsultaActions from './ConsultaActions';

const mockUseMe = vi.fn();

vi.mock('../../tenant/hooks', () => ({
  useMe: () => mockUseMe(),
}));

const consultaBorrador: Consulta = {
  id: 'c1',
  pacienteId: 'p1',
  veterinarioId: 'vet1',
  estado: 'borrador',
  fechaHora: new Date('2026-06-01T10:00:00.000Z'),
  creadoEn: new Date('2026-06-01T09:00:00.000Z'),
  motivo: 'Control',
  prioridad: 'rutina',
  soap: {
    subjetivo: 'Tos',
    objetivo: 'Normal',
    analisis: 'Rinitis',
    plan: 'Reposo',
    generadoPorIA: true,
  },
};

const paciente: Paciente = {
  id: 'p1',
  nombre: 'Firulais',
  especie: 'perro',
  sexo: 'macho',
  estadoReproductivo: 'entero',
  veterinarioId: 'vet1',
  propietario: { nombre: 'Juan', telefono: '+573001234567' },
  creadoEn: new Date('2026-01-01'),
};

const noop = vi.fn();

function renderActions(rol: string) {
  mockUseMe.mockReturnValue({ data: { rol } });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConsultaActions
        consulta={consultaBorrador}
        paciente={paciente}
        isDeleting={false}
        isSavingDatos={false}
        isApproving={false}
        isSendingWhatsApp={false}
        isSendingEmail={false}
        onDelete={noop}
        onSaveDatos={noop}
        onApprove={noop}
        onSendWhatsApp={noop}
        onSendEmail={noop}
        onDownloadPDF={noop}
      />
    </QueryClientProvider>,
  );
}

describe('ConsultaActions (RBAC eliminar borrador)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vet ve botón eliminar en borrador', () => {
    renderActions('vet');
    expect(screen.getByRole('button', { name: /eliminar/i })).toBeInTheDocument();
  });

  it('admin ve botón eliminar en borrador', () => {
    renderActions('admin');
    expect(screen.getByRole('button', { name: /eliminar/i })).toBeInTheDocument();
  });

  it('asistente NO ve eliminar consulta borrador', () => {
    renderActions('asistente');
    expect(screen.queryByRole('button', { name: /eliminar/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /guardar cambios/i })).toBeInTheDocument();
  });
});

describe('ConsultaActions (RBAC aprobar borrador)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vet ve botón aprobar cuando hay SOAP', () => {
    renderActions('vet');
    expect(screen.getByRole('button', { name: /aprobar consulta/i })).toBeInTheDocument();
  });

  it('admin ve botón aprobar cuando hay SOAP', () => {
    renderActions('admin');
    expect(screen.getByRole('button', { name: /aprobar consulta/i })).toBeInTheDocument();
  });

  it('superadmin ve botón aprobar cuando hay SOAP', () => {
    renderActions('superadmin');
    expect(screen.getByRole('button', { name: /aprobar consulta/i })).toBeInTheDocument();
  });

  it('asistente NO ve aprobar consulta borrador', () => {
    renderActions('asistente');
    expect(screen.queryByRole('button', { name: /aprobar consulta/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /guardar cambios/i })).toBeInTheDocument();
  });
});
