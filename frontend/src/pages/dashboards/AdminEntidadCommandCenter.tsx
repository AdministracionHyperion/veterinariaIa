import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowRight, BarChart3, Building2, CreditCard, type LucideIcon } from 'lucide-react';
import { BusinessOverview } from '../../features/saas/BusinessOverview';
import { obtenerMetricas } from '../../features/metricas/api';
import { formatSedeLabel } from '../../lib/clinicalLabels';
import { getDashboardModulesForProfile, getModuleStatusLabel } from '../../lib/roleNavigation';
import type { RbacProfileLike, RoleModule } from '../../lib/rbac';
import {
  CommandCenterShell,
  CommandHero,
  InsightPanel,
  PrimaryLink,
  StatStrip,
} from './CommandCenterShared';

interface AdminEntidadCommandCenterProps {
  me?: RbacProfileLike & { nombre?: string | null; organizacionNombre?: string | null };
}

const AdminEntidadCommandCenter: React.FC<AdminEntidadCommandCenterProps> = ({ me }) => {
  const metricas = useQuery({
    queryKey: ['metricas-dashboard'],
    queryFn: () => obtenerMetricas(),
  });
  const modules = getDashboardModulesForProfile(me ?? null);
  const sedes = metricas.data?.consolidadoVeterinarias ?? [];
  const consumoVet = metricas.data?.consumoIaPorVeterinario ?? [];
  const primaryModuleIds = ['entidad', 'metricas-entidad', 'brigadas', 'suscripcion'];
  const primaryModules = primaryModuleIds
    .map((id) => modules.find((module) => module.id === id))
    .filter((module): module is RoleModule => Boolean(module));

  return (
    <CommandCenterShell testId="admin-entidad-command-center">
      <CommandHero
        variant="entity"
        eyebrow="Operación multi-sede"
        title="Gestiona sedes, veterinarios, brigadas y consumo maestro."
        description="Consola para entidades con varias veterinarias o profesionales vinculados. Separa resumen, sedes, consumo y usuarios sin mezclar formularios planos."
        action={
          <>
            <PrimaryLink to="/entidad" icon={<Building2 className="h-4 w-4" />}>
              Vista entidad
            </PrimaryLink>
            <PrimaryLink to="/brigadas" icon={<Activity className="h-4 w-4" />}>
              Brigadas
            </PrimaryLink>
          </>
        }
      />

      <StatStrip
        stats={[
          { label: 'Sedes', value: sedes.length, hint: 'Veterinarias bajo entidad', tone: 'accent' },
          { label: 'Veterinarios', value: consumoVet.length, hint: 'Con consumo registrado', tone: 'info' },
          { label: 'Consultas', value: metricas.data?.consultas ?? 0, hint: `${metricas.data?.consultasAprobadas ?? 0} aprobadas`, tone: 'success' },
          { label: 'SOAP maestro', value: `${metricas.data?.soapUsados ?? 0}/${metricas.data?.soapLimite ?? 0}`, hint: 'Consumo consolidado', tone: 'warn' },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <RoleModulePanel modules={primaryModules} />
        <BusinessOverview rol={me?.role ?? me?.rol ?? null} compact profile={me ?? null} />
      </div>

      <InsightPanel title="Sedes y consumo por sede" description="Resumen operativo de sedes propias, sin mezclar información entre cuentas.">
        {sedes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
            No hay consolidado de sedes disponible para este contexto.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {sedes.slice(0, 6).map((sede) => (
              <div key={sede.veterinariaId} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-black text-slate-900">{formatSedeLabel(sede.veterinariaId)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {sede.pacientes} pacientes, {sede.consultas} consultas, {sede.soapGenerados} SOAP.
                </p>
                <p className="mt-2 text-xs font-bold text-amber-700">{sede.vacunasVencidas} vacunas vencidas</p>
              </div>
            ))}
          </div>
        )}
      </InsightPanel>
    </CommandCenterShell>
  );
};

const MODULE_COPY: Record<
  string,
  { description: string; action: string; icon: LucideIcon; tone: string }
> = {
  entidad: {
    description: 'Sedes, equipo y configuración operativa en una sola vista.',
    action: 'Abrir entidad',
    icon: Building2,
    tone: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  },
  'metricas-entidad': {
    description: 'Lectura consolidada de pacientes, SOAP, agenda y vacunas.',
    action: 'Ver métricas',
    icon: BarChart3,
    tone: 'bg-[var(--info-soft)] text-[var(--info)]',
  },
  brigadas: {
    description: 'Jornadas clínicas y atenciones agrupadas por operación.',
    action: 'Gestionar brigadas',
    icon: Activity,
    tone: 'bg-[var(--success-soft)] text-[var(--success)]',
  },
  suscripcion: {
    description: 'Plan, cupos, consumo del periodo y estado de cuenta.',
    action: 'Ver plan',
    icon: CreditCard,
    tone: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  },
};

function RoleModulePanel({ modules }: { modules: RoleModule[] }) {
  return (
    <section aria-label="Módulos del rol" className="premium-card p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Accesos principales
          </p>
          <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950">Módulos del rol</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Cuatro entradas limpias para operar entidad, métricas, brigadas y plan sin duplicar submódulos internos.
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
          {modules.length} rutas
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {modules.map((module) => {
          const meta = MODULE_COPY[module.id] ?? {
            description: module.description,
            action: `Abrir ${module.label}`,
            icon: Building2,
            tone: 'bg-[var(--accent-soft)] text-[var(--accent)]',
          };
          const Icon = meta.icon;
          const statusLabel = getModuleStatusLabel(module);
          return (
            <Link
              key={module.id}
              to={module.path}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/78 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] hover:bg-white hover:shadow-[0_22px_52px_-42px_rgba(12,107,90,0.72)]"
            >
              <div className="flex items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${meta.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-slate-950 group-hover:text-[var(--accent)]">
                      {module.label}
                    </h3>
                    {module.badge ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {module.badge}
                      </span>
                    ) : null}
                    {module.status !== 'active' ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                        {statusLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-5 text-slate-500">{meta.description}</p>
                </div>
              </div>
              <span className="mt-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
                {meta.action}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default AdminEntidadCommandCenter;
export { AdminEntidadCommandCenter };
