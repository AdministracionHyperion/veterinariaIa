import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  PlusCircle,
  Stethoscope,
  Syringe,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { BusinessOverview } from '../../features/saas/BusinessOverview';
import { listarCitasProximas2h } from '../../features/citas/api';
import { obtenerMetricas } from '../../features/metricas/api';
import { usePacientes } from '../../hooks/usePacientes';
import { getDashboardModulesForProfile } from '../../lib/roleNavigation';
import type { RbacProfileLike, RoleModule } from '../../lib/rbac';
import {
  CommandCenterShell,
  CommandHero,
  InsightPanel,
  PrimaryLink,
  StatStrip,
} from './CommandCenterShared';

interface AdminVeterinariaCommandCenterProps {
  me?: RbacProfileLike & { nombre?: string | null; organizacionNombre?: string | null };
}

const AdminVeterinariaCommandCenter: React.FC<AdminVeterinariaCommandCenterProps> = ({ me }) => {
  const { pacientes, loading } = usePacientes();
  const metricas = useQuery({
    queryKey: ['metricas-dashboard'],
    queryFn: () => obtenerMetricas(),
  });
  const citasProximas = useQuery({
    queryKey: ['citas-proximas-2h'],
    queryFn: listarCitasProximas2h,
  });

  const modules = getDashboardModulesForProfile(me ?? null);
  const commandModules = pickModules(modules, ['veterinarias', 'equipo-clinico', 'suscripcion']);
  const clinicalModules = pickModules(modules, ['nueva-consulta', 'pacientes', 'agenda', 'vacunas', 'brigadas']);
  const consultas = metricas.data?.consultas ?? 0;
  const aprobadas = metricas.data?.consultasAprobadas ?? 0;
  const vacunasVencidas = metricas.data?.vacunasVencidas ?? 0;
  const vacunasProximas = metricas.data?.vacunasProximas ?? 0;
  const citas2h = citasProximas.data?.length ?? 0;
  const soapUsados = metricas.data?.soapUsados ?? 0;
  const soapLimite = metricas.data?.soapLimite ?? 0;

  return (
    <CommandCenterShell testId="admin-veterinaria-command-center">
      <CommandHero
        variant="clinic"
        eyebrow="Operación de Clínica"
        title="Control ejecutivo de sede y atención diaria."
        description="Una consola para decidir rápido: capacidad clínica, pacientes activos, equipo, agenda, brigadas y consumo del plan."
        action={
          <>
            <PrimaryLink to="/veterinaria" icon={<Building2 className="h-4 w-4" />}>
              Gestionar sede
            </PrimaryLink>
            <PrimaryLink to="/pacientes" icon={<PlusCircle className="h-4 w-4" />}>
              Nueva consulta
            </PrimaryLink>
          </>
        }
      />

      <StatStrip
        stats={[
          { label: 'Pacientes sede', value: loading ? '...' : pacientes.length, hint: 'Expedientes activos', tone: 'accent' },
          { label: 'SOAP aprobados', value: `${aprobadas}/${consultas}`, hint: 'Notas del periodo', tone: 'success' },
          { label: 'Agenda 2 h', value: citas2h, hint: 'Citas próximas', tone: 'info' },
          { label: 'Vacunas', value: vacunasVencidas + vacunasProximas, hint: `${vacunasVencidas} vencidas`, tone: vacunasVencidas > 0 ? 'warn' : 'success' },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.18fr)_minmax(380px,0.82fr)]">
        <ClinicOperationsDesk
          commandModules={commandModules}
          pacientes={loading ? '...' : pacientes.length}
          consultas={consultas}
          aprobadas={aprobadas}
          citas2h={citas2h}
        />
        <BusinessOverview rol={me?.role ?? me?.rol ?? null} profile={me ?? null} />
      </div>

      <ClinicalActionRail modules={clinicalModules} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <PriorityPanel
          citas2h={citas2h}
          vacunasVencidas={vacunasVencidas}
          vacunasProximas={vacunasProximas}
          soapUsados={soapUsados}
          soapLimite={soapLimite}
        />
        <InsightPanel title="Lectura gerencial" description="Señales de sede para decidir sin entrar al flujo individual de cada veterinario.">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SignalCard
              icon={Users}
              label="Equipo clínico"
              value="Vinculación y permisos"
              description="Veterinarios, invitaciones y solicitudes se administran desde la sede."
              tone="accent"
              to="/veterinaria"
            />
            <SignalCard
              icon={Syringe}
              label="Vacunación"
              value={`${vacunasVencidas} vencidas`}
              description={`${vacunasProximas} próximas dentro del seguimiento operativo.`}
              tone={vacunasVencidas > 0 ? 'warn' : 'success'}
              to="/vacunas"
            />
            <SignalCard
              icon={Stethoscope}
              label="Diagnóstico destacado"
              value={metricas.data?.topDiagnosticos?.[0]?.nombre ?? 'Sin tendencia'}
              description="Lectura rápida de actividad clínica registrada."
              tone="info"
              to="/pacientes"
            />
            <SignalCard
              icon={Activity}
              label="Brigadas"
              value="Jornadas de sede"
              description="Operación agrupada para campañas y atenciones externas."
              tone="success"
              to="/brigadas"
            />
          </div>
        </InsightPanel>
      </div>
    </CommandCenterShell>
  );
};

