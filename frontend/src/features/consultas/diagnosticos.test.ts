import { describe, expect, it } from 'vitest';
import {
  descripcionDiagnostico,
  normalizarDiagnosticoEstructurado,
} from './diagnosticos';

describe('diagnosticos estructurados', () => {
  it('normaliza solo codigos del catalogo base', () => {
    expect(
      normalizarDiagnosticoEstructurado({
        codigo: 'otitis',
        etiqueta: 'Otitis externa',
        certeza: 'confirmado',
        textoLibre: 'Oido izquierdo',
      }),
    ).toEqual({
      codigo: 'otitis',
      etiqueta: 'Otitis externa',
      certeza: 'confirmado',
      textoLibre: 'Oido izquierdo',
    });

    expect(normalizarDiagnosticoEstructurado({ codigo: 'inventado' })).toBeUndefined();
  });

  it('mantiene compatibilidad con analisis textual cuando no hay estructura', () => {
    expect(descripcionDiagnostico(undefined, 'Dermatitis alergica probable')).toBe(
      'Dermatitis alergica probable',
    );
  });
});
