import { apiClient } from '../../lib/apiClient';
import { toDate } from '../../lib/mappers';
import type { Brigada, BrigadaAtencion, BrigadaConsolidado } from '../../types';

const mapBrigadaApi = (data: Brigada): Brigada =>
  ({ ...data, creadoEn: data.creadoEn ? toDate(data.creadoEn) : new Date() }) as Brigada;

const mapAtencionApi = (data: BrigadaAtencion): BrigadaAtencion =>
  ({ ...data, creadoEn: data.creadoEn ? toDate(data.creadoEn) : undefined }) as BrigadaAtencion;

export const listarBrigadas = async (uid: string): Promise<Brigada[]> => {
  void uid;
  const res = await apiClient.get<Brigada[]>('/v1/brigadas');
  const list = (res.data ?? []).map((b) => mapBrigadaApi(b));
  list.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  return list;
};

export const obtenerBrigada = async (id: string, uid: string): Promise<Brigada | null> => {
  void uid;
  try {
    const res = await apiClient.get<Brigada>(`/v1/brigadas/${id}`);
    return mapBrigadaApi(res.data);
  } catch {
    return null;
  }
};

export const crearBrigada = async (
  uid: string,
  nuevaBrigada: Omit<Brigada, 'creadoEn'>,
): Promise<Brigada> => {
  void uid;
  const res = await apiClient.post<Brigada>('/v1/brigadas', {
    ...nuevaBrigada,
    veterinarioIds: nuevaBrigada.veterinarioIds ?? [],
  });
  return mapBrigadaApi(res.data);
};

export const actualizarBrigadaDoc = async (
  id: string,
  campos: Partial<Brigada>,
): Promise<void> => {
  const payload = { ...campos };
  delete payload.id;
  delete payload.creadoEn;
  await apiClient.patch(`/v1/brigadas/${id}`, payload);
};

export interface RegistrarAtencionBrigadaInput {
  pacienteId?: string;
  consultaId?: string;
  veterinarioId?: string;
  motivo: string;
  notas?: string;
  especie?: string;
  fechaHora?: string;
}

export const listarAtencionesBrigada = async (brigadaId: string): Promise<BrigadaAtencion[]> => {
  const res = await apiClient.get<BrigadaAtencion[]>(`/v1/brigadas/${brigadaId}/atenciones`);
  return (res.data ?? []).map((a) => mapAtencionApi(a));
};

export const registrarAtencionBrigada = async (
  brigadaId: string,
  input: RegistrarAtencionBrigadaInput,
): Promise<BrigadaAtencion> => {
  const res = await apiClient.post<BrigadaAtencion>(`/v1/brigadas/${brigadaId}/atenciones`, input);
  return mapAtencionApi(res.data);
};

export const obtenerConsolidadoBrigada = async (brigadaId: string): Promise<BrigadaConsolidado> => {
  const res = await apiClient.get<BrigadaConsolidado>(`/v1/brigadas/${brigadaId}/consolidado`);
  return res.data;
};
