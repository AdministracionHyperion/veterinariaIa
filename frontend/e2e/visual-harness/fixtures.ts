import type { MiSuscripcionResponse } from '../../src/features/saas/api';
import type { ConsumoActual, Metricas } from '../../src/features/metricas/api';
import type { Cita as CitaApi } from '../../src/features/citas/api';
import type { RbacProfileLike } from '../../src/lib/rbac';
import type { Consulta, Paciente, Veterinario } from '../../src/types';

export const VISUAL_ROLES = [
  'veterinario',
  'admin_veterinaria',
  'admin_entidad',
  'superadmin',
] as const;

export type VisualRole = (typeof VISUAL_ROLES)[number];

export interface VisualRoleFixture {
  role: VisualRole;
  label: string;
  profile: RbacProfileLike & {
    uid: string;
    nombre: string;
    email: string;
    organizacionNombre?: string;
  };
  authUser: Veterinario;
  pacientes: Paciente[];
  consultas: Consulta[];
  citas: CitaApi[];
  citasProximas2h: CitaApi[];
  vacunasPendientes: { proximas: number; vencidas: number };
  metricas: Metricas;
  consumo: ConsumoActual;
  suscripcion: MiSuscripcionResponse;
}

const now = new Date('2026-06-21T14:30:00.000Z');
const yesterday = new Date('2026-06-20T15:10:00.000Z');

function baseVeterinario(uid: string, nombre: string, email: string): Veterinario {
  return {
    uid,
    nombre,
    email,
    telefono: '3000000000',
    whatsapp: '3000000000',
    ciudad: 'Bogota',
    sede: 'Demo Norte',
    veterinaria: 'Clinica Demo Vethos',
    matriculaProfesional: 'MP-DEMO-2026',
    creadoEn: now,
  };
}

const pacientesDemo: Paciente[] = [
  {
    id: 'pac-demo-luna',
    nombre: 'Luna',
    especie: 'perro',
    raza: 'Criolla',
    sexo: 'hembra',
    estadoReproductivo: 'esterilizado',
    color: 'Dorado',
    ultimoPeso: 18.4,
    ultimaTalla: 54,
    veterinarioId: 'vet-demo',
    propietario: {
      nombre: 'Laura Demo',
      telefono: '3000000101',
      whatsapp: '3000000101',
      email: 'laura.demo@example.test',
    },
    creadoEn: now,
  },
  {
    id: 'pac-demo-max',
    nombre: 'Max',
    especie: 'gato',
    raza: 'Domestico',
    sexo: 'macho',
    estadoReproductivo: 'castrado',
    color: 'Gris',
    ultimoPeso: 5.2,
    veterinarioId: 'vet-demo',
    propietario: {
      nombre: 'Andres Demo',
      telefono: '3000000202',
      whatsapp: '3000000202',
    },
    creadoEn: yesterday,
  },
  {
    id: 'pac-demo-nala',
    nombre: 'Nala',
    especie: 'ave',
    raza: 'Canario',
    sexo: 'hembra',
    estadoReproductivo: 'entero',
    color: 'Amarillo',
    veterinarioId: 'vet-demo',
    propietario: {
      nombre: 'Sofia Demo',
      telefono: '3000000303',
    },
    creadoEn: yesterday,
  },
];

const consultasDemo: Consulta[] = [
  {
    id: 'cons-demo-luna-aprobada',
    pacienteId: 'pac-demo-luna',
    veterinarioId: 'vet-demo',
    fechaHora: now,
    motivo: 'Control dermatologico',
    prioridad: 'seguimiento',
    estado: 'aprobada',
    creadoEn: now,
    soap: {
      subjetivo: 'Propietaria reporta prurito leve intermitente.',
      objetivo: 'Piel con eritema focal sin secrecion.',
      analisis: 'Dermatitis superficial en seguimiento.',
      plan: 'Control en 10 dias y cuidado topico.',
      generadoPorIA: true,
    },
  },
  {
    id: 'cons-demo-max-borrador',
    pacienteId: 'pac-demo-max',
    veterinarioId: 'vet-demo',
    fechaHora: yesterday,
    motivo: 'Revision digestiva',
    prioridad: 'rutina',
    estado: 'borrador',
    creadoEn: yesterday,
  },
];

