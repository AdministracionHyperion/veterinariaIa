import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { obtenerMetricas, obtenerConsumo } from './api';
import { Card, Skeleton } from '../../components/ui/Primitives';
import { rolLabel, type Rol } from '../../lib/rbac';

const ALCANCE_LABEL: Record<string, string> = {
  global: 'Toda la plataforma',
  entidad: 'Tu entidad',
  individual: 'Tu actividad',
};

// Panel de metricas + consumo, alcance segun rol (Super Admin: global; Admin: entidad;
// Vet: individual). Los datos vienen de /v1/metricas y /v1/consumo (server-side).
const MetricsPanel: React.FC<{ rol?: Rol | null }> = ({ rol }) => {
  const metricas = useQuery({ queryKey: ['metricas'], queryFn: obtenerMetricas });
  const consumo = useQuery({ queryKey: ['consumo'], queryFn: obtenerConsumo });

  if (metricas.isLoading) {
    return (
      <Card>
        <Skeleton height={20} width={180} />
      </Card>
    );
  }
  if (metricas.isError || !metricas.data) {
    return (
      <Card>
        <div style={{ color: 'var(--muted)' }}>No se pudieron cargar las métricas.</div>
      </Card>
    );
  }

  const m = metricas.data;
  const c = consumo.data;
  const tarjetas = [
    { label: 'Pacientes', valor: m.pacientes },
    { label: 'Consultas', valor: m.consultas },
    { label: 'Citas', valor: m.citas },
    { label: 'Vacunas', valor: m.vacunas },
  ];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>
          Panel — {rolLabel(rol)}
        </h2>
        <span style={{ color: 'var(--muted)', fontSize: 13 }}>{ALCANCE_LABEL[m.alcance]}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {tarjetas.map((t) => (
          <Card key={t.label}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text)' }}>{t.valor}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>{t.label}</div>
          </Card>
        ))}
      </div>

      {c && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontWeight: 600 }}>Consumo IA ({c.periodo})</span>
            <span style={{ color: c.bloqueado ? 'var(--danger)' : 'var(--muted)' }}>
              {c.usados}/{c.limite}
            </span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)' }}>
            <div
              style={{
                height: 8,
                width: `${Math.min(100, c.porcentaje)}%`,
                borderRadius: 999,
                background: c.bloqueado ? 'var(--danger)' : c.alcanzo80 ? 'var(--warn)' : 'var(--success)',
              }}
            />
          </div>
          {c.bloqueado && (
            <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>
              Límite alcanzado: la generación con IA está bloqueada hasta el próximo periodo o cambio de plan.
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default MetricsPanel;
export { MetricsPanel };
