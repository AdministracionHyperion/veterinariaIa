import React from 'react';
import { Badge, Button, Card, EmptyState, SectionHeader } from '../../components/ui/Primitives';
import type { BackofficeConsumo } from '../../features/backoffice/api';
import type { SuperAdminActionState } from './types';
import { consumoLabel, itemStyle, lineStyle, listStyle, planOwnerLabel, statusFromRecord, text } from './utils';

export const SuscripcionesPanel: React.FC<{
  suscripciones: Array<Record<string, unknown>>;
  consumos: BackofficeConsumo[];
  actionState: SuperAdminActionState;
  onExtenderTrial: (id: string) => void;
  onCambiarEstado: (id: string, estado: string) => void;
}> = ({ suscripciones, consumos, actionState, onExtenderTrial, onCambiarEstado }) => (
  <Card className="premium-card" data-testid="superadmin-suscripciones-panel">
    <SectionHeader
      title="Suscripciones"
      description="Gestion global por plan owner: trial, bloqueo por mora y reactivacion auditada por API."
    />
    {suscripciones.length === 0 ? (
      <EmptyState
        variant="controlled"
        titulo="Sin suscripciones activas en revision"
        mensaje="La consola esta preparada para supervisar vigencia, consumo y plan owner cuando existan cuentas activas."
      />
    ) : null}
    <ul style={listStyle} className="mt-4">
      {suscripciones.map((suscripcion) => {
        const owner = planOwnerLabel(suscripcion);
        const id = String(suscripcion.id ?? '');
        const estado = statusFromRecord(suscripcion);
        const bloqueada = ['bloqueada_mora', 'bloqueado_fin_trial', 'vencida', 'por_vencer'].includes(estado);
        const ownerConsumos = consumos.filter(
          (c) => c.entidadId === owner || c.veterinariaId === owner || c.scopeId === owner,
        );
        return (
          <li key={id || owner} style={itemStyle}>
            <div style={lineStyle}>
              <strong>{owner}</strong>
              <Badge estado={estado}>{estado}</Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <span>Plan {text(suscripcion.planId)}</span>
              <span>Owner {text(suscripcion.planOwnerType)}</span>
              <span>Vigencia {text(suscripcion.vigenteHasta ?? suscripcion.trialHasta)}</span>
              <span>Uso {consumoLabel(ownerConsumos)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                disabled={!id || actionState.extenderTrial}
                onClick={() => onExtenderTrial(id)}
              >
                Extender trial 7 dias
              </Button>
              {bloqueada ? (
                <Button
                  variant="ghost"
                  disabled={!id || actionState.cambiarSuscripcion}
                  onClick={() => onCambiarEstado(id, 'activa')}
                >
                  Reactivar suscripcion
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  disabled={!id || actionState.cambiarSuscripcion}
                  onClick={() => onCambiarEstado(id, 'bloqueada_mora')}
                >
                  Bloquear por mora
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  </Card>
);
