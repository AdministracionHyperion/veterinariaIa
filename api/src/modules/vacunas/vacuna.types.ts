import type { AccountTypeV2, PlanOwnerTypeV2 } from '../../common/auth/auth-user.interface';

export type EstadoVacuna = 'al_dia' | 'proxima' | 'vencida';

export const VENTANA_PROXIMA_DIAS = 30;

const MS_DIA = 24 * 60 * 60 * 1000;

export function calcularEstadoVacuna(
  proximaDosis: string | undefined | null,
  hoy: Date = new Date(),
  ventanaDias: number = VENTANA_PROXIMA_DIAS,
): EstadoVacuna {
  if (!proximaDosis) return 'al_dia';
  const prox = new Date(proximaDosis);
  if (Number.isNaN(prox.getTime())) return 'al_dia';
  const diffDias = Math.floor((prox.getTime() - hoy.getTime()) / MS_DIA);
  if (diffDias < 0) return 'vencida';
  if (diffDias <= ventanaDias) return 'proxima';
  return 'al_dia';
}

export interface VacunaDoc {
  id: string;
  orgId?: string;
  veterinarioId?: string;
  accountType?: AccountTypeV2;
  accountId?: string;
  entidadId?: string;
  veterinariaId?: string;
  planOwnerType?: PlanOwnerTypeV2;
  planOwnerId?: string;
  membershipId?: string;
  legacyOrgId?: string;
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
  notas?: string;
  estado?: EstadoVacuna;
  creadoEn?: unknown;
}
