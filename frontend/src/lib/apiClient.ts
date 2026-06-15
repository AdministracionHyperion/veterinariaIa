import axios, { type AxiosInstance } from 'axios';
import { auth } from './firebase';

// Cliente HTTP unico contra la API nueva (Strangler Fig). Mientras los feature
// flags esten apagados esto ni se usa, pero lo dejamos listo para enchufar.
//
// El interceptor agarra el Firebase ID token del usuario logueado y lo manda como
// Bearer en cada request. Asi la API puede validar identidad/permisos server-side
// (que es justo lo que el front hoy hace mal: checks de seguridad en cliente).

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  // currentUser puede ser null si todavia no resolvio el onAuthStateChanged;
  // en ese caso mandamos el request sin token y que la API responda 401.
  const currentUser = auth.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** Ping de salud de la API. Util para smoke tests / health checks. */
export const apiHealth = async (): Promise<boolean> => {
  try {
    const res = await apiClient.get('/v1/health');
    return res.status === 200;
  } catch {
    return false;
  }
};
