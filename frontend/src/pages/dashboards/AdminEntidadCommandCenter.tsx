import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Building2 } from 'lucide-react';
import { BusinessOverview } from '../../features/saas/BusinessOverview';
import { obtenerMetricas } from '../../features/metricas/api';
import { formatSedeLabel } from '../../lib/clinicalLabels';
import { getDashboardModulesForProfile } from '../../lib/roleNavigation';
import type { RbacProfileLike, RoleModule } from '../../lib/rbac';
import {
  CommandCenterShell,
  CommandHero,
  InsightPanel,
  ModuleGrid,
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
        <ModuleGrid
          title="Módulos del rol"
          description="Rutas principales sin duplicar submódulos internos: entidad, métricas, brigadas y plan."
          modules={primaryModules}
        />
        <BusinessOverview rol={me?.role ?? me?.rol ?? null} compact profile={me ?? null} />
      </div>

      <InsightPanel title="Sedes y consumo por sede" description="Resumen operativo de sedes propias, sin mezclar por orgId legacy.">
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

export default AdminEntidadCommandCenter;
export { AdminEntidadCommandCenter };
