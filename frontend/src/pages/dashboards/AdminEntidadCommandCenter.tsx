import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowRight, BarChart3, Building2, CreditCard, type LucideIcon } from 'lucide-react';
import { BusinessOverview } from '../../features/saas/BusinessOverview';
import { Badge, DataList } from '../../components/ui/Primitives';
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
    <CommandCenterShell testId="admin-entidad-command-center" className="command-center-entity-admin">
      <CommandHero
        variant="entity"
        eyebrow="Operación multi-sede"
        title="Operación multi-sede, consumo y brigadas."
        description="Consola para entidades con varias veterinarias o profesionales vinculados. Resume sedes, consumo y usuarios sin mezclar cuentas."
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
        <DataList
          ariaLabel="Sedes y consumo por sede"
          emptyTitle="No hay consolidado de sedes disponible para este contexto."
          className="lg:grid-cols-2"
          items={sedes.slice(0, 6).map((sede) => ({
            id: sede.veterinariaId,
            title: formatSedeLabel(sede.veterinariaId),
            subtitle: `${sede.pacientes} pacientes, ${sede.consultas} consultas, ${sede.soapGenerados} SOAP.`,
            actions: (
              <Badge estado={sede.vacunasVencidas > 0 ? 'vencida' : 'al_dia'} size="sm">
                {sede.vacunasVencidas} vacunas vencidas
              </Badge>
            ),
          }))}
        />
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
    <section aria-label="Módulos del rol" className="premium-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Mapa operativo
          </p>
          <h2 className="mt-2 text-xl font-black tracking-tight text-[var(--text)]">Módulos del rol</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            Cuatro entradas limpias para coordinar entidad, métricas, brigadas y plan sin duplicar submódulos internos.
          </p>
        </div>
        <Badge size="sm">
          {modules.length} rutas
        </Badge>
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
              className="group premium-card premium-card-hover flex min-h-[124px] flex-col justify-between p-4"
            >
              <div className="flex items-start gap-3">
                <span className={`ui-metric-tile-icon shrink-0 ${meta.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-[var(--text)] group-hover:text-[var(--accent)]">
                      {module.label}
                    </h3>
                    {module.badge ? (
                      <Badge estado={module.badge} size="sm">
                        {module.badge}
                      </Badge>
                    ) : null}
                    {module.status !== 'active' ? (
                      <Badge estado={module.status} size="sm">
                        {statusLabel}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-5 text-[var(--muted)]">{meta.description}</p>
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
