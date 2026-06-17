import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listarPlanes, crearPlan, listarPagos, type Plan } from '../features/saas/api';
import { useMe } from '../features/tenant/hooks';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { BillingSummary } from '../features/saas/BillingSummary';
import { Card, Button, Badge } from '../components/ui/Primitives';

const planVacio: Omit<Plan, 'id'> = {
  nombre: '',
  precioMensualCOP: 0,
  precioAnualCOP: 0,
  asientosMax: 1,
  limiteHistoriasMes: 50,
  historiasGratisTrial: 10,
  tipo: 'ambos',
  activo: true,
};

// Dashboard Super Admin: catalogo de planes, eventos Wompi y metricas globales.
const SuperAdmin: React.FC = () => {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [nuevo, setNuevo] = useState<Omit<Plan, 'id'>>(planVacio);

  const planes = useQuery({ queryKey: ['planes'], queryFn: listarPlanes });
  const pagos = useQuery({ queryKey: ['pagos'], queryFn: listarPagos });
  const crear = useMutation({
    mutationFn: () => crearPlan(nuevo),
    onSuccess: () => {
      setNuevo(planVacio);
      qc.invalidateQueries({ queryKey: ['planes'] });
    },
  });

  return (
    <div style={{ display: 'grid', gap: 20, maxWidth: 1080, margin: '0 auto' }}>
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: 24,
          boxShadow: '0 18px 45px -32px rgba(15, 23, 42, 0.45)',
        }}
      >
        <p style={{ color: '#0F6E56', fontSize: 12, fontWeight: 800, textTransform: 'uppercase' }}>
          Soporte plataforma
        </p>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)', marginTop: 4 }}>Super Admin</h1>
        <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
          Planes, pagos recientes y metricas globales para soporte operativo.
        </p>
      </div>
      <MetricsPanel rol={me?.rol} />
      <BillingSummary pagos={pagos.data ?? []} isLoading={pagos.isLoading} />

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Crear plan</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 }}>
          <input
            aria-label="Nombre del plan"
            placeholder="Nombre"
            value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <input
            aria-label="Precio mensual"
            type="number"
            placeholder="Precio mensual COP"
            value={nuevo.precioMensualCOP}
            onChange={(e) => setNuevo({ ...nuevo, precioMensualCOP: Number(e.target.value) })}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <input
            aria-label="Asientos maximos"
            type="number"
            placeholder="Asientos"
            value={nuevo.asientosMax}
            onChange={(e) => setNuevo({ ...nuevo, asientosMax: Number(e.target.value) })}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <input
            aria-label="Limite historias por mes"
            type="number"
            placeholder="Limite IA/mes"
            value={nuevo.limiteHistoriasMes}
            onChange={(e) => setNuevo({ ...nuevo, limiteHistoriasMes: Number(e.target.value) })}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={() => crear.mutate()} disabled={!nuevo.nombre || crear.isPending}>
            Crear plan
          </Button>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Planes</h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {(planes.data ?? []).map((p) => (
            <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: 12, border: '1px solid var(--border)', borderRadius: 12 }}>
              <span>
                {p.nombre} - ${p.precioMensualCOP}/mes - {p.asientosMax} asientos - {p.limiteHistoriasMes} IA/mes
              </span>
              <Badge estado={p.activo ? 'activa' : 'cancelada'}>{p.activo ? 'activo' : 'inactivo'}</Badge>
            </li>
          ))}
          {(planes.data ?? []).length === 0 && <li style={{ color: 'var(--muted)' }}>Sin planes.</li>}
        </ul>
      </Card>
    </div>
  );
};

export default SuperAdmin;
export { SuperAdmin };
