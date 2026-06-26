import React, { useState } from 'react';
import { Badge, Button, Card, EmptyState, SectionHeader } from '../../components/ui/Primitives';
import type {
  ActualizarSystemConfigInput,
  SystemCatalogoVacunaBase,
  SystemConfigDefaults,
  SystemConfigPublicView,
} from '../../features/plataforma/api';

interface ConfiguracionPanelProps {
  config?: SystemConfigPublicView;
  isLoading?: boolean;
  isSaving?: boolean;
  onSave?: (input: ActualizarSystemConfigInput) => void;
}

export const ConfiguracionPanel: React.FC<ConfiguracionPanelProps> = ({
  config,
  isLoading,
  isSaving,
  onSave,
}) => {
  const defaults = config?.defaults;
  const integrations = config?.integrations;
  const lastRun = integrations?.jobs.lastRun;
  const formKey = config
    ? JSON.stringify({
        defaults: config.defaults,
        operational: config.operational,
        catalogo: config.catalogoVacunasBase,
      })
    : 'empty';

  return (
    <div className="grid gap-5" data-testid="superadmin-configuracion-panel">
      <Card className="premium-card">
        <SectionHeader
          title="Configuracion global"
          description="Defaults operativos editables por Super Admin. La API valida, persiste y audita cada cambio."
        />
        {!config && !isLoading ? (
          <EmptyState
            variant="controlled"
            titulo="Configuracion no disponible"
            mensaje="La API no devolvio configuracion segura de plataforma. La consola queda en modo cerrado hasta recibir defaults validos."
          />
        ) : null}
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ConfigTile label="Trial/gracia" value={`${defaults?.suscripcionDiasGracia ?? '-'} dias`} hint="Gracia logica para suscripciones." />
          <ConfigTile label="Alerta consumo" value={`${defaults?.consumoAlertaPorcentaje ?? '-'}%`} hint="Umbral operativo de alerta." />
          <ConfigTile label="Audio" value={`${defaults?.duracionMaximaAudioMinutos ?? '-'} min`} hint="Duracion maxima por captura clinica." />
          <ConfigTile label="Citas" value={`${defaults?.citaProximaHoras ?? '-'}h / ${defaults?.citaDiaAnteriorHoras ?? '-'}h`} hint="Ventanas de recordatorio." />
          <ConfigTile label="Invitaciones" value={`${defaults?.invitacionTtlHoras ?? '-'}h`} hint="TTL operativo de enlaces." />
          <ConfigTile label="Catalogo vacunas" value={`${config?.catalogoVacunasBase?.length ?? 0}`} hint="Base editable servida por API." />
        </div>

        {config ? (
          <ConfigForm
            key={formKey}
            defaults={config.defaults}
            schedulerDefault={config.operational?.schedulerAutoRunEnabled ?? false}
            catalogoBase={config.catalogoVacunasBase ?? []}
            isSaving={isSaving}
            onSave={onSave}
          />
        ) : null}
      </Card>

      <Card className="premium-card">
        <SectionHeader title="Integraciones" description="Estado seguro: lectura, sin secretos y sin llamadas reales desde el cliente." />
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <IntegrationTile title="Email" status={integrations?.email.mode ?? 'unknown'} copy={integrations?.email.realProviderConfigured ? 'Proveedor server-side configurado.' : 'Proveedor real no configurado o modo mock/controlado.'} />
          <IntegrationTile title="WhatsApp" status={integrations?.whatsapp.mode ?? 'unknown'} copy="Solo link seguro; API real deshabilitada." />
          <IntegrationTile title="Wompi" status={integrations?.wompi.globalSecretsPresent ? 'server-side' : 'pendiente'} copy="Checkout global deshabilitado; secretos no se exponen ni se solicitan desde esta pantalla." />
          <IntegrationTile title="Jobs" status={integrations?.jobs.queueDriver ?? 'unknown'} copy={`Scheduler auto-run: ${integrations?.jobs.schedulerAutoRunEnabled ? 'activo' : 'deshabilitado'}. Guard: ${integrations?.jobs.workerGuard ?? 'n/a'}.`} />
        </div>
        {lastRun ? (
          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <strong>Ultima corrida de jobs</strong>
              <Badge estado={lastRun.ok ? 'ok' : 'error'}>{lastRun.ok ? 'ok' : 'error'}</Badge>
            </div>
            <p className="mt-2 text-[var(--muted)]">
              {lastRun.ranAt ?? 'sin fecha'} - creados {lastRun.created ?? 0} - omitidos {lastRun.skipped ?? 0} - actualizados {lastRun.updated ?? 0} - errores {lastRun.errors ?? 0}
            </p>
          </div>
        ) : null}
        {config?.notes?.length ? (
          <ul className="mt-4 grid gap-2 text-sm text-[var(--muted)]">
            {config.notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        ) : null}
      </Card>

      <Card className="premium-card">
        <SectionHeader
          title="P2 controlado"
          description="Capacidades avanzadas visibles para soporte sin activar proveedores, IA automatica, DIAN ni mapas externos."
        />
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(config?.phase2 ?? []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between gap-3">
                <strong>{item.label}</strong>
                <Badge estado={item.status}>{item.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">{item.summary}</p>
              <p className="mt-2 text-xs font-semibold text-[var(--muted)]">{item.guard}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

const ConfigForm: React.FC<{
  defaults: SystemConfigDefaults;
  schedulerDefault: boolean;
  catalogoBase: SystemCatalogoVacunaBase[];
  isSaving?: boolean;
  onSave?: (input: ActualizarSystemConfigInput) => void;
}> = ({ defaults, schedulerDefault, catalogoBase, isSaving, onSave }) => {
  const [draft, setDraft] = useState<SystemConfigDefaults>(defaults);
  const [schedulerAutoRunEnabled, setSchedulerAutoRunEnabled] = useState(schedulerDefault);
  const [catalogoText, setCatalogoText] = useState(() => JSON.stringify(catalogoBase, null, 2));
  const [catalogoError, setCatalogoError] = useState<string | null>(null);

  const setNumber = (key: keyof SystemConfigDefaults, value: string) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    setDraft((current) => ({ ...current, [key]: parsed }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const parsed = JSON.parse(catalogoText) as unknown;
      if (!Array.isArray(parsed)) {
        setCatalogoError('El catalogo debe ser un arreglo JSON.');
        return;
      }
      setCatalogoError(null);
      onSave?.({
        ...draft,
        schedulerAutoRunEnabled,
        catalogoVacunasBase: parsed as SystemCatalogoVacunaBase[],
      });
    } catch {
      setCatalogoError('JSON invalido en catalogo de vacunas.');
    }
  };

  return (
    <form className="mt-5 grid gap-4" onSubmit={submit}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <NumberField label="Dias por vencer" min={1} max={30} value={draft.suscripcionDiasPorVencer} onChange={(value) => setNumber('suscripcionDiasPorVencer', value)} />
        <NumberField label="Dias de gracia" min={0} max={30} value={draft.suscripcionDiasGracia} onChange={(value) => setNumber('suscripcionDiasGracia', value)} />
        <NumberField label="Alerta consumo %" min={1} max={100} value={draft.consumoAlertaPorcentaje} onChange={(value) => setNumber('consumoAlertaPorcentaje', value)} />
        <NumberField label="Sesion inactiva h" min={1} max={168} value={draft.sesionInactivaHoras} onChange={(value) => setNumber('sesionInactivaHoras', value)} />
        <NumberField label="Audio max min" min={1} max={180} value={draft.duracionMaximaAudioMinutos} onChange={(value) => setNumber('duracionMaximaAudioMinutos', value)} />
        <NumberField label="Cita proxima h" min={1} max={48} value={draft.citaProximaHoras} onChange={(value) => setNumber('citaProximaHoras', value)} />
        <NumberField label="No asistio desde h" min={1} max={168} value={draft.citaDiaAnteriorHoras} onChange={(value) => setNumber('citaDiaAnteriorHoras', value)} />
        <NumberField label="Ventana vacunas dias" min={1} max={365} value={draft.vacunasVentanaProximaDias} onChange={(value) => setNumber('vacunasVentanaProximaDias', value)} />
        <NumberField label="TTL invitacion h" min={1} max={168} value={draft.invitacionTtlHoras} onChange={(value) => setNumber('invitacionTtlHoras', value)} />
      </div>

      <label className="grid gap-2 text-sm font-semibold text-[var(--text)]">
        Catalogo base vacunas JSON
        <textarea
          aria-label="Catalogo base vacunas JSON"
          className="min-h-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
          value={catalogoText}
          onChange={(event) => setCatalogoText(event.target.value)}
          spellCheck={false}
        />
        <span className="text-xs font-normal text-[var(--muted)]">
          Campos requeridos: codigo, especie, nombre y descripcion. intervaloDias es opcional.
        </span>
        {catalogoError ? <span role="alert" className="text-xs text-[var(--danger)]">{catalogoError}</span> : null}
      </label>

      <label className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm">
        <input
          type="checkbox"
          checked={schedulerAutoRunEnabled}
          onChange={(event) => setSchedulerAutoRunEnabled(event.target.checked)}
        />
        <span>
          <strong className="block text-[var(--text)]">Scheduler auto-run declarado</strong>
          <span className="text-[var(--muted)]">No ejecuta jobs desde el navegador; el endpoint interno conserva x-worker-secret.</span>
        </span>
      </label>

      <div className="flex justify-end">
        <Button type="submit" disabled={!onSave || isSaving}>
          {isSaving ? 'Guardando...' : 'Guardar configuracion'}
        </Button>
      </div>
    </form>
  );
};

const NumberField: React.FC<{
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: string) => void;
}> = ({ label, min, max, value, onChange }) => (
  <label className="grid gap-1 text-sm font-semibold text-[var(--text)]">
    {label}
    <input
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold outline-none focus:border-[var(--accent)]"
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);

const ConfigTile: React.FC<{ label: string; value: string; hint: string }> = ({ label, value, hint }) => (
  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
    <p className="text-xs font-black uppercase tracking-[0.12em] text-[var(--muted)]">{label}</p>
    <strong className="mt-1 block text-xl text-[var(--text)]">{value}</strong>
    <p className="mt-1 text-sm text-[var(--muted)]">{hint}</p>
  </div>
);

const IntegrationTile: React.FC<{ title: string; status: string; copy: string }> = ({ title, status, copy }) => (
  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
    <div className="flex items-center justify-between gap-3">
      <strong>{title}</strong>
      <Badge estado={status}>{status}</Badge>
    </div>
    <p className="mt-2 text-sm text-[var(--muted)]">{copy}</p>
  </div>
);
