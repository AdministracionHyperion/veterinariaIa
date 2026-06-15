import React from 'react';
import { Stethoscope, FileAudio, FileText } from 'lucide-react';
import type { Consulta } from '../../../types';
import { PRIORIDAD_COLORS, PRIORIDAD_LABELS, type EditDataConsulta } from '../types';
import PanelSignosVitales from './PanelSignosVitales';

// Columna izquierda del detalle: motivo, prioridad, signos vitales, audio y
// transcripcion. Agrupa los paneles "de contexto" para descargar al componente padre.
interface Props {
  consulta: Consulta;
  editData: EditDataConsulta;
  onChangeEditData: (data: EditDataConsulta) => void;
}

const ColumnaIzquierda: React.FC<Props> = ({ consulta, editData, onChangeEditData }) => (
  <div className="space-y-6 lg:col-span-1">
    {/* Motivo */}
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
      <h3 className="font-bold text-slate-800 text-sm flex items-center justify-between border-b border-slate-50 pb-2">
        <span className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-[#0F6E56]" />
          Motivo de Consulta
        </span>
      </h3>
      {consulta.estado === 'borrador' ? (
        <textarea
          value={editData.motivo}
          onChange={(e) => onChangeEditData({ ...editData, motivo: e.target.value })}
          rows={2}
          className="w-full px-3 py-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:border-[#0F6E56] focus:ring-1 focus:ring-[#0F6E56] outline-none transition-all resize-none"
          placeholder="Motivo principal..."
        />
      ) : (
        <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
          {consulta.motivo || 'No reportado'}
        </p>
      )}
    </div>

    {/* Prioridad (solo en borrador) */}
    {consulta.estado === 'borrador' && (
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-50 pb-2">
          Prioridad
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.keys(PRIORIDAD_LABELS).map((pKey) => (
            <button
              key={pKey}
              onClick={() =>
                onChangeEditData({ ...editData, prioridad: pKey as EditDataConsulta['prioridad'] })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                editData.prioridad === pKey
                  ? PRIORIDAD_COLORS[pKey] + ' ring-1 ring-current'
                  : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}
            >
              {PRIORIDAD_LABELS[pKey]}
            </button>
          ))}
        </div>
      </div>
    )}

    <PanelSignosVitales
      consulta={consulta}
      signosVitales={editData.signosVitales}
      onChange={(signosVitales) => onChangeEditData({ ...editData, signosVitales })}
    />

    {/* Audio */}
    {consulta.audioUrl && (
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-50 pb-2">
          <FileAudio className="h-4 w-4 text-[#0F6E56]" />
          Grabación de Audio
        </h3>
        <audio src={consulta.audioUrl} controls className="w-full focus:outline-none h-10" />
      </div>
    )}

    {/* Transcripcion */}
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-50 pb-2">
        <FileText className="h-4 w-4 text-[#0F6E56]" />
        Transcripción Original
      </h3>
      <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 max-h-[300px] overflow-y-auto">
        {consulta.transcripcion ? (
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
            {consulta.transcripcion}
          </p>
        ) : (
          <p className="text-xs italic text-slate-400">
            No hay transcripción disponible para esta consulta.
          </p>
        )}
      </div>
    </div>
  </div>
);

export default ColumnaIzquierda;
