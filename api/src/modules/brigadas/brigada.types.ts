import type { AccountTypeV2, PlanOwnerTypeV2 } from '../../common/auth/auth-user.interface';

export type EstadoBrigada = 'planificada' | 'en_curso' | 'finalizada';

export interface UbicacionBrigada {
  direccion: string;
  ciudad: string;
  lat?: number;
  lng?: number;
}

export interface BrigadaDoc {
  id: string;
  nombre: string;
  fecha: string;
  ubicacion: UbicacionBrigada;
  veterinarioIds: string[];
  orgId?: string;
  accountType?: AccountTypeV2;
  accountId?: string;
  entidadId?: string;
  veterinariaId?: string;
  planOwnerType?: PlanOwnerTypeV2;
  planOwnerId?: string;
  membershipId?: string;
  legacyOrgId?: string;
  estado: EstadoBrigada;
  totalConsultas?: number;
  creadoEn?: string;
  actualizadoEn?: string;
}