type SignalTone = 'accent' | 'info' | 'success' | 'warn';

const TONE_CLASS: Record<SignalTone, string> = {
  accent: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  info: 'bg-[var(--info-soft)] text-[var(--info)]',
  success: 'bg-[var(--success-soft)] text-[var(--success)]',
  warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
};

const COMMAND_META: Record<
  string,
  { title: string; description: string; action: string; icon: LucideIcon; tone: SignalTone }
> = {
  veterinarias: {
    title: 'Mi veterinaria',
    description: 'Ficha, logo, contacto y configuración operativa.',
    action: 'Abrir sede',
    icon: Building2,
    tone: 'accent',
  },
  'equipo-clinico': {
    title: 'Equipo clínico',
    description: 'Veterinarios vinculados e invitaciones.',
    action: 'Gestionar equipo',
    icon: Users,
    tone: 'info',
  },
  suscripcion: {
    title: 'Consumo y plan',
    description: 'Cupos, asientos y uso SOAP disponible.',
    action: 'Ver plan',
    icon: CreditCard,
    tone: 'warn',
  },
  'nueva-consulta': {
    title: 'Nueva consulta',
    description: 'Audio o modo manual.',
    action: 'Iniciar',
    icon: PlusCircle,
    tone: 'success',
  },
  pacientes: {
    title: 'Pacientes',
    description: 'Historias y propietarios.',
    action: 'Revisar',
    icon: ClipboardList,
    tone: 'accent',
  },
  agenda: {
    title: 'Agenda',
    description: 'Citas y capacidad.',
    action: 'Coordinar',
    icon: Calendar,
    tone: 'info',
  },
  vacunas: {
    title: 'Vacunas',
    description: 'Vencidas y próximas.',
    action: 'Revisar',
    icon: Syringe,
    tone: 'warn',
  },
  brigadas: {
    title: 'Brigadas',
    description: 'Jornadas agrupadas.',
    action: 'Gestionar',
    icon: Activity,
    tone: 'success',
  },
};

function pickModules(modules: RoleModule[], ids: string[]): RoleModule[] {
  return ids
    .map((id) => modules.find((module) => module.id === id))
    .filter((module): module is RoleModule => Boolean(module));
}

function ClinicOperationsDesk({
  commandModules,
  pacientes,
  consultas,
  aprobadas,
  citas2h,
}: {
  commandModules: RoleModule[];
  pacientes: React.ReactNode;
  consultas: number;
  aprobadas: number;
  citas2h: number;
}) {
  return (
    <section className="premium-card overflow-hidden p-5 sm:p-6" aria-label="Centro de mando de sede">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Centro de mando
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">Sede, equipo y operación</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Vista corta para administrar la clínica sin abrir pantallas profundas ni duplicar módulos clínicos.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          <DeskStat label="Pacientes" value={pacientes} />
          <DeskStat label="SOAP" value={`${aprobadas}/${consultas}`} />
          <DeskStat label="Agenda" value={citas2h} />
        </div>
      </div>

      <div className="mt-6 grid gap-3">
        {commandModules.map((module) => (
          <CommandRow key={module.id} module={module} />
        ))}
      </div>
    </section>
  );
}

function DeskStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/72 px-3 py-2.5">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <strong className="mt-1 block text-lg font-black leading-none text-slate-950">{value}</strong>
    </div>
  );
}

