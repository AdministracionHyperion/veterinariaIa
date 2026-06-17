import React from 'react';
import type { DiagnosticoEstructurado } from '../../../types';
import {
  CERTEZAS_DIAGNOSTICAS,
  DIAGNOSTICOS_BASE,
  buscarDiagnosticoBase,
  descripcionDiagnostico,
} from '../diagnosticos';

interface Props {
  value?: DiagnosticoEstructurado;
  analisisTexto: string;
  editable?: boolean;
  onChange?: (value: DiagnosticoEstructurado | undefined) => void;
}

const DiagnosticoEstructuradoPanel: React.FC<Props> = ({
  value,
  analisisTexto,
  editable = false,
  onChange,
}) => {
  const onCodigoChange = (codigo: string) => {
    if (!onChange) return;
    const base = buscarDiagnosticoBase(codigo);
    if (!base) {
      onChange(undefined);
      return;
    }
    onChange({
      codigo: base.codigo,
      etiqueta: base.etiqueta,
      certeza: value?.certeza ?? 'presuntivo',
      ...(value?.textoLibre ? { textoLibre: value.textoLibre } : {}),
    });
  };

  const onCertezaChange = (certeza: string) => {
    if (!onChange || !value) return;
    onChange({ ...value, certeza: certeza as DiagnosticoEstructurado['certeza'] });
  };

  const onTextoLibreChange = (textoLibre: string) => {
    if (!onChange || !value) return;
    const clean = textoLibre.trim();
    const next: DiagnosticoEstructurado = { ...value };
    if (clean) next.textoLibre = textoLibre;
    else delete next.textoLibre;
    onChange(next);
  };

  return (
    <section className="rounded-2xl border border-emerald-100 bg-emerald-50/45 p-4">
      <div className="flex flex-col gap-1 border-b border-emerald-100/70 pb-3">
        <h3 className="text-sm font-bold text-slate-800">Diagnostico estructurado</h3>
        <p className="text-xs text-slate-500">
          Catalogo base opcional. El analisis clinico textual se conserva sin cambios.
        </p>
      </div>

      {editable ? (
        <div className="mt-4 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
              Diagnostico normalizado
            </label>
            <select
              aria-label="Diagnostico normalizado"
              value={value?.codigo ?? ''}
              onChange={(e) => onCodigoChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/10"
            >
              <option value="">Sin diagnostico estructurado</option>
              {DIAGNOSTICOS_BASE.map((item) => (
                <option key={item.codigo} value={item.codigo}>
                  {item.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
              Certeza
            </label>
            <select
              aria-label="Certeza diagnostica"
              value={value?.certeza ?? 'presuntivo'}
              disabled={!value}
              onChange={(e) => onCertezaChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/10 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {CERTEZAS_DIAGNOSTICAS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
              Detalle / otro texto libre
            </label>
            <input
              aria-label="Detalle diagnostico"
              value={value?.textoLibre ?? ''}
              disabled={!value}
              onChange={(e) => onTextoLibreChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/10 disabled:bg-slate-50 disabled:text-slate-400"
              placeholder="Usa este campo solo si el catalogo no alcanza."
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div>
            <span className="inline-flex max-w-full rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0F6E56] ring-1 ring-emerald-100">
              {descripcionDiagnostico(value, analisisTexto)}
            </span>
          </div>
          {!value && analisisTexto.trim() && (
            <p className="rounded-xl border border-white/80 bg-white/70 p-3 text-xs leading-5 text-slate-600">
              <span className="font-bold text-slate-700">Texto libre del analisis:</span> {analisisTexto}
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default DiagnosticoEstructuradoPanel;
export { DiagnosticoEstructuradoPanel };
