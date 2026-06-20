import React, { useMemo, useState } from 'react';
import { Badge, Card, EmptyState, SectionHeader } from '../../components/ui/Primitives';
import type { BackofficeAuditoria } from '../../features/backoffice/api';
import { inputStyle, itemStyle, lineStyle, listStyle, text } from './utils';

export const AuditoriaPanel: React.FC<{ eventos: BackofficeAuditoria[] }> = ({ eventos }) => {
  const [accion, setAccion] = useState('');
  const [actor, setActor] = useState('');
  const [org, setOrg] = useState('');
  const filtrados = useMemo(
    () =>
      eventos.filter((evento) => {
        return (
          (!accion || String(evento.accion ?? '').toLowerCase().includes(accion.toLowerCase())) &&
          (!actor || String(evento.actorUid ?? '').toLowerCase().includes(actor.toLowerCase())) &&
          (!org || String(evento.orgId ?? '').toLowerCase().includes(org.toLowerCase()))
        );
      }),
    [accion, actor, eventos, org],
  );

  return (
    <Card className="premium-card" data-testid="superadmin-auditoria-panel">
      <SectionHeader title="Auditoria" description="Eventos criticos registrados por backend. Filtros locales de lectura segura." />
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <input aria-label="Filtrar auditoria por accion" placeholder="Accion" value={accion} onChange={(e) => setAccion(e.target.value)} style={inputStyle} />
        <input aria-label="Filtrar auditoria por actor" placeholder="Actor UID" value={actor} onChange={(e) => setActor(e.target.value)} style={inputStyle} />
        <input aria-label="Filtrar auditoria por entidad u org" placeholder="Org / entidad" value={org} onChange={(e) => setOrg(e.target.value)} style={inputStyle} />
      </div>
      {filtrados.length === 0 ? <EmptyState titulo="Sin eventos para el filtro" mensaje="No hay eventos de auditoria que coincidan con los filtros actuales." /> : null}
      <ul style={listStyle} className="mt-4">
        {filtrados.map((evento) => (
          <li key={evento.id} style={itemStyle}>
            <div style={lineStyle}>
              <strong>{evento.accion ?? 'evento'}</strong>
              <Badge estado="neutral">{evento.orgId ?? 'global'}</Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <span>Actor {text(evento.actorUid, 'sistema')}</span>
              <span>Recurso {text(evento.recurso ?? evento.id)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};
