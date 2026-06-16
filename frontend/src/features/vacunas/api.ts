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

const basePath = (pacienteId: string) => `/v1/pacientes/${pacienteId}/vacunas`;

export const listarVacunasPaciente = async (pacienteId: string): Promise<Vacuna[]> => {
  const res = await apiClient.get<Vacuna[]>(basePath(pacienteId));
  return res.data ?? [];
};

export const crearVacuna = async (input: {
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
}): Promise<Vacuna> => {
  const { pacienteId, ...body } = input;
  const res = await apiClient.post<Vacuna>(basePath(pacienteId), body);
  return res.data;
};

export const actualizarVacuna = async (
  pacienteId: string,
  vacunaId: string,
  campos: Partial<Pick<Vacuna, 'nombre' | 'aplicada' | 'proximaDosis'>>,
): Promise<Vacuna> => {
  const res = await apiClient.patch<Vacuna>(`${basePath(pacienteId)}/${vacunaId}`, campos);
  return res.data;
};

export const eliminarVacuna = async (
  pacienteId: string,
  vacunaId: string,
): Promise<void> => {
  await apiClient.delete(`${basePath(pacienteId)}/${vacunaId}`);
};

export const vacunasPendientes = async (): Promise<number> => {
  const res = await apiClient.get<{ proximas: number }>('/v1/vacunas/pendientes');
  return res.data?.proximas ?? 0;
};

export const etiquetaEstadoVacuna = (estado?: EstadoVacuna): string => {
  switch (estado) {
    case 'proxima':
      return 'Próxima';
    case 'vencida':
      return 'Vencida';
    case 'al_dia':
    default:
      return 'Al día';
  }
};

export const fechaVacuna = (v: Vacuna): string | undefined => v.aplicada ?? v.proximaDosis;

export const toDateInput = (iso?: string): string => (iso ? iso.slice(0, 10) : '');
