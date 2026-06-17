// Matriz de modulos por rol. V2 usa roles explicitos; legacy se conserva:
// `admin` => Admin Entidad, `vet` => Veterinario. `asistente` queda legacy
// deprecated y no se normaliza a ningun rol canonico V2.
export type Rol =
  | 'superadmin'
  | 'admin'
  | 'admin_entidad'
  | 'admin_veterinaria'
  | 'vet'
  | 'veterinario'
  | 'asistente';

export const ROLES_CANONICOS = [
  'superadmin',
  'admin_entidad',
  'admin_veterinaria',
  'veterinario',
] as const;

export type RolCanonico = (typeof ROLES_CANONICOS)[number];

export type Modulo =
  | 'entidades'
  | 'veterinarias'
  | 'veterinarios'
  | 'equipo'
  | 'planes'
  | 'consumo'
  | 'pacientes'
  | 'consultaIA'
  | 'pdf'
  | 'agenda'
  | 'vacunas'
  | 'metricas'
  | 'notificaciones'
  | 'auditoria'
  | 'configuracion'
  | 'soporte';

export type Nivel = 'total' | 'parcial' | 'restringido' | 'limitado';
export type NavIcon =
  | 'dashboard'
  | 'pacientes'
  | 'agenda'
  | 'brigadas'
  | 'nuevo'
  | 'entidad'
  | 'veterinaria'
  | 'suscripcion'
  | 'soporte';

export interface RoleModule {
  id: string;
  label: string;
  description: string;
  path: string;
  modulo: Modulo;
  icon: NavIcon;
  roles: RolCanonico[];
  badge?: string;
}

export function normalizarRol(rol: Rol | null | undefined): RolCanonico | null {
  switch (rol) {
    case 'superadmin':
      return 'superadmin';
    case 'admin':
    case 'admin_entidad':
      return 'admin_entidad';
    case 'admin_veterinaria':
      return 'admin_veterinaria';
    case 'vet':
    case 'veterinario':
      return 'veterinario';
    default:
      return null;
  }
}

export const MATRIZ: Record<Modulo, Record<RolCanonico, Nivel>> = {
  entidades: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'restringido',
    veterinario: 'restringido',
  },
  veterinarias: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'parcial',
    veterinario: 'restringido',
  },
  veterinarios: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'total',
    veterinario: 'restringido',
  },
  equipo: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'total',
    veterinario: 'restringido',
  },
  planes: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'parcial',
    veterinario: 'restringido',
  },
  consumo: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'total',
    veterinario: 'parcial',
  },
  pacientes: {
    superadmin: 'parcial',
    admin_entidad: 'parcial',
    admin_veterinaria: 'total',
    veterinario: 'total',
  },
  consultaIA: {
    superadmin: 'parcial',
    admin_entidad: 'restringido',
    admin_veterinaria: 'parcial',
    veterinario: 'total',
  },
  pdf: {
    superadmin: 'parcial',
    admin_entidad: 'parcial',
    admin_veterinaria: 'total',
    veterinario: 'total',
  },
  agenda: {
    superadmin: 'parcial',
    admin_entidad: 'parcial',
    admin_veterinaria: 'total',
    veterinario: 'total',
  },
  vacunas: {
    superadmin: 'parcial',
    admin_entidad: 'parcial',
    admin_veterinaria: 'total',
    veterinario: 'total',
  },
  metricas: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'parcial',
    veterinario: 'parcial',
  },
  notificaciones: {
    superadmin: 'total',
    admin_entidad: 'total',
    admin_veterinaria: 'total',
    veterinario: 'total',
  },
  auditoria: {
    superadmin: 'total',
    admin_entidad: 'parcial',
    admin_veterinaria: 'limitado',
    veterinario: 'limitado',
  },
  configuracion: {
    superadmin: 'total',
    admin_entidad: 'parcial',
    admin_veterinaria: 'parcial',
    veterinario: 'restringido',
  },
  soporte: {
    superadmin: 'total',
    admin_entidad: 'restringido',
    admin_veterinaria: 'restringido',
    veterinario: 'restringido',
  },
};

export function nivelAcceso(modulo: Modulo, rol: Rol | null | undefined): Nivel {
  const canonico = normalizarRol(rol);
  if (!canonico) return 'restringido';
  return MATRIZ[modulo][canonico];
}

export function puedeVerModulo(modulo: Modulo, rol: Rol | null | undefined): boolean {
  return nivelAcceso(modulo, rol) !== 'restringido';
}

export const MENSAJE_SIN_PERMISO_ELIMINAR = 'Tu rol no permite eliminar registros.';
export const MENSAJE_SIN_PERMISO_APROBAR =
  'Solo veterinarios o administradores pueden aprobar historias clinicas.';

