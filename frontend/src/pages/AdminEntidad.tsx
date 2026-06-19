import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMe } from '../features/tenant/hooks';
import { crearInvitacion, listarSolicitudesTecnicas } from '../features/tenant/api';
import {
  actualizarEntidadBackoffice,
  crearVeterinariaBackoffice,
  listarConsumosBackoffice,
  listarMiembrosBackoffice,
  listarVeterinariasBackoffice,
  obtenerEntidadBackoffice,
  setBloqueoMiembroBackoffice,
} from '../features/backoffice/api';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { BusinessOverview } from '../features/saas/BusinessOverview';
import { Card, Button } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';

const listStyle: React.CSSProperties = { listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 };
const itemStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 12,
  padding: 12,
  border: '1px solid var(--border)',
  borderRadius: 12,
};

const AdminEntidad: React.FC = () => {
  const { data: me } = useMe();
  const rol = me?.role ?? me?.rol ?? null;
  const orgId = me?.orgId ?? '';
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [enlace, setEnlace] = useState('');
  const [error, setError] = useState('');
  const [nombreEntidad, setNombreEntidad] = useState('');
  const [nuevaVeterinaria, setNuevaVeterinaria] = useState('');

  const entidad = useQuery({
    queryKey: ['backoffice-entidad', orgId],
    queryFn: obtenerEntidadBackoffice,
    enabled: !!orgId,
  });
  const veterinarias = useQuery({
    queryKey: ['backoffice-veterinarias', orgId],
    queryFn: listarVeterinariasBackoffice,
    enabled: !!orgId,
  });
  const miembros = useQuery({
    queryKey: ['backoffice-miembros', orgId],
    queryFn: listarMiembrosBackoffice,
    enabled: !!orgId,
  });
  const consumos = useQuery({
    queryKey: ['backoffice-consumos', orgId],
    queryFn: listarConsumosBackoffice,
    enabled: !!orgId,
  });
  const solicitudes = useQuery({
    queryKey: ['solicitudes-tecnicas', orgId],
    queryFn: () => listarSolicitudesTecnicas(),
    enabled: !!orgId,
  });

  React.useEffect(() => {
    if (entidad.data?.nombre) setNombreEntidad(entidad.data.nombre);
  }, [entidad.data?.nombre]);

  const invitar = useMutation({
    mutationFn: () => crearInvitacion(orgId, email, 'vet'),
    onSuccess: (res) => {
      setEnlace(`${window.location.origin}/invitacion?token=${res.token}`);
      setEmail('');
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la invitacion.')),
  });

  const actualizarEntidad = useMutation({
    mutationFn: () => actualizarEntidadBackoffice({ nombre: nombreEntidad }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['backoffice-entidad', orgId] }),
  });

  const crearSede = useMutation({
    mutationFn: () => crearVeterinariaBackoffice({ nombre: nuevaVeterinaria, planOwnerType: 'entidad' }),
    onSuccess: () => {
      setNuevaVeterinaria('');
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias', orgId] });
    },
  });

  const bloqueo = useMutation({
    mutationFn: (v: { id: string; bloqueado: boolean }) => setBloqueoMiembroBackoffice(v.id, v.bloqueado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['backoffice-miembros', orgId] }),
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
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Datos de entidad</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Informacion basica de la cadena activa.
        </p>
        {entidad.isError && <p role="alert" style={{ color: 'var(--danger)' }}>No se pudo cargar la entidad.</p>}
        {!entidad.isLoading && !entidad.data && !entidad.isError && (
          <p style={{ color: 'var(--muted)' }}>No hay entidad configurada para esta cuenta.</p>
        )}
        {entidad.data && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              aria-label="Nombre de la entidad"
              value={nombreEntidad}
              onChange={(e) => setNombreEntidad(e.target.value)}
              style={{ flex: 1, minWidth: 240, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
            />
            <Button onClick={() => actualizarEntidad.mutate()} disabled={!nombreEntidad || actualizarEntidad.isPending}>
              Guardar
            </Button>
            <span style={{ color: 'var(--muted)', fontSize: 13 }}>Estado: {entidad.data.estado}</span>
          </div>
        )}
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Veterinarias / sedes</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Sedes bajo tu entidad. Solo se muestran registros dentro de tu cadena.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input
            aria-label="Nombre de nueva veterinaria"
            placeholder="Nueva sede"
            value={nuevaVeterinaria}
            onChange={(e) => setNuevaVeterinaria(e.target.value)}
            style={{ flex: 1, minWidth: 240, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <Button onClick={() => crearSede.mutate()} disabled={!nuevaVeterinaria || crearSede.isPending}>
            Crear sede
          </Button>
        </div>
        {(veterinarias.data ?? []).length === 0 && !veterinarias.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Sin veterinarias registradas.</p>
        )}
        <ul style={listStyle}>
          {(veterinarias.data ?? []).map((v) => (
            <li key={v.id} style={itemStyle}>
              <span><strong>{v.nombre}</strong> - {v.id}</span>
              <span style={{ color: 'var(--muted)' }}>{v.estado}</span>
            </li>
          ))}
        </ul>
      </Card>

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
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Solicitudes tecnicas</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Vinculaciones que requieren revision de Area Tecnica.
        </p>
        {solicitudes.isLoading && <p style={{ color: 'var(--muted)' }}>Cargando...</p>}
        {(solicitudes.data ?? []).length === 0 && !solicitudes.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Sin solicitudes tecnicas.</p>
        )}
        <ul style={listStyle}>
          {(solicitudes.data ?? []).map((s) => (
            <li key={s.id} style={{ ...itemStyle, display: 'grid', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <strong>{s.emailInvitado}</strong>
                <span style={{ color: s.estado === 'pendiente' ? '#92400e' : 'var(--muted)', fontWeight: 700 }}>
                  {s.estado}
                </span>
              </div>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>{s.conflicto ?? s.motivo ?? 'Revision pendiente.'}</span>
            </li>
          ))}
        </ul>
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
        <ul style={listStyle}>
          {(miembros.data ?? []).map((m) => {
            const id = m.id ?? m.uid;
            return (
              <li key={id} style={itemStyle}>
                <span>{m.email ?? m.uid} - <strong>{m.role ?? m.rol}</strong> {m.bloqueado && '(bloqueado)'}</span>
                <Button variant="ghost" onClick={() => bloqueo.mutate({ id, bloqueado: !m.bloqueado })}>
                  {m.bloqueado ? 'Desbloquear' : 'Bloquear'}
                </Button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 800, marginBottom: 4 }}>Consumo consolidado</h2>
        {(consumos.data ?? []).length === 0 && !consumos.isLoading && (
          <p style={{ color: 'var(--muted)' }}>Sin consumo registrado para el alcance de esta entidad.</p>
        )}
        <ul style={listStyle}>
          {(consumos.data ?? []).map((c) => (
            <li key={c.id} style={itemStyle}>
              <span>{c.scopeId ?? c.id} - {c.periodo}</span>
              <strong>{c.usados}{typeof c.limite === 'number' ? `/${c.limite}` : ''}</strong>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default AdminEntidad;
export { AdminEntidad };
