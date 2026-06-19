import { describe, expect, it } from 'vitest';
import { rutaNotificacion } from './routing';

describe('rutaNotificacion', () => {
  it('usa pacienteId y consultaId para navegar al detalle de consulta', () => {
    expect(
      rutaNotificacion({
        resourceType: 'consulta',
        resourceId: 'c1',
        resourcePath: 'consultas/c1',
        pacienteId: 'p1',
        consultaId: 'c1',
      }),
    ).toBe('/pacientes/p1/consultas/c1');
  });

  it('cae a ficha de paciente cuando falta consultaId', () => {
    expect(
      rutaNotificacion({
        resourceType: 'consulta',
        resourceId: 'c1',
        pacienteId: 'p1',
      }),
    ).toBe('/pacientes/p1');
  });

  it('mantiene fallback seguro para consultas legacy sin pacienteId', () => {
    expect(
      rutaNotificacion({
        resourceType: 'consulta',
        resourceId: 'c1',
        resourcePath: 'consultas/c1',
      }),
    ).toBe('/pacientes');
  });
});
