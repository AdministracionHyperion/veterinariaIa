import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from './auth-user.interface';

// El dueño de VetIA (superadmin) tiene supervision cross-tenant.
export function esSuperadmin(user: AuthUser): boolean {
  return user.rol === 'superadmin';
}

// Misma logica que firestore.rules pero del lado de la API (que usa Admin SDK y se
// salta las reglas, asi que el chequeo lo hacemos a mano). Regla: superadmin pasa
// siempre; si el usuario tiene orgId, debe coincidir con el del doc; si no (legacy),
// cae a veterinarioId == uid.
export function puedeAccederDoc(
  user: AuthUser,
  doc: { orgId?: string; veterinarioId?: string },
): boolean {
  if (esSuperadmin(user)) return true;
  if (user.orgId && doc.orgId) {
    return user.orgId === doc.orgId;
  }
  // fallback legacy: dueño por veterinarioId.
  return !!doc.veterinarioId && doc.veterinarioId === user.uid;
}

export function assertAcceso(
  user: AuthUser,
  doc: { orgId?: string; veterinarioId?: string },
): void {
  if (!puedeAccederDoc(user, doc)) {
    throw new ForbiddenException('No tienes acceso a este recurso (otro tenant/dueño).');
  }
}

// Brigadas: tenant por orgId; legacy por veterinarioIds[].
export function puedeAccederBrigada(
  user: AuthUser,
  doc: { orgId?: string; veterinarioIds?: string[] },
): boolean {
  if (esSuperadmin(user)) return true;
  if (user.orgId && doc.orgId) {
    return user.orgId === doc.orgId;
  }
  const vIds = Array.isArray(doc.veterinarioIds) ? doc.veterinarioIds : [];
  return vIds.includes(user.uid);
}

export function assertAccesoBrigada(
  user: AuthUser,
  doc: { orgId?: string; veterinarioIds?: string[] },
): void {
  if (!puedeAccederBrigada(user, doc)) {
    throw new ForbiddenException('No tienes acceso a este recurso (otro tenant/dueño).');
  }
}

// Clave de particion para contadores/recursos: preferimos orgId; si no hay, usamos
// el vet como tenant implicito para no caer todos en el mismo doc global.
export function particionTenant(user: AuthUser, doc?: { orgId?: string; veterinarioId?: string }): string {
  const orgId = user.orgId ?? doc?.orgId;
  if (orgId) return orgId;
  const vet = doc?.veterinarioId ?? user.uid;
  return `vet_${vet}`;
}
