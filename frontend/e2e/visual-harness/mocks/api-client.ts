import { currentFixture } from '../fixtures';

interface MockResponse<T> {
  data: T;
  status: number;
}

function response<T>(data: T): MockResponse<T> {
  return { data, status: 200 };
}

function pathOf(url: string): string {
  try {
    return new URL(url, 'http://visual-harness.local').pathname;
  } catch {
    return url.split('?')[0] ?? url;
  }
}

async function get<T>(url: string): Promise<MockResponse<T>> {
  const fixture = currentFixture();
  const path = pathOf(url);

  if (path === '/v1/metricas') return response(fixture.metricas as T);
  if (path === '/v1/consumo') return response(fixture.consumo as T);
  if (path === '/v1/citas/proximas-2h') return response(fixture.citasProximas2h as T);
  if (path === '/v1/citas') return response(fixture.citas as T);
  if (path === '/v1/vacunas/pendientes') return response(fixture.vacunasPendientes as T);
  if (path === '/v1/suscripciones/me') return response(fixture.suscripcion as T);
  if (path === '/v1/pacientes') return response(fixture.pacientes as T);
  if (path === '/v1/consultas') return response(fixture.consultas as T);
  if (path === '/v1/pagos/me') return response({ cartera: { estado: 'al_dia', diasVencido: 0, requierePago: false }, recibos: [] } as T);
  if (path === '/v1/pagos/config/me') {
    return response({
      planOwnerId: fixture.profile.planOwnerId ?? 'visual-owner',
      planOwnerType: fixture.profile.planOwnerType ?? 'entidad',
      provider: 'wompi',
      estado: 'deshabilitado',
      checkoutDisponible: false,
      puedeConfigurar: false,
    } as T);
  }

  return response({} as T);
}

async function mutate<T>(): Promise<MockResponse<T>> {
  return response({} as T);
}

const interceptor = { use: () => 0, eject: () => undefined };

export const API_BASE_URL = '';
export const AUTH_ERROR_EVENT = 'vetia:auth-error';

export const apiClient = {
  get,
  post: mutate,
  patch: mutate,
  put: mutate,
  delete: mutate,
  interceptors: {
    request: interceptor,
    response: interceptor,
  },
};

export const setAuthErrorHandler = () => undefined;
export const requestFreshIdToken = () => undefined;
export const apiHealth = async () => true;
