import React, { useMemo, useState } from 'react';
import { useCitas } from '../features/citas/hooks';
import { citasEnVista, agruparPorDia, type VistaAgenda } from '../features/citas/agenda';
import { Card, Button, Badge, Skeleton, EmptyState } from '../components/ui/Primitives';

// Agenda con vistas Dia/Semana/Mes (PDF 04.B). Consume /v1/citas; los cambios de estado
// pasan por la maquina de estados del backend (una cita cancelada permanece en historial).
const Agenda: React.FC = () => {
  const { data, isLoading, crear, cambiarEstado } = useCitas();
  const [vista, setVista] = useState<VistaAgenda>('semana');
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');

  const referencia = useMemo(() => new Date(), []);
  const visibles = useMemo(() => citasEnVista(data ?? [], vista, referencia), [data, vista, referencia]);
  const porDia = useMemo(() => agruparPorDia(visibles), [visibles]);

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 900, margin: '0 auto' }}>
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
          <input aria-label="Título de la cita" placeholder="Motivo / paciente" value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            style={{ flex: 1, minWidth: 200, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }} />
          <input aria-label="Fecha y hora" type="datetime-local" value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }} />
          <Button
            disabled={!titulo || !fecha || crear.isPending}
            onClick={() => {
              crear.mutate({ titulo, fecha: new Date(fecha).toISOString() });
              setTitulo('');
              setFecha('');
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
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            {citas.map((c) => (
              <li key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>
                  {new Date(c.fecha).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })} · {c.titulo}
                </span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Badge estado={c.estado}>{c.estado}</Badge>
                  {c.estado === 'programada' && (
                    <>
                      <Button variant="ghost" onClick={() => cambiarEstado.mutate({ id: c.id, estado: 'realizada' })}>Realizada</Button>
                      <Button variant="ghost" onClick={() => cambiarEstado.mutate({ id: c.id, estado: 'cancelada' })}>Cancelar</Button>
                      <Button variant="ghost" onClick={() => cambiarEstado.mutate({ id: c.id, estado: 'no_asistio' })}>No asistió</Button>
                    </>
                  )}
                </span>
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
