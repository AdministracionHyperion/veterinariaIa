import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Button,
  DataList,
  Field,
  MetricTile,
  SelectField,
  TextAreaField,
} from './Primitives';

describe('ui primitives foundation', () => {
  it('associates Field label, help and error text with the input', () => {
    render(
      <Field
        label="Correo clinico"
        helpText="Usa el correo registrado."
        errorText="Correo invalido."
        defaultValue="demo"
        required
      />,
    );

    const input = screen.getByLabelText('Correo clinico');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Usa el correo registrado. Correo invalido.');
  });

  it('associates SelectField label with the select control', () => {
    render(
      <SelectField label="Rol" defaultValue="veterinario">
        <option value="veterinario">Veterinario</option>
        <option value="admin_veterinaria">Admin Veterinaria</option>
      </SelectField>,
    );

    expect(screen.getByLabelText('Rol')).toHaveValue('veterinario');
  });

  it('associates TextAreaField label and error state', () => {
    render(<TextAreaField label="Notas" errorText="Requerido" defaultValue="" />);

    const textarea = screen.getByLabelText('Notas');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAccessibleDescription('Requerido');
  });

  it('disables Button while loading and keeps an accessible name', () => {
    render(<Button loading>Guardar</Button>);

    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('requires aria-label for icon-only Button usage', () => {
    render(
      <Button iconOnly aria-label="Cerrar">
        <span aria-hidden="true">x</span>
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument();
    expect(() =>
      render(
        <Button iconOnly>
          <span aria-hidden="true">x</span>
        </Button>,
      ),
    ).toThrow(/aria-label/);
  });

  it('renders MetricTile without inline hardcoded colors', () => {
    const { container } = render(
      <MetricTile label="Pacientes" value="12" helper="Activos" tone="success" status="activa" />,
    );

    expect(screen.getByText('Pacientes')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Activos')).toBeInTheDocument();
    expect(container.querySelector('[style*="#"]')).not.toBeInTheDocument();
  });

  it('renders DataList items, loading and empty states', () => {
    const { rerender } = render(
      <DataList
        ariaLabel="Sedes"
        items={[
          {
            id: 'sede-1',
            title: 'Clinica Norte',
            subtitle: 'Bogota',
            metadata: 'Activa',
            actions: <Button variant="ghost">Abrir</Button>,
          },
        ]}
      />,
    );

    expect(screen.getByRole('list', { name: 'Sedes' })).toBeInTheDocument();
    expect(screen.getByText('Clinica Norte')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir' })).toBeInTheDocument();

    rerender(<DataList items={[]} loading loadingText="Cargando sedes" />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando sedes');

    rerender(<DataList items={[]} emptyTitle="Sin sedes" emptyMessage="Crea una sede para continuar." />);
    expect(screen.getByText('Sin sedes')).toBeInTheDocument();
    expect(screen.getByText('Crea una sede para continuar.')).toBeInTheDocument();
  });
});
