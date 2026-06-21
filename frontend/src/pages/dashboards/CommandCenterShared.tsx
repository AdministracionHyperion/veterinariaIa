import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  PlusCircle,
  ShieldCheck,
  Syringe,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { getModuleStatusLabel } from '../../lib/roleNavigation';
import type { NavIcon, RoleModule } from '../../lib/rbac';
import { Badge, MetricTile, SectionHeader } from '../../components/ui/Primitives';

const MODULE_ICON: Record<NavIcon, LucideIcon> = {
  dashboard: FileText,
  pacientes: Users,
  agenda: Calendar,
  vacunas: Syringe,
  brigadas: Activity,
  nuevo: PlusCircle,
  entidad: Building2,
  veterinaria: Building2,
  metricas: BarChart3,
  suscripcion: CreditCard,
  soporte: ShieldCheck,
};

export interface CommandStat {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: 'accent' | 'success' | 'warn' | 'info' | 'neutral';
}

export const CommandCenterShell: React.FC<
  React.PropsWithChildren<{ testId: string; className?: string }>
> = ({ testId, className = '', children }) => (
  <div data-testid={testId} className={`space-y-6 animate-fade-in sm:space-y-7 ${className}`}>
    {children}
  </div>
);

export const CommandHero: React.FC<{
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  variant: 'clinical' | 'clinic' | 'entity' | 'platform';
}> = ({ eyebrow, title, description, action, variant }) => {
  const elevatedHero = ['clinical', 'clinic', 'entity', 'platform'].includes(variant);
  const variantClass = elevatedHero ? 'command-hero text-white' : 'premium-card bg-[var(--surface)]';
  const textClass = elevatedHero ? 'text-white/78' : 'text-[var(--muted)]';
  const titleClass = elevatedHero ? 'text-white' : 'text-[var(--text)]';
  const badgeClass =
    elevatedHero
      ? 'border-white/15 bg-white/10 text-white'
      : 'border-[color-mix(in_srgb,var(--accent)_20%,transparent)] bg-[var(--accent-soft)] text-[var(--accent)]';

  return (
    <section className={`${variantClass} overflow-hidden px-5 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7`} aria-label={eyebrow}>
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="min-w-0">
          <span className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] ${badgeClass}`}>
            {eyebrow}
          </span>
          <h1 className={`mt-3 max-w-4xl text-2xl font-extrabold leading-[1.08] tracking-normal sm:text-3xl lg:text-[2.05rem] ${titleClass}`}>
            {title}
          </h1>
          <p className={`mt-3 max-w-3xl text-sm leading-6 sm:text-[0.95rem] ${textClass}`}>{description}</p>
        </div>
        {action ? <div className="flex shrink-0 flex-wrap gap-3">{action}</div> : null}
      </div>
    </section>
  );
};

export const StatStrip: React.FC<{ stats: CommandStat[] }> = ({ stats }) => (
  <section aria-label="Indicadores principales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {stats.map((stat) => (
      <MetricTile
        key={stat.label}
        label={stat.label}
        value={stat.value}
        helper={stat.hint}
        tone={stat.tone ?? 'accent'}
        className="min-h-0 p-3.5 sm:p-4"
      />
    ))}
  </section>
);

type ModuleGridVariant = 'default' | 'primary' | 'secondary' | 'document';

const GRID_CLASS: Record<ModuleGridVariant, string> = {
  default: 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3',
  primary: 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3',
  secondary: 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4',
  document: 'grid grid-cols-1 gap-3 sm:grid-cols-3',
};

const CARD_CLASS: Record<ModuleGridVariant, string> = {
  default: 'group premium-card premium-card-hover relative min-h-[132px] overflow-hidden p-4',
  primary: 'group premium-card premium-card-hover relative min-h-[136px] overflow-hidden p-4 ring-1 ring-[color-mix(in_srgb,var(--accent)_12%,transparent)]',
  secondary: 'group premium-card premium-card-hover relative min-h-[132px] overflow-hidden p-4',
  document: 'group premium-card premium-card-hover relative min-h-[112px] overflow-hidden p-4 bg-[color-mix(in_srgb,var(--surface)_88%,var(--accent-soft))]',
};

export const ModuleGrid: React.FC<{
  title: string;
  description: string;
  modules: RoleModule[];
  emptyText?: string;
  variant?: ModuleGridVariant;
  resolveHref?: (module: RoleModule) => string;
}> = ({
  title,
  description,
  modules,
  emptyText = 'No hay módulos habilitados para este rol.',
  variant = 'default',
  resolveHref,
}) => (
  <section aria-label={title} className="space-y-3">
    <SectionHeader title={title} description={description} />
    {modules.length === 0 ? (
      <div className="premium-card p-5 text-sm text-[var(--muted)]">{emptyText}</div>
    ) : (
      <div className={GRID_CLASS[variant]}>
        {modules.map((module) => {
          const Icon = MODULE_ICON[module.icon];
          const statusLabel = getModuleStatusLabel(module);
          const href = resolveHref?.(module) ?? module.path;
          return (
            <Link
              key={module.id}
              to={href}
              className={CARD_CLASS[variant]}
            >
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="ui-metric-tile-icon shrink-0 sm:h-12 sm:w-12">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-black text-[var(--text)] group-hover:text-[var(--accent)]">
                        {module.label}
                      </h3>
                      {module.badge ? (
                        <Badge estado={module.badge} size="sm">{module.badge}</Badge>
                      ) : null}
                      {module.status !== 'active' ? (
                        <Badge estado={statusLabel} size="sm">{statusLabel}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-5 text-[var(--muted)]">{module.description}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
                  {moduleActionLabel(module)}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    )}
  </section>
);

export const CommandActionCard: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  to?: string;
  actionLabel?: string;
  badge?: string;
  statusLabel?: string;
  className?: string;
}> = ({
  title,
  description,
  icon,
  to,
  actionLabel,
  badge,
  statusLabel,
  className = '',
}) => {
  const classes = `group premium-card ${to ? 'premium-card-hover' : ''} relative min-h-[132px] overflow-hidden p-4 ${className}`;
  const content = (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="ui-metric-tile-icon shrink-0 sm:h-12 sm:w-12">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`text-sm font-black text-[var(--text)] ${to ? 'group-hover:text-[var(--accent)]' : ''}`}>
              {title}
            </h3>
            {badge ? (
              <Badge estado={badge} size="sm">{badge}</Badge>
            ) : null}
            {statusLabel ? (
              <Badge estado={statusLabel} size="sm">{statusLabel}</Badge>
            ) : null}
          </div>
          <p className="mt-2 text-sm leading-5 text-[var(--muted)]">{description}</p>
        </div>
      </div>
      {actionLabel ? (
        <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">
          {actionLabel}
          {to ? <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /> : null}
        </span>
      ) : null}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    );
  }

  return <article className={classes}>{content}</article>;
};

export const InsightPanel: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, children, action }) => (
  <section className="premium-card p-4 sm:p-5">
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-base font-black text-[var(--text)]">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{description}</p> : null}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const PrimaryLink: React.FC<{
  to: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ to, children, icon }) => (
  <Link
    to={to}
    data-variant="primary"
    data-size="md"
    className="ui-button"
  >
    {icon}
    {children}
  </Link>
);

function moduleActionLabel(module: RoleModule): string {
  const byId: Record<string, string> = {
    soporte: 'Abrir consola',
    'entidades-global': 'Gestionar entidades',
    'veterinarias-global': 'Gestionar sedes',
    'usuarios-miembros': 'Revisar usuarios',
    'planes-globales': 'Configurar planes',
    'suscripciones-globales': 'Ver suscripciones',
    'pagos-cobros': 'Revisar pagos',
    'auditoria-global': 'Revisar auditoría',
    'configuracion-global': 'Ver configuración',
    entidad: 'Abrir entidad',
    'sedes-entidad': 'Gestionar sedes',
    'veterinarios-por-sede': 'Revisar equipo',
    'freelancers-entidad': 'Ver freelancers',
    'consumo-entidad': 'Ver consumo',
    'metricas-entidad': 'Ver métricas',
    'cobertura-territorial': 'Ver alcance',
    veterinarias: 'Gestionar clínica',
    'equipo-clinico': 'Gestionar equipo',
    pacientes: 'Revisar pacientes',
    agenda: 'Gestionar agenda',
    vacunas: 'Revisar vacunas',
    brigadas: 'Gestionar brigadas',
    'nueva-consulta': 'Iniciar consulta',
    'consulta-soap': 'Abrir SOAP',
    'nuevo-paciente': 'Crear paciente',
    'pdf-clinico': 'Ver PDF',
    'email-demo': 'Ver envío demo',
    'whatsapp-link': 'Abrir link seguro',
    suscripcion: 'Ver plan',
  };
  return byId[module.id] ?? `Abrir ${module.label}`;
}