const citasDemo: CitaApi[] = [
  {
    id: 'cita-demo-1',
    titulo: 'Luna',
    pacienteId: 'pac-demo-luna',
    pacienteNombre: 'Luna',
    propietarioNombre: 'Laura Demo',
    propietarioTelefono: '3000000101',
    fecha: '2026-06-21T15:00:00.000Z',
    estado: 'programada',
    motivo: 'Control de piel',
  },
  {
    id: 'cita-demo-2',
    titulo: 'Max',
    pacienteId: 'pac-demo-max',
    pacienteNombre: 'Max',
    propietarioNombre: 'Andres Demo',
    fecha: '2026-06-21T16:30:00.000Z',
    estado: 'programada',
    motivo: 'Seguimiento digestivo',
  },
];

function metricas(overrides: Partial<Metricas>): Metricas {
  return {
    alcance: 'individual',
    periodo: { consumo: 'Junio 2026' },
    pacientes: 3,
    pacientesAtendidos: 2,
    consultas: 8,
    consultasAprobadas: 6,
    soapGenerados: 6,
    soapUsados: 18,
    soapLimite: 40,
    soapRestante: 22,
    soapPorcentaje: 45,
    tiempoAhorradoMinutos: 96,
    citas: 4,
    citasProgramadas: 2,
    citasRealizadas: 2,
    citasNoAsistio: 0,
    vacunas: 9,
    vacunasAlDia: 7,
    vacunasProximas: 2,
    vacunasVencidas: 0,
    cumplimientoVacunacion: 88,
    topDiagnosticos: [
      { nombre: 'Dermatitis superficial', total: 3 },
      { nombre: 'Gastroenteritis leve', total: 2 },
    ],
    distribucionEspecies: [
      { clave: 'perro', total: 5 },
      { clave: 'gato', total: 3 },
      { clave: 'ave', total: 1 },
    ],
    consumoIaPorVeterinario: [
      { veterinarioId: 'Dra. Camila Ruiz', usados: 18, limite: 40, porcentaje: 45, bloqueado: false },
      { veterinarioId: 'Dr. Mateo Silva', usados: 28, limite: 40, porcentaje: 70, bloqueado: false },
    ],
    consolidadoVeterinarias: [
      {
        veterinariaId: 'vet_demo_norte',
        pacientes: 36,
        consultas: 22,
        soapGenerados: 19,
        vacunasVencidas: 1,
        citasProgramadas: 7,
      },
      {
        veterinariaId: 'vet_demo_sur',
        pacientes: 28,
        consultas: 18,
        soapGenerados: 15,
        vacunasVencidas: 0,
        citasProgramadas: 5,
      },
    ],
    ...overrides,
  };
}

function consumo(overrides: Partial<ConsumoActual> = {}): ConsumoActual {
  const usados = overrides.usados ?? 18;
  const limite = overrides.limite ?? 40;
  const porcentaje = overrides.porcentaje ?? Math.round((usados / limite) * 100);
  return {
    periodo: 'Junio 2026',
    usados,
    limite,
    restante: Math.max(0, limite - usados),
    porcentaje,
    alcanzo80: porcentaje >= 80,
    bloqueado: false,
    ...overrides,
  };
}

function suscripcion(planId: string, asientosMax: number): MiSuscripcionResponse {
  return {
    suscripcion: {
      id: `sub-${planId}`,
      planId,
      planNombre: planId === 'plan-entidad-demo' ? 'Plan Entidad Demo' : 'Plan Clinica Demo',
      estado: 'activa',
      ciclo: 'mensual',
      limiteHistoriasMes: 120,
      asientosMax,
      vigenteHasta: '2026-07-21',
    },
    asientos: { usados: Math.max(2, Math.floor(asientosMax / 2)), max: asientosMax },
  };
}

