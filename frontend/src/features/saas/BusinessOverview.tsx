import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, CreditCard, Gauge } from 'lucide-react';
import { miSuscripcion } from './api';
import { obtenerConsumo } from '../metricas/api';
import { Badge, MetricTile, SectionHeader, Skeleton } from '../../components/ui/Primitives';
import { puedeGestionarSuscripcion, type RbacProfileLike, type Rol } from '../../lib/rbac';
import {
  consumoPorcentaje,
  consumoScopeLabel,
  estadoCuentaVisual,
  formatBusinessDate,
} from './business';

interface BusinessOverviewProps {
  rol?: Rol | null;
  profile?: RbacProfileLike | null;
  compact?: boolean;
}

type BusinessTone = 'accent' | 'info' | 'success' | 'warn' | 'danger' | 'neutral';

const BusinessMetric: React.FC<{
  label: string;
  value: React.ReactNode;
  tone?: BusinessTone;
}> = ({ label, value, tone = 'accent' }) => (
  <MetricTile
    label={label}
    value={<span className="business-overview-metric-value">{value}</span>}
    tone={tone}
    className="business-overview-metric"
  />
);

const BusinessOverview: React.FC<BusinessOverviewProps> = ({ rol, profile, compact = false }) => {
  const suscripcion = useQuery({
    queryKey: ['suscripcion-me'],
    queryFn: miSuscripcion,
    retry: false,
  });
  const consumo = useQuery({
    queryKey: ['consumo'],
    queryFn: obtenerConsumo,
    retry: false,
  });

  const sub = suscripcion.data?.suscripcion ?? null;
  const asientos = suscripcion.data?.asientos ?? null;
  const estado = estadoCuentaVisual(sub?.estado);
  const porcentaje = consumoPorcentaje(consumo.data);
  const planLabel = sub?.planNombre ?? sub?.planId ?? 'Sin plan activo';
  const vigenteHasta = formatBusinessDate(sub?.vigenteHasta);
  const trialHasta = formatBusinessDate(sub?.trialHasta);
  const limite = consumo.data?.limite ?? sub?.limiteHistoriasMes ?? null;
  const puedeGestionarPlan = puedeGestionarSuscripcion(profile ?? rol);
  const scopeLabel = consumoScopeLabel(rol);
  const description = `${scopeLabel} con datos reales de la cuenta activa.`;
  const usageState = consumo.data?.bloqueado ? 'danger' : consumo.data?.alcanzo80 ? 'warn' : 'success';

  return (
    <section
      aria-label="Resumen de negocio"
      className={compact ? 'business-overview business-overview-compact' : 'business-overview premium-card'}
    >
      {compact ? (
        <SectionHeader
          title="Plan, consumo y estado"
          description={description}
          action={<Badge estado={estado.badgeEstado}>{estado.label}</Badge>}
        />
      ) : (
        <div className="business-overview-header">
          <div className="business-overview-heading">
            <div className="business-overview-heading-icon">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="business-overview-title">Plan, consumo y estado</h2>
              <p className="business-overview-description">
                <span>{scopeLabel}</span>
                <span> con datos reales de la cuenta activa.</span>
              </p>
            </div>
          </div>
          <Badge estado={estado.badgeEstado}>{estado.label}</Badge>
        </div>
      )}

      {suscripcion.isLoading && <Skeleton height={40} />}
      {!suscripcion.isLoading && suscripcion.isError && (
        <p role="alert" className="business-overview-error">
          No fue posible cargar la suscripción.
        </p>
      )}

      {!suscripcion.isLoading && !suscripcion.isError && (
        <div className="business-overview-metrics">
          <BusinessMetric label="Plan actual" value={planLabel} tone="accent" />
          <BusinessMetric label="Ciclo" value={sub?.ciclo ?? 'No definido'} tone="neutral" />
          <BusinessMetric label="Vigencia" value={vigenteHasta ?? trialHasta ?? 'Sin vencimiento registrado'} tone="info" />
          <BusinessMetric label="Asientos" value={asientos ? `${asientos.usados}/${asientos.max}` : 'No disponible'} tone="success" />
        </div>
      )}

      <div className="business-overview-usage" data-compact={compact ? 'true' : 'false'}>
        <div className="business-overview-usage-header">
          <div className="business-overview-usage-title-row">
            <Gauge className="business-overview-usage-icon" />
            <h3 className="business-overview-subtitle">Consumo del período</h3>
          </div>
          {consumo.data?.periodo && (
            <span className="business-overview-period">{consumo.data.periodo}</span>
          )}
        </div>

        {consumo.isLoading && <Skeleton height={28} />}
        {!consumo.isLoading && consumo.isError && (
          <p role="alert" className="business-overview-muted">
            Consumo no disponible para este contexto.
          </p>
        )}
        {!consumo.isLoading && !consumo.isError && consumo.data && (
          <div className="business-overview-usage-body">
            <div
              role="progressbar"
              aria-label="Uso del plan"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={porcentaje}
              className="business-overview-progress-track"
            >
              <div
                className="business-overview-progress-fill"
                data-state={usageState}
                style={{ width: `${porcentaje}%` }}
              />
            </div>
            <div className="business-overview-usage-row">
              <span>
                {consumo.data.usados} usados
                {typeof limite === 'number' ? ` de ${limite}` : ''}
              </span>
              <span className="business-overview-percent">{porcentaje}%</span>
            </div>
            {(consumo.data.alcanzo80 || consumo.data.bloqueado) && (
              <div className="business-overview-alert" data-state={usageState}>
                <AlertTriangle className="business-overview-alert-icon" />
                <span>
                  {consumo.data.bloqueado
                    ? 'Consumo bloqueado por límite alcanzado.'
                    : 'Alerta: consumo alto del plan.'}
                </span>
              </div>
            )}
          </div>
        )}
        {!consumo.isLoading && !consumo.isError && !consumo.data && (
          <p className="business-overview-muted">Aún no hay consumo registrado para este período.</p>
        )}
      </div>

      <div className="business-overview-footer" data-compact={compact ? 'true' : 'false'}>
        <p className="business-overview-footer-copy">
          {rol === 'admin_veterinaria' && !puedeGestionarPlan
            ? 'Plan heredado de la entidad. Puedes consultar el estado, pero la gestión de pagos pertenece al admin de entidad.'
            : estado.detalle}
        </p>
        {puedeGestionarPlan && (
          <Link
            to="/suscripcion"
            className="ui-button business-overview-cta"
            data-size="md"
            data-variant="secondary"
          >
            Gestionar suscripción
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </section>
  );
};

export default BusinessOverview;
export { BusinessOverview };
