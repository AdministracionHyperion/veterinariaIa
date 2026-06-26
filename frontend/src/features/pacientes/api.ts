import { apiClient } from '../../lib/apiClient';
import type { Paciente } from '../../types';

// Acceso a datos de pacientes. Los flujos funcionales se resuelven exclusivamente
// por /v1 para que el aislamiento tenant/RBAC viva en la API.

export const listarPacientes = async (uid: string): Promise<Paciente[]> => {
  void uid;
  const res = await apiClient.get<Paciente[]>('/v1/pacientes');
  return res.data ?? [];
};

export const obtenerPaciente = async (id: string, uid: string): Promise<Paciente | null> => {
  void uid;
  const res = await apiClient.get<Paciente>(`/v1/pacientes/${id}`);
  return res.data ?? null;
};

export const crearPaciente = async (
  _uid: string,
  nuevoPaciente: Omit<Paciente, 'veterinarioId' | 'creadoEn'>
): Promise<Paciente> => {
  const res = await apiClient.post<Paciente>('/v1/pacientes', nuevoPaciente);
  return res.data;
};

export const actualizarPacienteDoc = async (
  id: string,
  campos: Partial<Paciente>
): Promise<void> => {
  await apiClient.patch(`/v1/pacientes/${id}`, campos);
};

export const eliminarPaciente = async (id: string): Promise<void> => {
  await apiClient.delete(`/v1/pacientes/${id}`);
};
