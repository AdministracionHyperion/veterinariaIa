import {
  PdfService,
  countPdfPages,
  displayPdfField,
  displayPdfValue,
  ModeloPdf,
} from '../../src/modules/consultas/pdf.service';

type PdfServiceTest = PdfService & {
  render(modelo: ModeloPdf): Promise<Buffer>;
  construirModelo: PdfService['construirModelo'];
};

const svc = new PdfService({} as never, {} as never, {} as never, {} as never) as PdfServiceTest;

function modeloHc000002(): ModeloPdf {
  return svc.construirModelo(
    {
      numeroHC: 'HC000002',
      motivo: 'Control de rutina',
      prioridad: 'rutina',
      fechaHora: new Date('2024-08-01T15:00:00.000Z'),
      signosVitales: { peso: 10, temperatura: 38.2 },
      soap: {
        subjetivo: 'Paciente activo, sin síntomas.',
        objetivo: 'Examen general dentro de parámetros normales.',
        analisis: 'Paciente sano.',
        plan: 'Continuar manejo preventivo.',
      },
    },
    {
      codigo: 'PAC-002',
      nombre: 'Luna',
      especie: 'Felino',
      propietario: { nombre: 'Pedro' },
    },
    { nombre: 'Dr. Test', matriculaProfesional: 'MVZ-99' },
    { nombre: 'Clínica Demo', ciudad: 'Bogotá' },
  );
}

function modeloConMedicamentosLargos(): ModeloPdf {
  const base = modeloHc000002();
  return {
    ...base,
    medicamentos: [
      {
        nombre: 'Metronidazol compuesto suspensión oral veterinaria',
        dosis: '250 mg por cada 12 horas vía oral con alimento',
        via: 'VO',
        frecuencia: 'c/12h durante tratamiento prolongado',
        duracion: '14 días calendario con reevaluación',
        indicacion: 'Control de flora intestinal',
      },
      {
        nombre: 'Suero fisiológico',
        dosis: '100 ml',
        via: 'SC',
        frecuencia: 'c/24h',
        duracion: '3 días',
        indicacion: 'Hidratación',
      },
    ],
  };
}

function modeloDatosFaltantes(): ModeloPdf {
  return svc.construirModelo({}, {}, {}, {});
}

describe('PdfService render (pdfkit real)', () => {
  it('displayPdfField usa No registrado en celdas vacías', () => {
    expect(displayPdfField('No documentado')).toBe('No registrado');
    expect(displayPdfField('Dorado')).toBe('Dorado');
  });

  it('displayPdfValue reemplaza No documentado por mensaje de empty state', () => {
    expect(displayPdfValue('No documentado')).toBe('Sin información documentada en esta consulta');
    expect(displayPdfValue('Traqueobronquitis')).toBe('Traqueobronquitis');
  });

  it('HC000002 no genera páginas fantasma (contenido ~2 páginas → ≤3 páginas)', async () => {
    const buffer = await svc.render(modeloHc000002());
    const pages = countPdfPages(buffer);
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThanOrEqual(3);
  });

  it('footer refleja el conteo real de páginas (Kids del árbol PDF = páginas reales)', async () => {
    const buffer = await svc.render(modeloHc000002());
    const pages = countPdfPages(buffer);
    const catalog = buffer.toString('latin1');
    expect(pages).toBe(2);
    expect(catalog).toMatch(/\/Count\s+2/);
    expect(catalog.match(/\/Type\s*\/Page(?!s)/g)?.length).toBe(2);
  });

  it('datos faltantes no repiten No documentado en el flujo renderizado', async () => {
    const buffer = await svc.render(modeloDatosFaltantes());
    expect(countPdfPages(buffer)).toBeLessThanOrEqual(4);
    const text = buffer.toString('latin1');
    expect(text).not.toContain('No documentado');
  });

  it('medicamentos con textos largos no disparan páginas vacías extra', async () => {
    const buffer = await svc.render(modeloConMedicamentosLargos());
    const pages = countPdfPages(buffer);
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThanOrEqual(5);
  });
});
