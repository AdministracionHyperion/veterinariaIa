import { apiClient } from '../../lib/apiClient';

export type PerfilRol =
  | 'superadmin'
  | 'admin'
  | 'admin_entidad'
  | 'admin_veterinaria'
  | 'vet'
  | 'veterinario'
  | 'asistente';
export type PerfilRolV2 = 'superadmin' | 'admin_entidad' | 'admin_veterinaria' | 'veterinario';

export type MiembroRol = 'admin' | 'vet';
export type MiembroRolLegacy = MiembroRol | 'asistente';

export interface Miembro {
  uid: string;
  rol: MiembroRolLegacy;
  bloqueado: boolean;
}

export interface MeProfile {
  uid: string;
  email: string | null;
  orgId: string | null;
  rol: PerfilRol | null;
  role?: PerfilRolV2 | null;
  accountId?: string | null;
  accountType?: 'vet_individual' | 'veterinaria' | 'entidad' | null;
  entidadId?: string | null;
  veterinariaId?: string | null;
  membershipId?: string | null;
  planOwnerType?: 'vet' | 'veterinaria' | 'entidad' | null;
  planOwnerId?: string | null;
  vinculoTipo?: 'staff' | 'freelance' | 'owner' | null;
  nombre: string | null;
  foto: string | null;
  telefono: string | null;
  whatsapp: string | null;
  ciudad: string | null;
  sede: string | null;
  veterinaria: string | null;
  matriculaProfesional: string | null;
  organizacionNombre: string | null;
}

export interface ActualizarPerfilInput {
  telefono?: string;
  whatsapp?: string;
  ciudad?: string;
  sede?: string;
  veterinaria?: string;
  matriculaProfesional?: string;
}

export const crearInvitacion = async (
  orgId: string,
  email: string,
  rol: MiembroRol,
): Promise<{ token: string; expiraEn: string }> => {
  const res = await apiClient.post<{ token: string; expiraEn: string }>('/v1/invitaciones', {
    orgId,
    email,
    rol,
  });
  return res.data;
};

export interface CrearInvitacionVeterinariaInput {
  email: string;
  veterinariaId: string;
  orgId?: string | null;
  entidadId?: string | null;
  planOwnerType?: 'veterinaria' | 'entidad' | null;
  planOwnerId?: string | null;
}

export const crearInvitacionVeterinaria = async (
  input: CrearInvitacionVeterinariaInput,
): Promise<{ token: string; expiraEn: string }> => {
  const res = await apiClient.post<{ token: string; expiraEn: string }>('/v1/invitaciones/v2', {
    email: input.email,
    role: 'veterinario',
    accountType: 'veterinaria',
    accountId: input.veterinariaId,
    veterinariaId: input.veterinariaId,
    orgId: input.orgId ?? undefined,
    entidadId: input.entidadId ?? undefined,
    planOwnerType: input.planOwnerType ?? 'veterinaria',
    planOwnerId: input.planOwnerId ?? input.veterinariaId,
    vinculoTipo: 'staff',
  });
  return res.data;
};

export const aceptarInvitacion = async (token: string): Promise<{ orgId: string; rol: string }> => {
  const res = await apiClient.post<{ orgId: string; rol: string }>('/v1/invitaciones/aceptar', {
    token,
  });
  return res.data;
};

export const listarMiembros = async (orgId: string): Promise<Miembro[]> => {
  const res = await apiClient.get<Miembro[]>(`/v1/organizaciones/${orgId}/miembros`);
  return res.data ?? [];
};

export const setBloqueoMiembro = async (
  orgId: string,
  uid: string,
  bloqueado: boolean,
): Promise<void> => {
  await apiClient.patch(`/v1/organizaciones/${orgId}/miembros/${uid}/bloqueo`, { bloqueado });
};

export const obtenerMe = async (): Promise<MeProfile> => {
  const res = await apiClient.get<MeProfile>('/v1/me');
  return res.data;
};

export const actualizarMe = async (input: ActualizarPerfilInput): Promise<MeProfile> => {
  const res = await apiClient.patch<MeProfile>('/v1/me', input);
  return res.data;
};
