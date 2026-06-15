import { useQuery } from '@tanstack/react-query';
import { obtenerMe } from './api';
import type { Rol } from '../../lib/rbac';

export interface Me {
  uid: string;
  email: string | null;
  orgId: string | null;
  rol: Rol | null;
}

// Identidad + claims del usuario (de /v1/me). Si la API no responde, devolvemos rol null
// (la app sigue funcionando en modo legacy). No reintenta para no bloquear la UI.
export function useMe() {
  return useQuery<Me>({
    queryKey: ['me'],
    queryFn: () => obtenerMe() as Promise<Me>,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
