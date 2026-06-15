import { useQuery } from '@tanstack/react-query';
import { obtenerMe, type MeProfile } from './api';

export type Me = MeProfile;

// Identidad + claims + perfil veterinario (de /v1/me). Si la API no responde, devolvemos rol null
// (la app sigue funcionando en modo legacy). No reintenta para no bloquear la UI.
export function useMe() {
  return useQuery<Me>({
    queryKey: ['me'],
    queryFn: obtenerMe,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
