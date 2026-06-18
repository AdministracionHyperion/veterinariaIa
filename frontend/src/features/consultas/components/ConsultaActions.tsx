import React from 'react';
import { useMe } from '../../tenant/hooks';
import { puedeAprobar, puedeEliminar, puedeOperarClinica } from '../../../lib/rbac';
import { CheckCircle2, Trash2, Download, MessageCircle, Mail } from 'lucide-react';
import type { Consulta, Paciente } from '../../../types';

// Barra de acciones del detalle de consulta (eliminar / guardar / aprobar / compartir).
// Extraida del god component para que el componente padre quede legible.
interface Props {
  consulta: Consulta;
  paciente: Paciente;
  isDeleting: boolean;
  isSavingDatos: boolean;
  isApproving: boolean;
  isSendingWhatsApp: boolean;
  isSendingEmail: boolean;
  onDelete: () => void;
  onSaveDatos: () => void;
  onApprove: () => void;
  onSendWhatsApp: () => void;
  onSendEmail: () => void;
  onDownloadPDF: () => void;
}

const ConsultaActions: React.FC<Props> = ({
  consulta,
  paciente,
  isDeleting,
  isSavingDatos,
  isApproving,
  isSendingWhatsApp,
  isSendingEmail,
  onDelete,
  onSaveDatos,
  onApprove,
  onSendWhatsApp,
  onSendEmail,
  onDownloadPDF,
}) => {
  const { data: me } = useMe();
  const puedeBorrar = puedeEliminar(me ?? null);
  const puedeAprobarConsulta = puedeAprobar(me ?? null);
  const puedeGuardarDatos = puedeOperarClinica(me ?? null);

  return (
  <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
    {consulta.estado === 'borrador' && puedeBorrar && (
      <button
        onClick={onDelete}
        disabled={isDeleting}
        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" />
        {isDeleting ? 'Eliminando...' : 'Eliminar'}
      </button>
    )}

    {consulta.estado === 'borrador' && puedeGuardarDatos && (
      <button
        onClick={onSaveDatos}
        disabled={isSavingDatos}
        className="flex items-center justify-center gap-2 rounded-xl bg-white border border-[#0F6E56]/20 px-4 py-2.5 text-sm font-bold text-[#0F6E56] hover:bg-[#0F6E56]/5 transition-all disabled:opacity-50"
      >
        <CheckCircle2 className="h-4 w-4" />
        {isSavingDatos ? 'Guardando...' : 'Guardar Cambios'}
      </button>
    )}

    {consulta.estado === 'aprobada' && (
      <>
        <button
          onClick={onSendWhatsApp}
          disabled={isSendingWhatsApp}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/20 px-4 py-2.5 text-sm font-bold text-[#128C7E] transition-all disabled:opacity-50"
        >
          <MessageCircle className="h-4 w-4" />
          {isSendingWhatsApp ? 'Enviando...' : 'Enviar WhatsApp'}
        </button>
        {paciente?.propietario?.email && (
          <button
            onClick={onSendEmail}
            disabled={isSendingEmail}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-4 py-2.5 text-sm font-bold text-indigo-600 transition-all disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            {isSendingEmail ? 'Enviando...' : 'Enviar por Email'}
          </button>
        )}
        <button
          onClick={onDownloadPDF}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#0F6E56]/10 hover:bg-[#0F6E56]/20 border border-[#0F6E56]/10 px-4 py-2.5 text-sm font-bold text-[#0F6E56] transition-all"
        >
          <Download className="h-4 w-4" />
          Descargar PDF
        </button>
      </>
    )}

    {consulta.estado !== 'aprobada' && consulta.soap && puedeAprobarConsulta && (
      <button
        onClick={onApprove}
        disabled={isApproving}
        className="flex items-center justify-center gap-2 rounded-xl bg-[#0F6E56] hover:bg-[#0c5945] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#0F6E56]/20 transition-all disabled:opacity-50"
      >
        <CheckCircle2 className="h-5 w-5" />
        {isApproving ? 'Aprobando...' : 'Aprobar Consulta'}
      </button>
    )}
  </div>
  );
};

export default ConsultaActions;
