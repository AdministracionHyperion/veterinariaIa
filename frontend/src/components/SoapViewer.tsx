import React, { useState } from 'react';
import type { SOAP } from '../types';
import { Edit2, Save, X, BookOpen, Activity, FileSearch, Calendar } from 'lucide-react';
import DiagnosticoEstructuradoPanel from '../features/consultas/components/DiagnosticoEstructuradoPanel';

interface SoapViewerProps {
  soap?: SOAP;
  onSave?: (updatedSoap: SOAP) => Promise<void>;
}

const toEditableSoap = (soap?: SOAP): SOAP => ({
  ...soap,
  subjetivo: soap?.subjetivo || '',
  objetivo: soap?.objetivo || '',
  analisis: soap?.analisis || '',
  plan: soap?.plan || '',
});

const SoapViewer: React.FC<SoapViewerProps> = ({ soap, onSave }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editSoap, setEditSoap] = useState<SOAP>(() => toEditableSoap(soap));
  const [isSaving, setIsSaving] = useState(false);
  const visibleSoap = isEditing ? editSoap : toEditableSoap(soap);

  if (!soap && !isEditing) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <FileSearch className="mx-auto mb-2 h-8 w-8 text-slate-300" />
        <p className="text-sm font-semibold text-slate-600">No hay notas SOAP generadas para esta consulta.</p>
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
          Cuando exista una nota clinica, se mostrara aqui en formato Subjetivo, Objetivo, Analisis y Plan.
        </p>
      </div>
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditSoap((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (!onSave) return;
    setIsSaving(true);
    try {
      await onSave(editSoap);
      setIsEditing(false);
    } catch (err) {
      console.error('Error saving SOAP:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditSoap(toEditableSoap(soap));
    setIsEditing(false);
  };

  const soapSections = [
    {
      key: 'subjetivo' as keyof SOAP,
      title: 'Subjetivo (S)',
      subtitle: 'Motivo de consulta, síntomas y anamnesis',
      icon: <BookOpen className="h-5 w-5 text-teal-600" />,
      bgColor: 'bg-teal-50/50',
      borderColor: 'border-teal-100',
    },
    {
      key: 'objetivo' as keyof SOAP,
      title: 'Objetivo (O)',
      subtitle: 'Examen físico, constantes vitales y peso',
      icon: <Activity className="h-5 w-5 text-indigo-600" />,
      bgColor: 'bg-indigo-50/50',
      borderColor: 'border-indigo-100',
    },
    {
      key: 'analisis' as keyof SOAP,
      title: 'Análisis (A)',
      subtitle: 'Diagnósticos presuntivos y diferenciales',
      icon: <FileSearch className="h-5 w-5 text-amber-600" />,
      bgColor: 'bg-amber-50/50',
      borderColor: 'border-amber-100',
    },
    {
      key: 'plan' as keyof SOAP,
      title: 'Plan (P)',
      subtitle: 'Tratamiento, recetas, pruebas y control',
      icon: <Calendar className="h-5 w-5 text-sky-600" />,
      bgColor: 'bg-sky-50/50',
      borderColor: 'border-sky-100',
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_18px_45px_-32px_rgba(15,23,42,0.45)]">
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h3 className="font-bold text-slate-800">Nota Medica SOAP</h3>
          <p className="text-xs text-slate-500">Estructura clinica editable, compatible con texto existente.</p>
        </div>
        {onSave && (
          <div className="flex flex-wrap gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 rounded-lg bg-[#0F6E56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0c5945] transition-colors disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setEditSoap(toEditableSoap(soap));
                  setIsEditing(true);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-[#0F6E56]/20 bg-[#0F6E56]/5 px-3 py-1.5 text-xs font-semibold text-[#0F6E56] transition-colors hover:bg-[#0F6E56]/10"
              >
                <Edit2 className="h-3.5 w-3.5" />
                Editar Nota
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <DiagnosticoEstructuradoPanel
          value={visibleSoap.diagnosticoEstructurado}
          analisisTexto={visibleSoap.analisis}
          editable={isEditing}
          onChange={(diagnosticoEstructurado) =>
            setEditSoap((prev) => {
              const next = { ...prev };
              if (diagnosticoEstructurado) next.diagnosticoEstructurado = diagnosticoEstructurado;
              else delete next.diagnosticoEstructurado;
              return next;
            })
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {soapSections.map((sec) => (
          <div
            key={sec.key}
            className={`flex flex-col rounded-2xl border p-4 transition-all ${sec.bgColor} ${sec.borderColor}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-white shadow-sm border border-slate-100">
                {sec.icon}
              </span>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">{sec.title}</h4>
                <p className="text-[10px] text-slate-400 font-medium">{sec.subtitle}</p>
              </div>
            </div>
            
            {isEditing ? (
              <textarea
                name={sec.key}
                value={editSoap[sec.key] as string}
                onChange={handleChange}
                rows={5}
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none transition-shadow focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/10"
                placeholder={`Detalles para el apartado ${sec.title}...`}
              />
            ) : (
              <p className="mt-2 flex-1 whitespace-pre-line rounded-xl border border-white/80 bg-white/70 p-3 text-sm leading-relaxed text-slate-600">
                {(visibleSoap[sec.key] as string) || <span className="italic text-slate-400">Sin registrar</span>}
              </p>
            )}
          </div>
        ))}
        </div>
      </div>
    </div>
  );
};

export default SoapViewer;
export { SoapViewer };
