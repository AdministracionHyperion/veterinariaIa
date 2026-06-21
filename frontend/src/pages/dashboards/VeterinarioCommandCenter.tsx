import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Mic, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { listarCitas, listarCitasProximas2h, type Cita as CitaApi } from '../../features/citas/api';
import { obtenerMetricas } from '../../features/metricas/api';
import { resumenVacunasPendientes } from '../../features/vacunas/api';
import { useConsultas } from '../../hooks/useConsultas';
import { usePacientes } from '../../hooks/usePacientes';
import { displayUserLabel } from '../../lib/displayUser';
import {
  consultaDetailPath,
  consultaDocumentPath,
  isConsultaAprobada,
  resolveModulePath,
} from '../../lib/clinicalDocuments';
import {
  formatClinicalDateTime,
  formatClinicalName,
  formatConsultaEstado,
} from '../../lib/clinicalLabels';
import { getDashboardModulesForProfile } from '../../lib/roleNavigation';
import type { RbacProfileLike, RoleModule } from '../../lib/rbac';
import type { Cita, Consulta, Paciente, Veterinario } from '../../types';
import { Badge, DataList, EmptyState, MetricTile } from '../../components/ui/Primitives';
import {
  CommandCenterShell,
  CommandHero,
  InsightPanel,
  ModuleGrid,
  PrimaryLink,
  StatStrip,
} from './CommandCenterShared';

interface VeterinarioCommandCenterProps {
  me?: RbacProfileLike & { nombre?: string | null; email?: string | null };
  user: Veterinario | null;
}

const PRIMARY_MODULE_IDS = ['nueva-consulta', 'consulta-soap', 'pacientes'];
const SECONDARY_MODULE_IDS = ['agenda', 'vacunas', 'brigadas', 'nuevo-paciente'];

const fechaDiaLocal = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const horaDesdeIso = (iso: string): string =>
  new Date(iso).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

const mapCitaApi = (c: CitaApi, nombrePaciente: string): Cita => ({
  id: c.id,
  pacienteId: c.pacienteId ?? '',
  nombrePaciente: c.pacienteNombre ?? nombrePaciente,
  veterinarioId: '',
  fecha: fechaDiaLocal(c.fecha),
  horaInicio: horaDesdeIso(c.fecha),
  duracion: 30,
  motivo: c.motivo ?? c.titulo,
  estado: c.estado,
  consultaId: c.consultaId,
  creadoEn: new Date(),
});

const getSpeciesLabel = (esp: string) => {
  switch (esp) {
    case 'perro':
      return 'Perro';
    case 'gato':
      return 'Gato';
    case 'ave':
      return 'Ave';
    case 'reptil':
      return 'Reptil';
    default:
      return 'Mascota';
  }
};

const pickModules = (modules: RoleModule[], ids: string[]) =>
  ids.map((id) => modules.find((module) => module.id === id)).filter((module): module is RoleModule => !!module);

const CompactConsultaAction: React.FC<{
  to: string;
  children: React.ReactNode;
  primary?: boolean;
  ariaLabel?: string;
}> = ({ to, children, primary = false, ariaLabel }) => (
  <Link
    to={to}
    aria-label={ariaLabel}
    className="ui-button shrink-0"
    data-variant={primary ? 'primary' : 'secondary'}
    data-size="sm"
  >
    {children}
  </Link>
);

