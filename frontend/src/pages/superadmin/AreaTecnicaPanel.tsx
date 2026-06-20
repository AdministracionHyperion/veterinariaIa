import React from 'react';
import { Badge, Button, Card, EmptyState, SectionHeader } from '../../components/ui/Primitives';
import type { SolicitudTecnica } from '../../features/tenant/api';
import type { SuperAdminActionState } from './types';
import { itemStyle, lineStyle, listStyle } from './utils';

export const AreaTecnicaPanel: React.FC<{
  solicitudes: SolicitudTecnica[];
  actionState: SuperAdminActionState;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}> = ({ solicitudes, actionState, onApprove, onReject }) => (
  <Card className="premium-card">
    <SectionHeader
      title="Area tecnica"
      description="Solicitudes de vinculacion con conflicto de organizacion, sede o plan."
    />
    {solicitudes.length === 0 ? <EmptyState titulo="Sin solicitudes tecnicas" mensaje="No hay decisiones pendientes." /> : null}
    <ul style={listStyle} className="mt-4">
      {solicitudes.map((solicitud) => (
        <li key={solicitud.id} style={itemStyle}>
          <div style={lineStyle}>
            <span><strong>{solicitud.emailInvitado}</strong> - {solicitud.roleSolicitado ?? solicitud.rolSolicitado}</span>
            <Badge estado={solicitud.estado === 'pendiente' ? 'pendiente' : solicitud.estado}>{solicitud.estado}</Badge>
          </div>
          <span className="text-sm text-[var(--muted)]">
            {solicitud.conflicto ?? solicitud.motivo ?? 'Solicitud pendiente de decision tecnica.'}
          </span>
          {solicitud.estado === 'pendiente' ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onApprove(solicitud.id)} disabled={actionState.solicitudTecnica}>Aprobar vinculacion</Button>
              <Button variant="ghost" onClick={() => onReject(solicitud.id)} disabled={actionState.solicitudTecnica}>Rechazar</Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  </Card>
);
