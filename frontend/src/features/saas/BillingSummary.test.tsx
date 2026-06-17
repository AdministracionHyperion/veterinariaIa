import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import BillingSummary from './BillingSummary';

describe('BillingSummary', () => {
  it('muestra estado vacio profesional cuando no hay pagos', () => {
    render(<BillingSummary estadoSuscripcion="activa" />);

    expect(screen.getByText('Estado de cuenta y pagos')).toBeInTheDocument();
    expect(screen.getByText('Al dia')).toBeInTheDocument();
    expect(screen.getByText('Sin pagos recientes')).toBeInTheDocument();
    expect(screen.getByText(/No hay pagos recientes/i)).toBeInTheDocument();
  });

  it('muestra pagos recientes con estado legible', () => {
    render(
      <BillingSummary
        pagos={[
          {
            reference: 'pay-1',
            status: 'APPROVED',
            amountInCents: 250000,
            createdAt: '2026-06-17T10:00:00.000Z',
          },
        ]}
      />,
    );

    expect(screen.getByText('pay-1')).toBeInTheDocument();
    expect(screen.getByText('2.500 COP')).toBeInTheDocument();
    expect(screen.getByText('Pagado')).toBeInTheDocument();
  });
});
