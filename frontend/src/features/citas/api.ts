import { apiClient } from '../../lib/apiClient';

export type EstadoCita = 'programada' | 'realizada' | 'cancelada' | 'no_asistio';

export interface Cita {
  id: string;
  titulo: string;
  fecha: string;
  estado: EstadoCita;
  pacienteId?: string;
  notas?: string;
}

export const listarCitas = async (): Promise<Cita[]> => {
  const res = await apiClient.get<Cita[]>('/v1/citas');
  return res.data ?? [];
};

export const crearCita = async (input: {
  titulo: string;
  fecha: string;
  pacienteId?: string;
  notas?: string;
}): Promise<Cita> => {
  const res = await apiClient.post<Cita>('/v1/citas', input);
  return res.data;
};

export const cambiarEstadoCita = async (id: string, estado: EstadoCita): Promise<Cita> => {
  const res = await apiClient.patch<Cita>(`/v1/citas/${id}/estado`, { estado });
  return res.data;
};
