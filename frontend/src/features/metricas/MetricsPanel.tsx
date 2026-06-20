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
import { Badge, Skeleton } from '../../components/ui/Primitives';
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

const TONE_CLASS: Record<MetricTone, string> = {
  accent: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  info: 'bg-[var(--info-soft)] text-[var(--info)]',
  success: 'bg-[var(--success-soft)] text-[var(--success)]',
  warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)]',
};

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
            <div key={index} className="metric-tile min-h-[142px] p-5">
              <Skeleton height={18} width="46%" />
              <Skeleton className="mt-4" height={34} width="34%" />
              <Skeleton className="mt-3" height={14} width="72%" />
            </div>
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
            <h2 className="text-base font-black text-slate-950">No se pudieron cargar las métricas</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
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

  return (
    <section aria-label="Panel de métricas" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            Panel — {rolLabel(rol)}
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">Rendimiento operativo</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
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
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Gauge className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-950">Consumo de IA del periodo</h3>
              <p className="mt-1 text-sm text-slate-500">{periodoLabel}</p>
            </div>
          </div>
          <strong className="text-sm text-slate-700">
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
            className="h-3 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80"
          >
            <div
              className={`h-full rounded-full ${
                consumoBloqueado ? 'bg-red-500' : consumoAlto ? 'bg-amber-500' : 'bg-[var(--accent)]'
              }`}
              style={{ width: `${consumoPorcentaje}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <span>{consumoLimite ? `${consumoRestante} disponibles` : 'Sin límite informado'}</span>
            <span className="font-black text-slate-900">{consumoPorcentaje}%</span>
          </div>
          {(consumoBloqueado || consumoAlto) && (
            <div
              className={`flex items-start gap-2 rounded-2xl border p-3 text-sm ${
                consumoBloqueado
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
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
    <article className="metric-tile min-h-[142px] p-5">
      <div className="flex h-full flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${TONE_CLASS[tone]}`}>
            <Icon className="h-5 w-5" />
          </span>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{label}</p>
          <strong className="mt-1 block break-words text-2xl font-black text-slate-950">{value}</strong>
          <p className="mt-1 text-xs leading-5 text-slate-500">{hint}</p>
        </div>
      </div>
    </article>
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
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-black text-slate-950">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-500">
          {empty}
        </div>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => (
            <li
              key={`${item.label}-${String(item.value)}`}
              className="rounded-2xl border border-slate-200/80 bg-white/78 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-sm font-bold text-slate-800">{item.label}</span>
                <strong className="shrink-0 text-sm font-black text-slate-950">{item.value}</strong>
              </div>
              {item.detail ? <p className="mt-1 text-xs leading-5 text-slate-500">{item.detail}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default MetricsPanel;
export { MetricsPanel };
