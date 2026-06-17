import { apiClient } from '../../lib/apiClient';

export interface Plan {
  id: string;
  nombre: string;
  precioMensualCOP: number;
  precioAnualCOP: number;
  asientosMax: number;
  limiteHistoriasMes: number;
  historiasGratisTrial: number;
  tipo: 'individual' | 'entidad' | 'ambos';
  activo: boolean;
}

export const listarPlanes = async (): Promise<Plan[]> => {
  const res = await apiClient.get<Plan[]>('/v1/planes');
  return res.data ?? [];
};

export const crearPlan = async (plan: Omit<Plan, 'id'>): Promise<Plan> => {
  const res = await apiClient.post<Plan>('/v1/planes', plan);
  return res.data;
};

export const actualizarPlan = async (id: string, plan: Partial<Plan>): Promise<Plan> => {
  const res = await apiClient.patch<Plan>(`/v1/planes/${id}`, plan);
  return res.data;
};

export const miSuscripcion = async () => {
  const res = await apiClient.get('/v1/suscripciones/me');
  return res.data;
};

export const extenderTrial = async (id: string, dias = 7) => {
  const res = await apiClient.post(`/v1/suscripciones/${id}/extender-trial`, { dias });
  return res.data;
};

export const cambiarEstadoSuscripcion = async (id: string, estado: string) => {
  const res = await apiClient.patch(`/v1/suscripciones/${id}/estado`, { estado });
  return res.data;
};

export type CicloFacturacion = 'mensual' | 'anual';

export interface CheckoutRequest {
  planId: string;
  ciclo?: CicloFacturacion;
}

export interface CheckoutData {
  reference: string;
  amountInCents: number;
  currency: string;
  publicKey: string;
  signature: string;
  planId: string;
  subscriptionId: string;
}

export const crearCheckout = async (input: CheckoutRequest): Promise<CheckoutData> => {
  const res = await apiClient.post<CheckoutData>('/v1/pagos/checkout', input);
  return res.data;
};

export const listarPagos = async () => {
  const res = await apiClient.get('/v1/pagos');
  return res.data;
};
