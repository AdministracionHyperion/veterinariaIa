import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DiagnosticoEstructuradoPanel from './DiagnosticoEstructuradoPanel';

describe('DiagnosticoEstructuradoPanel', () => {
  it('muestra diagnostico estructurado y conserva el analisis textual', () => {
    render(
      <DiagnosticoEstructuradoPanel
        value={{ codigo: 'gastroenteritis', etiqueta: 'Gastroenteritis', certeza: 'presuntivo' }}
        analisisTexto="Dolor abdominal leve"
      />,
    );

    expect(screen.getByText(/Gastroenteritis \(presuntivo\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Texto libre del analisis/i)).not.toBeInTheDocument();
  });

  it('usa texto libre existente cuando no hay diagnostico estructurado', () => {
    render(<DiagnosticoEstructuradoPanel analisisTexto="Otitis externa probable" />);

    expect(screen.queryByText(/Sin diagnostico registrado/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Texto libre del analisis:/i)).toBeInTheDocument();
    expect(screen.getAllByText('Otitis externa probable').length).toBeGreaterThan(0);
  });

  it('permite seleccionar un diagnostico controlado sin inventar el analisis', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DiagnosticoEstructuradoPanel
        editable
        analisisTexto="Texto clinico original"
        onChange={onChange}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Diagnostico normalizado'), 'dermatitis');

    expect(onChange).toHaveBeenCalledWith({
      codigo: 'dermatitis',
      etiqueta: 'Dermatitis',
      certeza: 'presuntivo',
    });
    expect(screen.getByDisplayValue('Sin diagnostico estructurado')).toBeInTheDocument();
  });
});
