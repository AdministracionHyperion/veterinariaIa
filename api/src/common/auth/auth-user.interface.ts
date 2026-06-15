// Lo que cargamos en req.user despues de verificar el ID token.
export type Rol = 'admin' | 'vet' | 'asistente';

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
