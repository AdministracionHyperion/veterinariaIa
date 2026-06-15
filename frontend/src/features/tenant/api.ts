import { apiClient } from '../../lib/apiClient';

export interface Miembro {
  uid: string;
  rol: 'admin' | 'vet' | 'asistente';
  bloqueado: boolean;
}

export const crearInvitacion = async (
  orgId: string,
  email: string,
  rol: 'admin' | 'vet' | 'asistente',
): Promise<{ token: string; expiraEn: string }> => {
  const res = await apiClient.post<{ token: string; expiraEn: string }>('/v1/invitaciones', {
    orgId,
    email,
    rol,
  });
  return res.data;
};

export const aceptarInvitacion = async (token: string): Promise<{ orgId: string; rol: string }> => {
  const res = await apiClient.post<{ orgId: string; rol: string }>('/v1/invitaciones/aceptar', {
    token,
  });
  return res.data;
};

export const listarMiembros = async (orgId: string): Promise<Miembro[]> => {
  const res = await apiClient.get<Miembro[]>(`/v1/organizaciones/${orgId}/miembros`);
  return res.data ?? [];
};

export const setBloqueoMiembro = async (
  orgId: string,
  uid: string,
  bloqueado: boolean,
): Promise<void> => {
  await apiClient.patch(`/v1/organizaciones/${orgId}/miembros/${uid}/bloqueo`, { bloqueado });
};

export const obtenerMe = async () => {
  const res = await apiClient.get('/v1/me');
  return res.data;
};
