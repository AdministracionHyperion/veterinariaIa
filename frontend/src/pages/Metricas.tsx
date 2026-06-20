import React from 'react';
import { Navigate } from 'react-router-dom';
import { Building2, LayoutDashboard } from 'lucide-react';
import RouteLoadingSpinner from '../components/RouteLoadingSpinner';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { useMe } from '../features/tenant/hooks';
import { canAccessPath, getRoleHomePath } from '../lib/roleNavigation';
import { CommandCenterShell, CommandHero, PrimaryLink } from './dashboards/CommandCenterShared';

const Metricas: React.FC = () => {
  const { data: me, isLoading } = useMe();

  if (isLoading) {
    return <RouteLoadingSpinner />;
  }

  if (!canAccessPath(me ?? null, '/metricas')) {
    return <Navigate to={getRoleHomePath(me ?? null)} replace />;
  }

  const showEntidadLink = canAccessPath(me ?? null, '/entidad');

  return (
    <CommandCenterShell testId="metricas-page">
      <CommandHero
        variant="entity"
        eyebrow="Métricas operativas"
        title="Rendimiento clínico y consumo en tiempo real."
        description="Panel dedicado para leer pacientes, consultas, SOAP, agenda, vacunas y consumo de IA dentro del alcance autorizado del rol."
        action={
          <>
            <PrimaryLink to="/" icon={<LayoutDashboard className="h-4 w-4" />}>
              Dashboard
            </PrimaryLink>
            {showEntidadLink ? (
              <PrimaryLink to="/entidad" icon={<Building2 className="h-4 w-4" />}>
                Vista entidad
              </PrimaryLink>
            ) : null}
          </>
        }
      />

      <MetricsPanel rol={me?.role ?? me?.rol ?? null} />
    </CommandCenterShell>
  );
};

export default Metricas;
export { Metricas };
