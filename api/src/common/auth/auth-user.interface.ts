// Lo que cargamos en req.user despues de verificar el ID token.
// superadmin = dueño de VetIA (cross-tenant); admin = admin de una entidad/clinica;
// vet = veterinario; asistente = staff sin permisos de borrado.
export type Rol = 'superadmin' | 'admin' | 'vet' | 'asistente';

// Orden jerarquico: un rol "incluye" los permisos de los de menor nivel.
export const JERARQUIA_ROL: Record<Rol, number> = {
  superadmin: 3,
  admin: 2,
  vet: 1,
  asistente: 0,
};

export interface AuthUser {
  uid: string;
  email?: string;
  // vienen de los custom claims seteados por el backend al crear/asignar miembro.
  // pueden faltar en usuarios legacy que todavia no migraron a una org.
  orgId?: string;
  rol?: Rol;
}

import type { Request } from 'express';

// Request de Express con el usuario ya resuelto por el AuthGuard.
export interface RequestWithUser extends Request {
  user: AuthUser;
}
