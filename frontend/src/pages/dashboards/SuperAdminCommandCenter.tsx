import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, CreditCard, Settings, ShieldCheck } from 'lucide-react';
import { obtenerMetricas } from '../../features/metricas/api';
import { Badge, DataList } from '../../components/ui/Primitives';
import { getDashboardModulesForProfile, getModuleStatusLabel } from '../../lib/roleNavigation';
import type { RbacProfileLike } from '../../lib/rbac';
import {
  CommandCenterShell,
  CommandHero,
  InsightPanel,
  ModuleGrid,
  PrimaryLink,
  StatStrip,
} from './CommandCenterShared';

interface SuperAdminCommandCenterProps {
  me?: RbacProfileLike & { nombre?: string | null };
}

const SuperAdminCommandCenter: React.FC<SuperAdminCommandCenterProps> = ({ me }) => {
  const metricas = useQuery({
    queryKey: ['metricas-dashboard'],
    queryFn: () => obtenerMetricas(),
    retry: false,
  });
  const modules = getDashboardModulesForProfile(me ?? null);
  const platformModules = modules.filter((module) => module.category === 'platform' || module.category === 'support');
  const billingModules = modules.filter((module) => module.category === 'billing');
  const pendingModules = modules.filter((module) => module.status === 'pending' || module.status === 'configurable');

  return (
    <CommandCenterShell testId="superadmin-command-center" className="command-center-platform-admin">
      <CommandHero
        variant="platform"
        eyebrow="Operación Plataforma"
        title="Backoffice global seguro, sin operar tenants."
        description="Administración de entidades, veterinarias, usuarios, planes, suscripciones, auditoría y configuración. Las integraciones no activas quedan como estados gobernados."
        action={
          <>
            <PrimaryLink to="/admin" icon={<ShieldCheck className="h-4 w-4" />}>
              Soporte plataforma
            </PrimaryLink>
            <PrimaryLink to="/configuracion" icon={<Settings className="h-4 w-4" />}>
              Configuración
            </PrimaryLink>
          </>
        }
      />

      <StatStrip
        stats={[
          { label: 'Módulos globales', value: modules.length, hint: 'Capacidades visibles', tone: 'accent' },
          { label: 'Configurables', value: pendingModules.length, hint: 'Pendientes o listos para habilitar', tone: 'warn' },
          { label: 'Consultas globales', value: metricas.data?.consultas ?? 0, hint: 'Lectura de plataforma', tone: 'info' },
          { label: 'Auditoría', value: 'Activa', hint: 'Ruta controlada', tone: 'success' },
        ]}
      />

      <ModuleGrid
        title="Gestión centralizada"
        description="Entidades, veterinarias, miembros, auditoría y configuración desde soporte global."
        modules={platformModules}
      />
      <ModuleGrid
        title="Planes, suscripciones y cobros"
        description="Wompi productivo no se activa aquí; los módulos no listos quedan como operación administrada."
        modules={billingModules}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_0.85fr]">
        <InsightPanel title="Estados de plataforma" description="Módulo no activo no significa pantalla rota. Cada estado queda explicitado.">
          <DataList
            ariaLabel="Estados de plataforma"
            emptyTitle="Sin modulos pendientes"
            items={pendingModules.map((module) => ({
              id: module.id,
              title: module.label,
              metadata: module.description,
              actions: (
                <Badge estado={module.status} size="sm">
                  {getModuleStatusLabel(module)}
                </Badge>
              ),
            }))}
          />
        </InsightPanel>

        <InsightPanel title="Sistema interno" description="Jobs y automatizaciones siguen protegidos por backend/internal guard.">
          <div className="space-y-3">
            <div className="premium-card platform-internal-card p-4">
              <span className="ui-metric-tile-icon">
                <Activity className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-black text-[var(--text)]">Jobs/sistema</p>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                Capacidad interna oculta de navegación pública. No se ejecutan jobs reales desde este dashboard.
              </p>
            </div>
            <Link to="/auditoria" className="premium-card premium-card-hover block p-4">
              <span className="ui-metric-tile-icon">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-black text-[var(--text)]">Auditoría</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Ruta controlada para trazabilidad global.</p>
            </Link>
            <Link to="/suscripciones" className="premium-card premium-card-hover block p-4">
              <span className="ui-metric-tile-icon">
                <CreditCard className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-black text-[var(--text)]">Suscripciones</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Operación administrada desde soporte plataforma.</p>
            </Link>
          </div>
        </InsightPanel>
      </div>
    </CommandCenterShell>
  );
};

export default SuperAdminCommandCenter;
export { SuperAdminCommandCenter };
