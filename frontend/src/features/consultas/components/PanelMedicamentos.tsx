import React from 'react';
import { Sparkles, Pill, AlertTriangle, FilePlus } from 'lucide-react';
import type { Consulta, MedicamentoSugerido } from '../../../types';

// Tabla de medicamentos sugeridos por IA + boton para agregarlos al plan.
interface Props {
  consulta: Consulta;
  onAddMedToPlan: (med: MedicamentoSugerido) => void;
}

const PanelMedicamentos: React.FC<Props> = ({ consulta, onAddMedToPlan }) => {
  const meds = consulta.soap?.medicamentosSugeridos;
  const visible =
    meds && meds.length > 0 && (consulta.estado === 'borrador' || consulta.estado === 'aprobada');
  if (!visible) return null;

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-50 pb-3">
        <Sparkles className="h-4 w-4 text-[#0F6E56]" />
        Medicamentos Sugeridos por IA
      </h3>

      <div className="flex items-start gap-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60 p-3 rounded-xl">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
        <span className="text-xs font-medium text-amber-800">
          Sugerencias de IA. Validar antes de prescribir y agregar al plan.
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="w-full text-xs text-left whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
            <tr>
              <th className="px-4 py-3">Medicamento</th>
              <th className="px-4 py-3">Dosis</th>
              <th className="px-4 py-3">Vía</th>
              <th className="px-4 py-3">Frecuencia</th>
              <th className="px-4 py-3">Duración</th>
              {consulta.estado === 'borrador' && <th className="px-4 py-3 text-center">Acción</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {meds.map((med, index) => (
              <tr key={index} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Pill className="h-3 w-3 text-[#0F6E56]" />
                    <span className="font-bold text-slate-700">{med.nombre}</span>
                  </div>
                  <div
                    className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[200px]"
                    title={med.indicacion}
                  >
                    {med.indicacion}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium text-slate-600">{med.dosis}</td>
                <td className="px-4 py-3 text-slate-600">{med.via}</td>
                <td className="px-4 py-3 text-slate-600">{med.frecuencia}</td>
                <td className="px-4 py-3 text-slate-600">{med.duracion}</td>
                {consulta.estado === 'borrador' && (
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => onAddMedToPlan(med)}
                      className="p-1.5 bg-[#0F6E56]/10 text-[#0F6E56] hover:bg-[#0F6E56] hover:text-white rounded-lg transition-colors"
                      title="Agregar al Plan"
                    >
                      <FilePlus className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PanelMedicamentos;
