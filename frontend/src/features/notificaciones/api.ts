import { apiClient } from '../../lib/apiClient';

export interface Notificacion {
  id: string;
  tipo: string;
  titulo: string;
  cuerpo: string;
  leida: boolean;
}

export const listarNotificaciones = async (soloNoLeidas = false): Promise<Notificacion[]> => {
  const res = await apiClient.get<Notificacion[]>('/v1/notificaciones', {
    params: soloNoLeidas ? { noLeidas: 'true' } : undefined,
  });
  return res.data ?? [];
};

export const marcarNotificacionLeida = async (id: string): Promise<void> => {
  await apiClient.patch(`/v1/notificaciones/${id}/leida`);
};
