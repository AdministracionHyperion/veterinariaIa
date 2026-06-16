import { describe, it, expect } from 'vitest';
import {
  etiquetaPacienteCita,
  motivoCita,
  sugerirPacientePorTitulo,
  type Cita,
} from './api';

const base: Cita = {
  id: 'c1',
  titulo: 'firulais',
  fecha: '2026-07-01T10:00:00Z',
  estado: 'programada',
};

describe('citas api helpers', () => {
  it('etiquetaPacienteCita prioriza pacienteNombre', () => {
    expect(etiquetaPacienteCita({ ...base, pacienteNombre: 'Firulais' })).toBe('Firulais');
  });

  it('etiquetaPacienteCita marca legacy sin paciente', () => {
    expect(etiquetaPacienteCita(base)).toBe('Paciente no vinculado');
  });

  it('motivoCita usa motivo o titulo legacy', () => {
    expect(motivoCita({ ...base, motivo: 'Control' })).toBe('Control');
    expect(motivoCita(base)).toBe('firulais');
  });

  it('sugerirPacientePorTitulo match exacto case-insensitive', () => {
    const pacientes = [{ id: 'p1', nombre: 'Firulais' }];
    expect(sugerirPacientePorTitulo('firulais', pacientes)?.id).toBe('p1');
    expect(sugerirPacientePorTitulo('Otro', pacientes)).toBeUndefined();
  });
});
