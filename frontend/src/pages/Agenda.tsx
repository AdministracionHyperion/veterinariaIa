import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCitas } from '../features/citas/hooks';
import { citasEnVista, agruparPorDia, type VistaAgenda } from '../features/citas/agenda';
import {
  etiquetaPacienteCita,
  motivoCita,
  sugerirPacientePorTitulo,
  type Cita,
} from '../features/citas/api';
import { usePacientes } from '../hooks/usePacientes';
import { Card, Button, Badge, Skeleton, EmptyState } from '../components/ui/Primitives';

const ESTADO_LABEL: Record<Cita['estado'], string> = {
  programada: 'Programada',
  en_atencion: 'En atención',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
  no_asistio: 'No asistió',
};

// Agenda: citas vinculadas a paciente y consulta clínica vía /v1/citas.
const Agenda: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, crear, cambiarEstado, vincularPaciente } = useCitas();
  const { pacientes } = usePacientes();
  const [vista, setVista] = useState<VistaAgenda>('semana');
  const [pacienteId, setPacienteId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [fecha, setFecha] = useState('');
  const [vinculoManual, setVinculoManual] = useState<Record<string, string>>({});

  const referencia = useMemo(() => new Date(), []);
  const visibles = useMemo(() => citasEnVista(data ?? [], vista, referencia), [data, vista, referencia]);
  const porDia = useMemo(() => agruparPorDia(visibles), [visibles]);

  const atender = async (cita: Cita) => {
    if (!cita.pacienteId) return;
    await cambiarEstado.mutateAsync({ id: cita.id, estado: 'en_atencion' });
    navigate(`/pacientes/${cita.pacienteId}/consultas/nueva?citaId=${cita.id}`);
  };

  const renderAcciones = (c: Cita) => {
    if (c.consultaId && c.pacienteId) {
      return (
        <Link to={`/pacientes/${c.pacienteId}/consultas/${c.consultaId}`}>
          <Button variant="ghost">Abrir consulta</Button>
        </Link>
      );
    }
    if (c.pacienteId && (c.estado === 'programada' || c.estado === 'en_atencion')) {
      return (
        <Button variant="primary" onClick={() => void atender(c)}>
          Atender / Crear consulta
        </Button>
      );
    }
    if (!c.pacienteId) {
      const sugerido = sugerirPacientePorTitulo(c.titulo, pacientes);
      const seleccion = vinculoManual[c.id] ?? sugerido?.id ?? '';
      return (
        <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Paciente no vinculado</span>
          <select
            aria-label="Vincular paciente"
            value={seleccion}
            onChange={(e) => setVinculoManual((m) => ({ ...m, [c.id]: e.target.value }))}
            style={{ padding: 6, borderRadius: 8, border: '1px solid var(--border)' }}
          >
            <option value="">Seleccionar paciente…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
                {sugerido?.id === p.id ? ' (sugerido)' : ''}
              </option>
            ))}
          </select>
          {seleccion && (
            <Button
              variant="ghost"
              disabled={vincularPaciente.isPending}
              onClick={() => vincularPaciente.mutate({ id: c.id, pacienteId: seleccion })}
            >
              Vincular
            </Button>
          )}
        </span>
      );
    }
    return null;
  };

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 960, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)' }}>Agenda</h1>
        <div role="tablist" aria-label="Vista de agenda" style={{ display: 'flex', gap: 4 }}>
          {(['dia', 'semana', 'mes'] as VistaAgenda[]).map((v) => (
            <Button key={v} variant={v === vista ? 'primary' : 'ghost'} onClick={() => setVista(v)}>
              {v === 'dia' ? 'Día' : v === 'semana' ? 'Semana' : 'Mes'}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <h2 style={{ fontWeight: 700, marginBottom: 8 }}>Nueva cita</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            aria-label="Paciente"
            value={pacienteId}
            onChange={(e) => setPacienteId(e.target.value)}
            style={{ flex: 1, minWidth: 180, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          >
            <option value="">Seleccionar paciente…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
          <input
            aria-label="Motivo de la cita"
            placeholder="Motivo (ej. control, vacuna)"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            style={{ flex: 1, minWidth: 160, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <input
            aria-label="Fecha y hora"
            type="datetime-local"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <Button
            disabled={!pacienteId || !motivo || !fecha || crear.isPending}
            onClick={() => {
              crear.mutate({ pacienteId, motivo, fecha: new Date(fecha).toISOString() });
              setMotivo('');
              setFecha('');
              setPacienteId('');
            }}
          >
            Agendar
          </Button>
        </div>
      </Card>

      {isLoading && <Skeleton height={80} />}
      {!isLoading && visibles.length === 0 && (
        <EmptyState titulo="Sin citas en esta vista" mensaje="Crea una cita o cambia de vista." />
      )}

      {Object.entries(porDia).map(([dia, citas]) => (
        <Card key={dia}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>{dia}</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
            {citas.map((c) => (
              <li
                key={c.id}
                style={{
                  display: 'grid',
                  gap: 6,
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {new Date(c.fecha).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                      {' · '}
                      {etiquetaPacienteCita(c)}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--muted)' }}>{motivoCita(c)}</div>
                    {c.historiaClinicaId && (
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>HC: {c.historiaClinicaId}</div>
                    )}
                  </div>
                  <Badge estado={c.estado}>{ESTADO_LABEL[c.estado] ?? c.estado}</Badge>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {renderAcciones(c)}
                  {c.estado === 'programada' && c.pacienteId && (
                    <>
                      <Button variant="ghost" onClick={() => cambiarEstado.mutate({ id: c.id, estado: 'cancelada' })}>
                        Cancelar
                      </Button>
                      <Button variant="ghost" onClick={() => cambiarEstado.mutate({ id: c.id, estado: 'no_asistio' })}>
                        No asistió
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
};

export default Agenda;
export { Agenda };
