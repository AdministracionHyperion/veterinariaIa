import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  Clock3,
  Gauge,
  Stethoscope,
  Syringe,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Badge, DataList, MetricTile } from '../../components/ui/Primitives';
import { formatSedeLabel } from '../../lib/clinicalLabels';
import { rolLabel, type Rol } from '../../lib/rbac';
import { obtenerConsumo, obtenerMetricas } from './api';

const ALCANCE_LABEL: Record<string, string> = {
  global: 'Toda la plataforma',
  entidad: 'Tu entidad',
  veterinaria: 'Tu veterinaria',
  individual: 'Tu actividad',
};

type MetricTone = 'accent' | 'info' | 'success' | 'warn' | 'danger';

function boundedPercent(value: number | null | undefined): number {
  const n = Number.isFinite(value) ? Number(value) : 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

const MetricsPanel: React.FC<{ rol?: Rol | null }> = ({ rol }) => {
  const metricas = useQuery({ queryKey: ['metricas'], queryFn: () => obtenerMetricas() });
  const consumo = useQuery({ queryKey: ['consumo'], queryFn: obtenerConsumo });

  if (metricas.isLoading) {
    return (
      <section aria-label="Panel de métricas" className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <MetricTile key={index} label="Cargando" value="" helper="Preparando datos" loading />
          ))}
        </div>
      </section>
    );
  }

  if (metricas.isError || !metricas.data) {
    return (
      <section
        role="alert"
        className="premium-card border-[color-mix(in_srgb,var(--danger)_22%,var(--border))] p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-[var(--text)]">No se pudieron cargar las métricas</h2>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
              La ruta está activa, pero el servicio no devolvió información para este contexto.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const m = metricas.data;
  const c = consumo.data;
  const consumoUsados = m.soapUsados ?? c?.usados ?? 0;
  const consumoLimite = m.soapLimite ?? c?.limite ?? 0;
  const consumoRestante = Math.max(0, consumoLimite - consumoUsados);
  const consumoPorcentaje = boundedPercent(m.soapPorcentaje ?? c?.porcentaje ?? 0);
  const periodoLabel = m.periodo?.consumo ?? c?.periodo ?? 'Periodo actual';
  const alcanceLabel = ALCANCE_LABEL[m.alcance] ?? 'Contexto activo';
  const topDiagnosticos = m.topDiagnosticos ?? [];
  const especies = m.distribucionEspecies ?? [];
  const consumoPorVet = m.consumoIaPorVeterinario ?? [];
  const consolidadoVeterinarias = m.consolidadoVeterinarias ?? [];
  const consumoBloqueado = Boolean(c?.bloqueado);
  const consumoAlto = Boolean(c?.alcanzo80);
  const progresoToneClass = consumoBloqueado
    ? 'bg-[var(--danger)]'
    : consumoAlto
      ? 'bg-[var(--warn)]'
      : 'bg-[var(--accent)]';
  const consumoAlertClass = consumoBloqueado
    ? 'border-[color-mix(in_srgb,var(--danger)_24%,var(--border))] bg-[var(--danger-soft)] text-[var(--danger)]'
    : 'border-[color-mix(in_srgb,var(--warn)_24%,var(--border))] bg-[var(--warn-soft)] text-[var(--warn)]';

  return (
    <section aria-label="Panel de métricas" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Panel — {rolLabel(rol)}
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-[var(--text)]">Rendimiento operativo</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--muted)]">
            {alcanceLabel}: pacientes, consultas, SOAP, agenda, vacunas y consumo de IA consolidados.
          </p>
        </div>
        <Badge estado={consumoBloqueado ? 'bloqueado' : 'activa'}>
          {consumoBloqueado ? 'Bloqueado' : 'Al día'}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Pacientes"
          value={m.pacientes}
          hint={`${m.pacientesAtendidos ?? 0} atendidos`}
          icon={Users}
          tone="accent"
        />
        <MetricCard
          label="Consultas"
          value={m.consultas}
          hint={`${m.consultasAprobadas ?? 0} aprobadas`}
          icon={Stethoscope}
          tone="success"
        />
        <MetricCard
          label="SOAP"
          value={m.soapGenerados ?? 0}
          hint={`${consumoUsados}/${consumoLimite || 0} usados`}
          icon={BarChart3}
          tone="info"
        />
        <MetricCard
          label="Agenda"
          value={m.citasProgramadas ?? m.citas}
          hint={`${m.citasRealizadas ?? 0} realizadas, ${m.citasNoAsistio ?? 0} no asistió`}
          icon={CalendarCheck}
          tone="accent"
        />
        <MetricCard
          label="Vacunas"
          value={m.vacunas}
          hint={`${m.vacunasProximas ?? 0} próximas, ${m.vacunasVencidas ?? 0} vencidas`}
          icon={Syringe}
          tone={m.vacunasVencidas > 0 ? 'warn' : 'success'}
        />
        <MetricCard
          label="Ahorro IA"
          value={`${m.tiempoAhorradoMinutos ?? 0} min`}
          hint={`${m.cumplimientoVacunacion ?? 0}% vacunas al día`}
          icon={Clock3}
          tone="info"
        />
      </div>

      <section className="premium-card p-5" aria-label="Consumo de IA">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="ui-metric-tile-icon shrink-0">
              <Gauge className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-[var(--text)]">Consumo de IA del periodo</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{periodoLabel}</p>
            </div>
          </div>
          <strong className="text-sm text-[var(--text)]">
            {consumoUsados}/{consumoLimite || 0}
          </strong>
        </div>

        <div className="mt-5 space-y-3">
          <div
            role="progressbar"
            aria-label="Uso de IA"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={consumoPorcentaje}
            className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)]"
          >
            <div
              className={`h-full rounded-full ${progresoToneClass}`}
              style={{ width: `${consumoPorcentaje}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--muted)]">
            <span>{consumoLimite ? `${consumoRestante} disponibles` : 'Sin límite informado'}</span>
            <span className="font-black text-[var(--text)]">{consumoPorcentaje}%</span>
          </div>
          {(consumoBloqueado || consumoAlto) && (
            <div className={`flex items-start gap-2 rounded-2xl border p-3 text-sm ${consumoAlertClass}`}>
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {consumoBloqueado
                  ? 'La cuenta alcanzó el límite de IA para este periodo.'
                  : 'La cuenta superó el 80% del consumo de IA.'}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <MetricList
          title="Diagnósticos frecuentes"
          description="Patrones clínicos detectados en consultas registradas."
          icon={Activity}
          empty="Sin diagnósticos destacados todavía."
          items={topDiagnosticos.map((d) => ({ label: d.nombre, value: d.total }))}
        />
        <MetricList
          title="Distribución por especie"
          description="Composición de pacientes dentro del alcance activo."
          icon={Users}
          empty="Sin distribución de especies disponible."
          items={especies.map((e) => ({ label: e.clave, value: e.total }))}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <MetricList
          title="Consolidado por sede"
          description="Sedes con pacientes, consultas, SOAP y vacunas vencidas."
          icon={Building2}
          empty="Sin sedes consolidadas para este contexto."
          items={consolidadoVeterinarias.slice(0, 6).map((v) => ({
            label: formatSedeLabel(v.veterinariaId),
            value: `${v.pacientes} pacientes`,
            detail: `${v.consultas} consultas, ${v.soapGenerados} SOAP, ${v.vacunasVencidas} vacunas vencidas`,
          }))}
        />
        <MetricList
          title="Consumo por veterinario"
          description="Uso individual de IA dentro del alcance autorizado."
          icon={Stethoscope}
          empty="Sin consumo por veterinario registrado."
          items={consumoPorVet.slice(0, 6).map((v) => ({
            label: v.veterinarioId,
            value: `${v.usados}/${v.limite}`,
            detail: `${boundedPercent(v.porcentaje)}% usado${v.bloqueado ? ' - bloqueado' : ''}`,
          }))}
        />
      </div>
    </section>
  );
};

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  icon: LucideIcon;
  tone: MetricTone;
}) {
  return (
    <MetricTile
      label={label}
      value={value}
      helper={hint}
      tone={tone}
      icon={<Icon className="h-5 w-5" />}
    />
  );
}

function MetricList({
  title,
  description,
  icon: Icon,
  empty,
  items,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  empty: string;
  items: Array<{ label: string; value: React.ReactNode; detail?: string }>;
}) {
  return (
    <section className="premium-card p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="ui-metric-tile-icon shrink-0">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-black text-[var(--text)]">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{description}</p>
        </div>
      </div>

      <DataList
        ariaLabel={title}
        emptyTitle={empty}
        items={items.map((item) => ({
          id: `${item.label}-${String(item.value)}`,
          title: item.label,
          metadata: item.detail,
          actions: <strong className="text-sm font-black text-[var(--text)]">{item.value}</strong>,
        }))}
      />
    </section>
  );
}

export default MetricsPanel;
export { MetricsPanel };