const ConsultaRecienteRow: React.FC<{
  consulta: Consulta;
  paciente?: Paciente;
  patientName: string;
}> = ({ consulta, paciente, patientName }) => {
  const aprobada = isConsultaAprobada(consulta);
  const detallePath = consultaDetailPath(consulta);
  const pacientePath = `/pacientes/${paciente?.id ?? consulta.pacienteId}`;
  const propietario = paciente?.propietario;
  const puedeEnviarEmail = Boolean(propietario?.email);
  const puedeEnviarWhatsApp = Boolean(propietario?.whatsapp || propietario?.telefono);

  return (
    <article className="py-4" data-testid={`consulta-reciente-${consulta.id}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <Link
          to={pacientePath}
          className="group min-w-0 flex-1"
          aria-label={`Abrir ficha de ${patientName}`}
        >
          <p className="truncate text-sm font-black text-[var(--text)] group-hover:text-[var(--accent)]">
            {patientName}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{formatClinicalDateTime(consulta.fechaHora)}</p>
        </Link>
        <Badge estado={consulta.estado} size="sm">
          {formatConsultaEstado(consulta.estado)}
        </Badge>
      </div>
      {aprobada ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <CompactConsultaAction to={detallePath} primary>
            Ver SOAP
          </CompactConsultaAction>
          <CompactConsultaAction
            to={consultaDocumentPath(consulta, 'pdf')}
            ariaLabel={`Preparar PDF de ${patientName}`}
          >
            PDF
          </CompactConsultaAction>
          {puedeEnviarEmail && (
            <CompactConsultaAction
              to={consultaDocumentPath(consulta, 'email')}
              ariaLabel={`Preparar email demo de ${patientName}`}
            >
              Email demo
            </CompactConsultaAction>
          )}
          {puedeEnviarWhatsApp && (
            <CompactConsultaAction
              to={consultaDocumentPath(consulta, 'whatsapp')}
              ariaLabel={`Preparar WhatsApp seguro de ${patientName}`}
            >
              WhatsApp seguro
            </CompactConsultaAction>
          )}
        </div>
      ) : (
        <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
          Documentos disponibles después de aprobación clínica.
        </p>
      )}
    </article>
  );
};

const VeterinarioCommandCenter: React.FC<VeterinarioCommandCenterProps> = ({ me, user }) => {
  const { pacientes, loading: loadingPacientes } = usePacientes();
  const { fetchTodasConsultas } = useConsultas();
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [citasHoy, setCitasHoy] = useState<Cita[]>([]);
  const [loadingClinico, setLoadingClinico] = useState(true);

  const vacunas = useQuery({
    queryKey: ['vacunas-pendientes'],
    queryFn: resumenVacunasPendientes,
  });
  const metricas = useQuery({
    queryKey: ['metricas-dashboard'],
    queryFn: () => obtenerMetricas(),
  });
  const citasProximas2h = useQuery({
    queryKey: ['citas-proximas-2h'],
    queryFn: listarCitasProximas2h,
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoadingClinico(true);
      try {
        const [consultaList, apiCitas] = await Promise.all([fetchTodasConsultas(), listarCitas()]);
        if (!alive) return;
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        const citas = apiCitas
          .filter((c) => fechaDiaLocal(c.fecha) === todayStr)
          .map((c) =>
            mapCitaApi(
              c,
              c.pacienteId ? (pacientes.find((p) => p.id === c.pacienteId)?.nombre ?? c.titulo) : c.titulo,
            ),
          )
          .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
        setConsultas(consultaList ?? []);
        setCitasHoy(citas);
      } catch {
        if (!alive) return;
        setConsultas([]);
        setCitasHoy([]);
      } finally {
        if (alive) setLoadingClinico(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [fetchTodasConsultas, pacientes]);

  const nombre = displayUserLabel({ nombre: me?.nombre ?? user?.nombre, email: me?.email ?? user?.email });
  const modules = getDashboardModulesForProfile(me ?? null);
  const primaryModules = pickModules(modules, PRIMARY_MODULE_IDS);
  const secondaryModules = pickModules(modules, SECONDARY_MODULE_IDS);
  const consultasAprobadas = consultas.filter((c) => isConsultaAprobada(c)).length;
  const pendientesVacunas = (vacunas.data?.proximas ?? 0) + (vacunas.data?.vencidas ?? 0);
  const loading = loadingPacientes || loadingClinico;

  const resolveHref = useCallback(
    (module: RoleModule) => resolveModulePath(module.id, module.path, consultas),
    [consultas],
  );

  const getPatientName = (pacienteId: string) =>
    formatClinicalName(pacientes.find((p) => p.id === pacienteId)?.nombre, 'Paciente');

  const getPatient = (pacienteId: string) => pacientes.find((p) => p.id === pacienteId);

  const getPatientSpecies = (pacienteId: string): Paciente['especie'] =>
    pacientes.find((p) => p.id === pacienteId)?.especie ?? 'otro';

  return (
    <CommandCenterShell testId="veterinario-command-center" className="command-center-clinical">
      <CommandHero
        variant="clinical"
        eyebrow="Centro clínico"
        title={`${nombre}: consulta, SOAP y pacientes primero.`}
        description="Flujo clínico directo para iniciar atención, revisar SOAP y abrir expedientes. PDF, email demo y WhatsApp seguro siguen como acciones documentales controladas."
        action={
          <>
            <PrimaryLink to="/pacientes" icon={<Mic className="h-4 w-4" />}>
              Nueva consulta
            </PrimaryLink>
            <PrimaryLink to="/pacientes/nuevo" icon={<Plus className="h-4 w-4" />}>
              Nuevo paciente
            </PrimaryLink>
          </>
        }
      />

      <StatStrip
        stats={[
          { label: 'Pacientes', value: loading ? '...' : pacientes.length, hint: 'Expedientes activos', tone: 'accent' },
          { label: 'Consultas', value: loading ? '...' : consultas.length, hint: `${consultasAprobadas} con SOAP aprobado`, tone: 'success' },
          { label: 'Citas hoy', value: loading ? '...' : citasHoy.length, hint: `${citasProximas2h.data?.length ?? 0} próximas 2 h`, tone: 'info' },
          { label: 'Vacunas', value: pendientesVacunas, hint: `${vacunas.data?.vencidas ?? 0} vencidas`, tone: pendientesVacunas > 0 ? 'warn' : 'success' },
        ]}
      />

      <ModuleGrid
        title="Prioridad clínica"
        description="Lo primero del día: iniciar atención, revisar SOAP aprobado y abrir expedientes."
        modules={primaryModules}
        variant="primary"
        resolveHref={resolveHref}
      />

      <ModuleGrid
        title="Operación diaria"
        description="Agenda, vacunas, brigadas y registro de pacientes como soporte secundario."
        modules={secondaryModules}
        variant="secondary"
        resolveHref={resolveHref}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <InsightPanel
          title="Consultas recientes"
          description="Acciones documentales compactas disponibles solo en consultas con SOAP aprobado."
          action={<Link to="/pacientes" className="text-sm font-black text-[var(--accent)]">Ver pacientes</Link>}
        >
          {consultas.length === 0 ? (
            <EmptyState
              titulo="Sin consultas registradas"
              mensaje="Inicia una consulta desde un paciente para generar borrador SOAP."
              icon={<FileText className="h-6 w-6" />}
            />
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {consultas.slice(0, 5).map((consulta) => (
                <ConsultaRecienteRow
                  key={consulta.id}
                  consulta={consulta}
                  paciente={getPatient(consulta.pacienteId)}
                  patientName={getPatientName(consulta.pacienteId)}
                />
              ))}
            </div>
          )}
        </InsightPanel>

        <InsightPanel title="Agenda y alertas" description="Atenciones del día, vacunas y consumo clínico.">
          <div className="space-y-3">
            <DataList
              ariaLabel="Citas de hoy"
              emptyTitle="No hay citas programadas para hoy."
              items={citasHoy.slice(0, 4).map((cita) => ({
                id: cita.id,
                title: `${cita.horaInicio} · ${formatClinicalName(cita.nombrePaciente, 'Paciente')}`,
                subtitle: cita.motivo,
              }))}
            />
            <MetricTile
              label="Consumo SOAP"
              value={`${metricas.data?.soapUsados ?? 0}/${metricas.data?.soapLimite ?? 0}`}
              tone="info"
            />
            <DataList
              ariaLabel="Pacientes recientes"
              emptyTitle="Sin pacientes recientes"
              items={pacientes.slice(0, 3).map((paciente) => ({
                id: paciente.id,
                title: (
                  <Link
                    to={`/pacientes/${paciente.id ?? ''}`}
                    className="font-bold text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    {formatClinicalName(paciente.nombre, 'Paciente')}
                  </Link>
                ),
                actions: (
                  <span className="text-xs text-[var(--muted)]">
                    {getSpeciesLabel(getPatientSpecies(paciente.id ?? ''))}
                  </span>
                ),
              }))}
            />
          </div>
        </InsightPanel>
      </div>
    </CommandCenterShell>
  );
};

export default VeterinarioCommandCenter;
export { VeterinarioCommandCenter };
