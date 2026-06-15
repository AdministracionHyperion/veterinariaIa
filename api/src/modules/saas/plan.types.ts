import { EstadoSuscripcion } from './suscripcion.state';

export type TipoPlan = 'individual' | 'entidad' | 'ambos';

export interface PlanDoc {
  id: string;
  nombre: string;
  descripcion?: string;
  precioMensualCOP: number;
  precioAnualCOP: number;
  asientosMax: number;
  limiteHistoriasMes: number;
  historiasGratisTrial: number;
  tipo: TipoPlan;
  activo: boolean;
}

export interface SuscripcionDoc {
  id: string;
  orgId?: string;
  veterinarioId?: string;
  planId: string;
  estado: EstadoSuscripcion;
  // limite efectivo (cacheado del plan al momento de asignar, para no releer siempre).
  limiteHistoriasMes?: number;
  asientosMax?: number;
  trialHasta?: string;
  vigenteHasta?: string;
  creadoEn?: unknown;
}

// Limite por defecto cuando no hay suscripcion configurada (trial inicial).
export const LIMITE_TRIAL_DEFECTO = 30;
