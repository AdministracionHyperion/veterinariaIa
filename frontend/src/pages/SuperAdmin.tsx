import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listarPlanes, crearPlan, listarPagos, type Plan } from '../features/saas/api';
import { useMe } from '../features/tenant/hooks';
import {
  aprobarSolicitudTecnica,
  listarSolicitudesTecnicas,
  rechazarSolicitudTecnica,
} from '../features/tenant/api';
import {
  listarAuditoriaBackoffice,
  listarConsumosBackoffice,
  listarEntidadesBackoffice,
  listarSuscripcionesBackoffice,
  listarVeterinariasBackoffice,
  listarVeterinariosBackoffice,
} from '../features/backoffice/api';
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

const listStyle: React.CSSProperties = { listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 };
const itemStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 12,
  padding: 12,
  border: '1px solid var(--border)',
  borderRadius: 12,
  flexWrap: 'wrap',
};

// Dashboard Super Admin: catalogo de planes, eventos Wompi y metricas globales.
const SuperAdmin: React.FC = () => {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [nuevo, setNuevo] = useState<Omit<Plan, 'id'>>(planVacio);

  const planes = useQuery({ queryKey: ['planes'], queryFn: listarPlanes });
  const pagos = useQuery({ queryKey: ['pagos'], queryFn: listarPagos });
  const entidades = useQuery({ queryKey: ['backoffice-entidades'], queryFn: listarEntidadesBackoffice });
  const veterinarias = useQuery({ queryKey: ['backoffice-veterinarias'], queryFn: listarVeterinariasBackoffice });
  const veterinarios = useQuery({ queryKey: ['backoffice-veterinarios'], queryFn: listarVeterinariosBackoffice });
  const consumos = useQuery({ queryKey: ['backoffice-consumos'], queryFn: listarConsumosBackoffice });
  const suscripciones = useQuery({ queryKey: ['backoffice-suscripciones'], queryFn: listarSuscripcionesBackoffice });
  const auditoria = useQuery({ queryKey: ['backoffice-auditoria'], queryFn: listarAuditoriaBackoffice });
  const solicitudesTecnicas = useQuery({
    queryKey: ['solicitudes-tecnicas'],
    queryFn: () => listarSolicitudesTecnicas(),
  });
  const crear = useMutation({
    mutationFn: () => crearPlan(nuevo),
    onSuccess: () => {
      setNuevo(planVacio);
      qc.invalidateQueries({ queryKey: ['planes'] });
    },
  });
  const aprobar = useMutation({
    mutationFn: (id: string) => aprobarSolicitudTecnica(id, 'Vinculacion aprobada por Area Tecnica.'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['solicitudes-tecnicas'] }),
  });
  const rechazar = useMutation({
    mutationFn: (id: string) => rechazarSolicitudTecnica(id, 'Vinculacion rechazada por Area Tecnica.'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['solicitudes-tecnicas'] }),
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

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
        {[
          ['Entidades', entidades.data?.length ?? 0],
          ['Veterinarias', veterinarias.data?.length ?? 0],
          ['Veterinarios', veterinarios.data?.length ?? 0],
          ['Solicitudes tecnicas', solicitudesTecnicas.data?.length ?? 0],
        ].map(([label, total]) => (
          <Card key={label} className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</p>
            <strong style={{ color: 'var(--text)', fontSize: 24 }}>{total}</strong>
          </Card>
        ))}
      </section>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Organizaciones globales</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Vista de soporte con entidades, veterinarias y veterinarios filtrados por el backend.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Entidades</h3>
            {(entidades.data ?? []).length === 0 && !entidades.isLoading && (
              <p style={{ color: 'var(--muted)' }}>Sin entidades.</p>
            )}
            <ul style={listStyle}>
              {(entidades.data ?? []).slice(0, 6).map((e) => (
                <li key={e.id} style={itemStyle}>
                  <span>{e.nombre}</span>
                  <span style={{ color: 'var(--muted)' }}>{e.estado}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Veterinarias</h3>
            {(veterinarias.data ?? []).length === 0 && !veterinarias.isLoading && (
              <p style={{ color: 'var(--muted)' }}>Sin veterinarias.</p>
            )}
            <ul style={listStyle}>
              {(veterinarias.data ?? []).slice(0, 6).map((v) => (
                <li key={v.id} style={itemStyle}>
                  <span>{v.nombre}</span>
                  <span style={{ color: 'var(--muted)' }}>{v.estado}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Veterinarios</h3>
            {(veterinarios.data ?? []).length === 0 && !veterinarios.isLoading && (
              <p style={{ color: 'var(--muted)' }}>Sin veterinarios.</p>
            )}
            <ul style={listStyle}>
              {(veterinarios.data ?? []).slice(0, 6).map((v) => (
                <li key={v.id} style={itemStyle}>
                  <span>{v.email ?? v.uid}</span>
                  <span style={{ color: 'var(--muted)' }}>{v.veterinariaId ?? v.entidadId ?? v.orgId}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Area Tecnica</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Solicitudes de vinculacion de veterinarios con conflicto de organizacion o plan.
        </p>
        {solicitudesTecnicas.isLoading && <p style={{ color: 'var(--muted)' }}>Cargando...</p>}
        {(solicitudesTecnicas.data ?? []).length === 0 && !solicitudesTecnicas.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Sin solicitudes tecnicas.</p>
        )}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {(solicitudesTecnicas.data ?? []).map((s) => (
            <li key={s.id} style={{ display: 'grid', gap: 8, padding: 12, border: '1px solid var(--border)', borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span>
                  <strong>{s.emailInvitado}</strong> - {s.rolSolicitado}
                </span>
                <Badge estado={s.estado === 'pendiente' ? 'pendiente' : s.estado}>{s.estado}</Badge>
              </div>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                {s.conflicto ?? s.motivo ?? 'Solicitud pendiente de decision tecnica.'}
              </span>
              {s.estado === 'pendiente' && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button onClick={() => aprobar.mutate(s.id)} disabled={aprobar.isPending || rechazar.isPending}>
                    Aprobar vinculacion
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => rechazar.mutate(s.id)}
                    disabled={aprobar.isPending || rechazar.isPending}
                  >
                    Rechazar
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <MetricsPanel rol={me?.role ?? me?.rol} />
      <BillingSummary pagos={pagos.data ?? []} isLoading={pagos.isLoading} />

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Consumo y suscripciones globales</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Lectura operativa para soporte; cambios de pago siguen fuera de este flujo.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Consumos</h3>
            {(consumos.data ?? []).length === 0 && !consumos.isLoading && (
              <p style={{ color: 'var(--muted)' }}>Sin consumos.</p>
            )}
            <ul style={listStyle}>
              {(consumos.data ?? []).slice(0, 6).map((c) => (
                <li key={c.id} style={itemStyle}>
                  <span>{c.scopeId ?? c.id} - {c.periodo}</span>
                  <strong>{c.usados}{typeof c.limite === 'number' ? `/${c.limite}` : ''}</strong>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Suscripciones</h3>
            {(suscripciones.data ?? []).length === 0 && !suscripciones.isLoading && (
              <p style={{ color: 'var(--muted)' }}>Sin suscripciones.</p>
            )}
            <ul style={listStyle}>
              {(suscripciones.data ?? []).slice(0, 6).map((s) => (
                <li key={String(s.id)} style={itemStyle}>
                  <span>{String(s.planOwnerId ?? s.veterinarioId ?? s.orgId ?? s.id)}</span>
                  <span style={{ color: 'var(--muted)' }}>{String(s.estado ?? 'sin_estado')}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Auditoria global</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Ultimos eventos criticos registrados por la API.
        </p>
        {(auditoria.data ?? []).length === 0 && !auditoria.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Sin eventos de auditoria.</p>
        )}
        <ul style={listStyle}>
          {(auditoria.data ?? []).slice(0, 8).map((a) => (
            <li key={a.id} style={itemStyle}>
              <span>{a.accion ?? 'evento'} - {a.actorUid ?? 'sistema'}</span>
              <span style={{ color: 'var(--muted)' }}>{a.orgId ?? 'global'}</span>
            </li>
          ))}
        </ul>
      </Card>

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