export function puedeEliminar(rol: Rol | null | undefined): boolean {
  return normalizarRol(rol) !== null;
}

export function puedeAprobar(rol: Rol | null | undefined): boolean {
  if (!rol) return false;
  if (rol === 'admin') return true;
  return ['superadmin', 'admin_veterinaria', 'veterinario'].includes(normalizarRol(rol) ?? '');
}

export function rolLabel(rol: Rol | null | undefined): string {
  switch (normalizarRol(rol)) {
    case 'superadmin':
      return 'Super Admin';
    case 'admin_entidad':
      return 'Admin Entidad';
    case 'admin_veterinaria':
      return 'Admin Veterinaria';
    case 'veterinario':
      return 'Veterinario';
    default:
      return rol === 'asistente' ? 'Rol legacy' : 'Invitado';
  }
}

const ROLE_MODULES: RoleModule[] = [
  {
    id: 'soporte',
    label: 'Soporte plataforma',
    description: 'Planes, pagos, auditoria y soporte global de Vethos AI.',
    path: '/admin',
    modulo: 'soporte',
    icon: 'soporte',
    roles: ['superadmin'],
    badge: 'Global',
  },
  {
    id: 'entidad',
    label: 'Vista entidad',
    description: 'Gestion consolidada de veterinarias, equipos, consumo y metricas.',
    path: '/entidad',
    modulo: 'entidades',
    icon: 'entidad',
    roles: ['admin_entidad'],
    badge: 'Entidad',
  },
  {
    id: 'veterinarias',
    label: 'Veterinarias',
    description: 'Sedes, hospitales y equipos vinculados a la cuenta.',
    path: '/veterinaria',
    modulo: 'veterinarias',
    icon: 'veterinaria',
    roles: ['admin_entidad', 'admin_veterinaria'],
    badge: 'Gestion',
  },
  {
    id: 'pacientes',
    label: 'Pacientes',
    description: 'Historias clinicas, propietarios y seguimiento operativo.',
    path: '/pacientes',
    modulo: 'pacientes',
    icon: 'pacientes',
    roles: ['admin_veterinaria', 'veterinario'],
  },
  {
    id: 'agenda',
    label: 'Agenda',
    description: 'Citas del dia, seguimiento y atencion programada.',
    path: '/agenda',
    modulo: 'agenda',
    icon: 'agenda',
    roles: ['admin_entidad', 'admin_veterinaria', 'veterinario'],
  },
  {
    id: 'brigadas',
    label: 'Brigadas',
    description: 'Jornadas clinicas y atenciones agrupadas.',
    path: '/brigadas',
    modulo: 'agenda',
    icon: 'brigadas',
    roles: ['admin_entidad', 'admin_veterinaria', 'veterinario'],
  },
  {
    id: 'nueva-consulta',
    label: 'Nueva consulta',
    description: 'Flujo clinico con audio, SOAP e historia medica.',
    path: '/pacientes',
    modulo: 'consultaIA',
    icon: 'nuevo',
    roles: ['admin_veterinaria', 'veterinario'],
    badge: 'Clinico',
  },
  {
    id: 'nuevo-paciente',
    label: 'Nuevo paciente',
    description: 'Registro operativo de pacientes dentro de la cuenta.',
    path: '/pacientes/nuevo',
    modulo: 'pacientes',
    icon: 'nuevo',
    roles: ['admin_veterinaria', 'veterinario'],
  },
  {
    id: 'suscripcion',
    label: 'Suscripcion',
    description: 'Consumo, cupos y estado del plan heredado o propio.',
    path: '/suscripcion',
    modulo: 'planes',
    icon: 'suscripcion',
    roles: ['admin_entidad', 'admin_veterinaria'],
    badge: 'Plan',
  },
];

export function modulosInicioPorRol(rol: Rol | null | undefined): RoleModule[] {
  const canonico = normalizarRol(rol);
  if (!canonico) return [];
  return ROLE_MODULES.filter((m) => m.roles.includes(canonico) && puedeVerModulo(m.modulo, canonico));
}

export function navItemsForRole(rol: Rol | null | undefined): RoleModule[] {
  const canonico = normalizarRol(rol);
  if (!canonico) return [];
  const base: RoleModule = {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Inicio operativo por rol.',
    path: '/',
    modulo: 'notificaciones',
    icon: 'dashboard',
    roles: ['superadmin', 'admin_entidad', 'admin_veterinaria', 'veterinario'],
  };
  const visible = modulosInicioPorRol(canonico).filter((m) =>
    ['soporte', 'entidad', 'veterinarias', 'pacientes', 'agenda', 'brigadas', 'nuevo-paciente', 'suscripcion'].includes(m.id),
  );
  return [base, ...visible];
}
