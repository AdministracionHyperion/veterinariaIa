import type { CertezaDiagnostica, DiagnosticoEstructurado } from '../../types';

export interface DiagnosticoCatalogoItem {
  codigo: string;
  etiqueta: string;
  descripcion: string;
}

export const CERTEZAS_DIAGNOSTICAS: { value: CertezaDiagnostica; label: string }[] = [
  { value: 'presuntivo', label: 'Presuntivo' },
  { value: 'diferencial', label: 'Diferencial' },
  { value: 'confirmado', label: 'Confirmado' },
];

export const DIAGNOSTICOS_BASE: DiagnosticoCatalogoItem[] = [
  {
    codigo: 'gastroenteritis',
    etiqueta: 'Gastroenteritis',
    descripcion: 'Vomito, diarrea, dolor abdominal o signos digestivos compatibles.',
  },
  {
    codigo: 'dermatitis',
    etiqueta: 'Dermatitis',
    descripcion: 'Lesiones cutaneas, prurito, alopecia o inflamacion de piel.',
  },
  {
    codigo: 'otitis',
    etiqueta: 'Otitis',
    descripcion: 'Inflamacion o infeccion del conducto auditivo.',
  },
  {
    codigo: 'traqueobronquitis',
    etiqueta: 'Traqueobronquitis',
    descripcion: 'Tos o signos respiratorios altos compatibles.',
  },
  {
    codigo: 'parasitosis',
    etiqueta: 'Parasitosis',
    descripcion: 'Sospecha o confirmacion de parasitos internos o externos.',
  },
  {
    codigo: 'enfermedad_periodontal',
    etiqueta: 'Enfermedad periodontal',
    descripcion: 'Hallazgos dentales o gingivales compatibles.',
  },
  {
    codigo: 'otro',
    etiqueta: 'Otro / texto libre',
    descripcion: 'Usar cuando el diagnostico no esta en el catalogo base.',
  },
];

export const buscarDiagnosticoBase = (codigo?: string | null): DiagnosticoCatalogoItem | undefined =>
  DIAGNOSTICOS_BASE.find((d) => d.codigo === codigo);

export const normalizarDiagnosticoEstructurado = (
  raw: unknown,
): DiagnosticoEstructurado | undefined => {
  const data = (raw ?? {}) as Record<string, unknown>;
  const codigo = typeof data.codigo === 'string' ? data.codigo : '';
  const base = buscarDiagnosticoBase(codigo);
  if (!base) return undefined;

  const certeza = CERTEZAS_DIAGNOSTICAS.some((c) => c.value === data.certeza)
    ? (data.certeza as CertezaDiagnostica)
    : undefined;
  const textoLibre =
    typeof data.textoLibre === 'string' && data.textoLibre.trim()
      ? data.textoLibre.trim()
      : undefined;

  return {
    codigo: base.codigo,
    etiqueta:
      typeof data.etiqueta === 'string' && data.etiqueta.trim()
        ? data.etiqueta.trim()
        : base.etiqueta,
    ...(certeza ? { certeza } : {}),
    ...(textoLibre ? { textoLibre } : {}),
  };
};

export const descripcionDiagnostico = (
  diagnostico: DiagnosticoEstructurado | undefined,
  analisisTexto: string,
): string => {
  if (diagnostico) {
    const certeza = diagnostico.certeza ? ` (${diagnostico.certeza})` : '';
    const detalle = diagnostico.textoLibre ? ` - ${diagnostico.textoLibre}` : '';
    return `${diagnostico.etiqueta}${certeza}${detalle}`;
  }
  return analisisTexto.trim() || 'Sin diagnostico registrado';
};
