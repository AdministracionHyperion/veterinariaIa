import { apiClient } from '../../lib/apiClient';

export interface Metricas {
  alcance: 'global' | 'entidad' | 'individual';
  pacientes: number;
  consultas: number;
  citas: number;
  vacunas: number;
}

export const obtenerMetricas = async (): Promise<Metricas> => {
  const res = await apiClient.get<Metricas>('/v1/metricas');
  return res.data;
};

export interface ConsumoActual {
  periodo: string;
  usados: number;
  limite: number;
  restante: number;
  porcentaje: number;
  alcanzo80: boolean;
  bloqueado: boolean;
}

export const obtenerConsumo = async (): Promise<ConsumoActual> => {
  const res = await apiClient.get<ConsumoActual>('/v1/consumo');
  return res.data;
};
