import { apiClient } from '../../lib/apiClient';

export type EstadoVacuna = 'al_dia' | 'proxima' | 'vencida';

export interface Vacuna {
  id: string;
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
  estado?: EstadoVacuna;
}

export const listarVacunasPaciente = async (pacienteId: string): Promise<Vacuna[]> => {
  const res = await apiClient.get<Vacuna[]>('/v1/vacunas', { params: { pacienteId } });
  return res.data ?? [];
};

export const crearVacuna = async (input: {
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
}): Promise<Vacuna> => {
  const res = await apiClient.post<Vacuna>('/v1/vacunas', input);
  return res.data;
};

export const vacunasPendientes = async (): Promise<number> => {
  const res = await apiClient.get<{ proximas: number }>('/v1/vacunas/pendientes');
  return res.data?.proximas ?? 0;
};