export const visualFixtures: Record<VisualRole, VisualRoleFixture> = {
  veterinario: {
    role: 'veterinario',
    label: 'Veterinario',
    profile: {
      uid: 'vet-demo',
      role: 'veterinario',
      rol: 'vet',
      nombre: 'Dra. Camila Ruiz',
      email: 'camila.ruiz@example.test',
      orgId: 'org_demo_clinica',
      veterinariaId: 'vet_demo_norte',
      accountType: 'veterinaria',
      planOwnerType: 'veterinaria',
      planOwnerId: 'vet_demo_norte',
    },
    authUser: baseVeterinario('vet-demo', 'Dra. Camila Ruiz', 'camila.ruiz@example.test'),
    pacientes: pacientesDemo,
    consultas: consultasDemo,
    citas: citasDemo,
    citasProximas2h: [citasDemo[0]!],
    vacunasPendientes: { proximas: 2, vencidas: 0 },
    metricas: metricas({ alcance: 'individual' }),
    consumo: consumo(),
    suscripcion: suscripcion('plan-clinica-demo', 6),
  },
  admin_veterinaria: {
    role: 'admin_veterinaria',
    label: 'Admin Veterinaria',
    profile: {
      uid: 'admin-vet-demo',
      role: 'admin_veterinaria',
      rol: 'admin',
      nombre: 'Valeria Torres',
      email: 'valeria.torres@example.test',
      organizacionNombre: 'Clinica Demo Vethos Norte',
      orgId: 'org_demo_clinica',
      veterinariaId: 'vet_demo_norte',
      accountType: 'veterinaria',
      planOwnerType: 'veterinaria',
      planOwnerId: 'vet_demo_norte',
    },
    authUser: baseVeterinario('admin-vet-demo', 'Valeria Torres', 'valeria.torres@example.test'),
    pacientes: pacientesDemo,
    consultas: consultasDemo,
    citas: citasDemo,
    citasProximas2h: [citasDemo[0]!, citasDemo[1]!],
    vacunasPendientes: { proximas: 4, vencidas: 1 },
    metricas: metricas({
      alcance: 'veterinaria',
      pacientes: 36,
      consultas: 22,
      consultasAprobadas: 19,
      soapUsados: 54,
      soapLimite: 120,
      soapPorcentaje: 45,
      vacunasProximas: 4,
      vacunasVencidas: 1,
    }),
    consumo: consumo({ usados: 54, limite: 120, porcentaje: 45 }),
    suscripcion: suscripcion('plan-clinica-demo', 8),
  },
  admin_entidad: {
    role: 'admin_entidad',
    label: 'Admin Entidad',
    profile: {
      uid: 'admin-ent-demo',
      role: 'admin_entidad',
      rol: 'admin',
      nombre: 'Mariana Gomez',
      email: 'mariana.gomez@example.test',
      organizacionNombre: 'Red Demo Vethos',
      orgId: 'org_demo_entidad',
      entidadId: 'ent_demo_red',
      accountType: 'entidad',
      planOwnerType: 'entidad',
      planOwnerId: 'ent_demo_red',
    },
    authUser: baseVeterinario('admin-ent-demo', 'Mariana Gomez', 'mariana.gomez@example.test'),
    pacientes: pacientesDemo,
    consultas: consultasDemo,
    citas: citasDemo,
    citasProximas2h: [citasDemo[0]!],
    vacunasPendientes: { proximas: 8, vencidas: 2 },
    metricas: metricas({
      alcance: 'entidad',
      pacientes: 64,
      consultas: 40,
      consultasAprobadas: 34,
      soapUsados: 82,
      soapLimite: 180,
      soapPorcentaje: 46,
      vacunasProximas: 8,
      vacunasVencidas: 2,
    }),
    consumo: consumo({ usados: 82, limite: 180, porcentaje: 46 }),
    suscripcion: suscripcion('plan-entidad-demo', 18),
  },
  superadmin: {
    role: 'superadmin',
    label: 'Super Admin',
    profile: {
      uid: 'superadmin-demo',
      role: 'superadmin',
      rol: 'superadmin',
      nombre: 'Soporte Plataforma',
      email: 'superadmin@example.test',
      organizacionNombre: 'Vethos AI',
      accountType: 'entidad',
      planOwnerType: 'entidad',
      planOwnerId: 'platform_demo',
    },
    authUser: baseVeterinario('superadmin-demo', 'Soporte Plataforma', 'superadmin@example.test'),
    pacientes: pacientesDemo,
    consultas: consultasDemo,
    citas: citasDemo,
    citasProximas2h: [],
    vacunasPendientes: { proximas: 12, vencidas: 3 },
    metricas: metricas({
      alcance: 'global',
      pacientes: 240,
      consultas: 156,
      consultasAprobadas: 132,
      soapUsados: 312,
      soapLimite: 900,
      soapPorcentaje: 35,
      vacunasProximas: 12,
      vacunasVencidas: 3,
    }),
    consumo: consumo({ usados: 312, limite: 900, porcentaje: 35 }),
    suscripcion: suscripcion('plan-entidad-demo', 40),
  },
};

export function isVisualRole(value: string | null | undefined): value is VisualRole {
  return VISUAL_ROLES.includes(value as VisualRole);
}

export function roleFromSearch(search: string): VisualRole | null {
  const value = new URLSearchParams(search).get('role');
  return isVisualRole(value) ? value : null;
}

export function currentVisualRole(): VisualRole {
  if (typeof window === 'undefined') return 'veterinario';
  return roleFromSearch(window.location.search) ?? 'veterinario';
}

export function currentFixture(): VisualRoleFixture {
  return visualFixtures[currentVisualRole()];
}
