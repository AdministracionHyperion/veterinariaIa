import { apiClient } from '../../lib/apiClient';
import { toDate } from '../../lib/mappers';
import { stripUndefinedFields } from '../../lib/firestoreData';
import type { Consulta } from '../../types';

// Acceso a datos de consultas. Todo flujo funcional pasa por /v1 para que la API
// aplique RBAC, consumo, auditoria y asignacion de numero HC.

const mapConsultaApi = (consulta: Consulta): Consulta => ({
  ...consulta,
  fechaHora: toDate(consulta.fechaHora),
  creadoEn: toDate(consulta.creadoEn),
});

export const listarConsultasPorPaciente = async (
  uid: string,
  pacienteId: string,
): Promise<Consulta[]> => {
  void uid;
  const res = await apiClient.get<Consulta[]>(`/v1/consultas?pacienteId=${encodeURIComponent(pacienteId)}`);
  return (res.data ?? []).map(mapConsultaApi);
};

export const listarTodasConsultas = async (uid: string): Promise<Consulta[]> => {
  void uid;
  const res = await apiClient.get<Consulta[]>('/v1/consultas');
  return (res.data ?? []).map(mapConsultaApi);
};

export const obtenerConsulta = async (id: string, uid: string): Promise<Consulta | null> => {
  void uid;
  try {
    const res = await apiClient.get<Consulta>(`/v1/consultas/${id}`);
    return res.data ? mapConsultaApi(res.data) : null;
  } catch {
    return null;
  }
};

export const crearConsultaDoc = async (
  uid: string,
  pacienteId: string,
  numeroHC?: string,
  citaId?: string,
): Promise<string> => {
  void uid;
  void numeroHC;
  const body: { pacienteId: string; citaId?: string } = { pacienteId };
  if (citaId) body.citaId = citaId;
  const res = await apiClient.post<Consulta>('/v1/consultas', body);
  return res.data?.id ?? '';
};

/**
 * Actualiza una consulta por /v1. La aprobacion final no usa este metodo: debe
 * pasar por aprobarConsultaDoc para activar consumo, HC, historia y auditoria.
 */
export const actualizarConsultaDoc = async (
  id: string,
  campos: Partial<Consulta>,
): Promise<void> => {
  const body = stripUndefinedFields(campos as Record<string, unknown>);
  await apiClient.patch(`/v1/consultas/${id}`, body);
};

export interface AprobarConsultaResult {
  estado: 'aprobada';
  numeroHC?: string;
}

/** Aprobacion final: endpoint dedicado de API con consumo, auditoria y peso/talla. */
export const aprobarConsultaDoc = async (id: string): Promise<AprobarConsultaResult> => {
  const res = await apiClient.post<AprobarConsultaResult>(`/v1/consultas/${id}/aprobar`);
  return {
    estado: res.data?.estado ?? 'aprobada',
    ...(res.data?.numeroHC ? { numeroHC: res.data.numeroHC } : {}),
  };
};

export const eliminarConsultaDoc = async (id: string): Promise<void> => {
  await apiClient.delete(`/v1/consultas/${id}`);
};
