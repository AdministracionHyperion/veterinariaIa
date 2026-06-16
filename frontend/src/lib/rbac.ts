// Matriz de modulos por rol (PDF §3.3). Nivel de acceso por modulo y rol; para la
// NAVEGACION y los guards de ruta nos interesa si el modulo es VISIBLE (cualquier nivel
// distinto de 'restringido' lo es).
export type Rol = 'superadmin' | 'admin' | 'vet' | 'asistente';
export type Modulo =
  | 'entidades'
  | 'veterinarios'
  | 'planes'
  | 'pacientes'
  | 'consultaIA'
  | 'pdf'
  | 'agenda'
  | 'vacunas'
  | 'metricas'
  | 'notificaciones'
  | 'auditoria'
  | 'configuracion';

export type Nivel = 'total' | 'parcial' | 'restringido' | 'limitado';

// superadmin (dueño VetIA), admin (entidad), vet (veterinario). asistente ~ vet sin borrar.
export const MATRIZ: Record<Modulo, Record<Rol, Nivel>> = {
  entidades: { superadmin: 'total', admin: 'parcial', vet: 'restringido', asistente: 'restringido' },
  veterinarios: { superadmin: 'total', admin: 'total', vet: 'restringido', asistente: 'restringido' },
  planes: { superadmin: 'total', admin: 'total', vet: 'restringido', asistente: 'restringido' },
  pacientes: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  consultaIA: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  pdf: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  agenda: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  vacunas: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  metricas: { superadmin: 'total', admin: 'parcial', vet: 'parcial', asistente: 'parcial' },
  notificaciones: { superadmin: 'total', admin: 'total', vet: 'total', asistente: 'total' },
  auditoria: { superadmin: 'total', admin: 'parcial', vet: 'limitado', asistente: 'limitado' },
  configuracion: { superadmin: 'total', admin: 'parcial', vet: 'restringido', asistente: 'restringido' },
};

export function nivelAcceso(modulo: Modulo, rol: Rol): Nivel {
  return MATRIZ[modulo][rol];
}

// ¿El modulo es visible para el rol? Restringido => no se muestra en navegacion.
export function puedeVerModulo(modulo: Modulo, rol: Rol | null | undefined): boolean {
  if (!rol) return false;
  return MATRIZ[modulo][rol] !== 'restringido';
}

export const MENSAJE_SIN_PERMISO_ELIMINAR = 'Tu rol no permite eliminar registros.';
export const MENSAJE_SIN_PERMISO_APROBAR =
  'Solo veterinarios o administradores pueden aprobar historias clínicas.';

// admin, vet y superadmin pueden eliminar donde la API lo permite; asistente no.
export function puedeEliminar(rol: Rol | null | undefined): boolean {
  if (!rol) return false;
  return rol !== 'asistente';
}

// Aprobar historias: vet, admin y superadmin; asistente no.
export function puedeAprobar(rol: Rol | null | undefined): boolean {
  if (!rol) return false;
  return rol !== 'asistente';
}

export function rolLabel(rol: Rol | null | undefined): string {
  switch (rol) {
    case 'superadmin':
      return 'Super Admin';
    case 'admin':
      return 'Admin Entidad';
    case 'vet':
      return 'Veterinario';
    case 'asistente':
      return 'Asistente';
    default:
      return 'Invitado';
  }
}