function CommandRow({ module }: { module: RoleModule }) {
  const meta = COMMAND_META[module.id] ?? {
    title: module.label,
    description: module.description,
    action: `Abrir ${module.label}`,
    icon: Building2,
    tone: 'accent' as SignalTone,
  };
  const Icon = meta.icon;
  return (
    <Link
      to={module.path}
      className="group grid gap-4 rounded-2xl border border-slate-200/80 bg-white/74 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] hover:bg-white hover:shadow-[0_22px_52px_-42px_rgba(12,107,90,0.72)] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${TONE_CLASS[meta.tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <strong className="text-base font-black text-slate-950 group-hover:text-[var(--accent)]">
            {meta.title}
          </strong>
          {module.badge ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {module.badge}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-sm leading-5 text-slate-500">{meta.description}</span>
      </span>
      <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
        {meta.action}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

function ClinicalActionRail({ modules }: { modules: RoleModule[] }) {
  return (
    <section aria-label="Operación clínica" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Operación clínica
          </p>
          <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950">Atajos diarios de sede</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Accesos compactos para atención, seguimiento y operación sin tarjetas innecesariamente altas.
          </p>
        </div>
        <Link to="/pacientes" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
          Ver pacientes
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {modules.map((module) => (
          <ClinicalShortcut key={module.id} module={module} />
        ))}
      </div>
    </section>
  );
}

function ClinicalShortcut({ module }: { module: RoleModule }) {
  const meta = COMMAND_META[module.id] ?? {
    title: module.label,
    description: module.description,
    action: `Abrir ${module.label}`,
    icon: Building2,
    tone: 'accent' as SignalTone,
  };
  const Icon = meta.icon;
  return (
    <Link
      to={module.path}
      className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/82 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] hover:bg-white hover:shadow-[0_22px_52px_-42px_rgba(12,107,90,0.72)]"
    >
      <span>
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ring-black/5 ${TONE_CLASS[meta.tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        <strong className="mt-3 block text-sm font-black text-slate-950 group-hover:text-[var(--accent)]">
          {meta.title}
        </strong>
        <span className="mt-1 block text-sm leading-5 text-slate-500">{meta.description}</span>
      </span>
      <span className="mt-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
        {meta.action}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

function PriorityPanel({
  citas2h,
  vacunasVencidas,
  vacunasProximas,
  soapUsados,
  soapLimite,
}: {
  citas2h: number;
  vacunasVencidas: number;
  vacunasProximas: number;
  soapUsados: number;
  soapLimite: number;
}) {
  return (
    <InsightPanel title="Prioridades operativas" description="Tres señales para abrir el día sin perder contexto de sede.">
      <div className="grid gap-3">
        <PriorityItem
          icon={Calendar}
          label="Agenda inmediata"
          value={`${citas2h} próximas`}
          description="Citas programadas para las siguientes 2 horas."
          to="/agenda"
          tone={citas2h > 0 ? 'info' : 'success'}
        />
        <PriorityItem
          icon={vacunasVencidas > 0 ? AlertTriangle : CheckCircle2}
          label="Vacunas"
          value={vacunasVencidas > 0 ? `${vacunasVencidas} vencidas` : `${vacunasProximas} próximas`}
          description="Seguimiento preventivo que requiere revisión de sede."
          to="/vacunas"
          tone={vacunasVencidas > 0 ? 'warn' : 'success'}
        />
        <PriorityItem
          icon={FileText}
          label="SOAP del periodo"
          value={`${soapUsados}/${soapLimite}`}
          description="Uso registrado contra el límite disponible de la cuenta."
          to="/suscripcion"
          tone={soapLimite > 0 && soapUsados / soapLimite >= 0.8 ? 'warn' : 'accent'}
        />
      </div>
    </InsightPanel>
  );
}

function PriorityItem({
  icon: Icon,
  label,
  value,
  description,
  to,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  description: string;
  to: string;
  tone: SignalTone;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/78 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] hover:bg-white"
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${TONE_CLASS[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{label}</span>
        <strong className="mt-1 block text-base font-black text-slate-950">{value}</strong>
        <span className="mt-1 block text-sm leading-5 text-slate-500">{description}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function SignalCard({
  icon: Icon,
  label,
  value,
  description,
  tone,
  to,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  description: string;
  tone: SignalTone;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-slate-200/80 bg-white/78 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] hover:bg-white"
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${TONE_CLASS[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{label}</p>
          <strong className="mt-1 block truncate text-sm font-black text-slate-950 group-hover:text-[var(--accent)]">
            {value}
          </strong>
          <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
        </div>
      </div>
    </Link>
  );
}

export default AdminVeterinariaCommandCenter;
export { AdminVeterinariaCommandCenter };
