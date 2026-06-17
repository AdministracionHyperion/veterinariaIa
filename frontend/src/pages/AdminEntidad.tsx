import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMe } from '../features/tenant/hooks';
import { crearInvitacion, listarMiembros, setBloqueoMiembro } from '../features/tenant/api';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { BusinessOverview } from '../features/saas/BusinessOverview';
import { Card, Button } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';

// Dashboard Admin Entidad: invitar veterinarios (enlace 48h), gestionar miembros y ver
// metricas/consumo de la entidad (PDF 03 ADMIN ENTIDAD).
const AdminEntidad: React.FC = () => {
  const { data: me } = useMe();
  const rol = me?.role ?? me?.rol ?? null;
  const orgId = me?.orgId ?? '';
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [enlace, setEnlace] = useState('');
  const [error, setError] = useState('');

  const miembros = useQuery({
    queryKey: ['miembros', orgId],
    queryFn: () => listarMiembros(orgId),
    enabled: !!orgId,
  });

  const invitar = useMutation({
    mutationFn: () => crearInvitacion(orgId, email, 'vet'),
    onSuccess: (res) => {
      setEnlace(`${window.location.origin}/invitacion?token=${res.token}`);
      setEmail('');
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la invitacion.')),
  });

  const bloqueo = useMutation({
    mutationFn: (v: { uid: string; bloqueado: boolean }) => setBloqueoMiembro(orgId, v.uid, v.bloqueado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['miembros', orgId] }),
  });

  return (
    <div style={{ display: 'grid', gap: 20, maxWidth: 1040, margin: '0 auto' }}>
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
          Administracion
        </p>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)', marginTop: 4 }}>
          Panel de la entidad
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
          Vision consolidada de consumo, metricas y equipo vinculado.
        </p>
      </div>
      <BusinessOverview rol={rol} profile={me ?? null} />
      <MetricsPanel rol={rol} />

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Invitar veterinario</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Genera un enlace temporal para sumar usuarios al contexto de la entidad.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="email"
            aria-label="Email del veterinario"
            placeholder="veterinario@clinica.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ flex: 1, minWidth: 240, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <Button onClick={() => invitar.mutate()} disabled={!email || invitar.isPending}>
            Generar invitacion (48h)
          </Button>
        </div>
        {error && <p role="alert" style={{ color: 'var(--danger)', marginTop: 8 }}>{error}</p>}
        {enlace && (
          <div style={{ marginTop: 12 }}>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>Comparte este enlace (valido 48h):</p>
            <code style={{ wordBreak: 'break-all', fontSize: 12 }}>{enlace}</code>
          </div>
        )}
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Miembros</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Equipo actual y bloqueos operativos.
        </p>
        {miembros.isLoading && <p style={{ color: 'var(--muted)' }}>Cargando...</p>}
        {(miembros.data ?? []).length === 0 && !miembros.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Aun no hay miembros.</p>
        )}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {(miembros.data ?? []).map((m) => (
            <li key={m.uid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 12, border: '1px solid var(--border)', borderRadius: 12 }}>
              <span>{m.uid} · <strong>{m.rol}</strong> {m.bloqueado && '(bloqueado)'}</span>
              <Button variant="ghost" onClick={() => bloqueo.mutate({ uid: m.uid, bloqueado: !m.bloqueado })}>
                {m.bloqueado ? 'Desbloquear' : 'Bloquear'}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default AdminEntidad;
export { AdminEntidad };
