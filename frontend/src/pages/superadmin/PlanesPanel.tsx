import React from 'react';
import { Badge, Button, Card, EmptyState, SectionHeader } from '../../components/ui/Primitives';
import type { Plan } from '../../features/saas/api';
import type { SuperAdminActionState } from './types';
import { inputStyle, itemStyle, lineStyle, listStyle } from './utils';

export const PlanesPanel: React.FC<{
  planes: Plan[];
  draft: Omit<Plan, 'id'>;
  setDraft: React.Dispatch<React.SetStateAction<Omit<Plan, 'id'>>>;
  editId: string | null;
  editDraft: Omit<Plan, 'id'>;
  setEditDraft: React.Dispatch<React.SetStateAction<Omit<Plan, 'id'>>>;
  onCreate: () => void;
  onEditStart: (plan: Plan) => void;
  onEditCancel: () => void;
  onSave: (id: string, input: Omit<Plan, 'id'>) => void;
  actionState: SuperAdminActionState;
}> = ({
  planes,
  draft,
  setDraft,
  editId,
  editDraft,
  setEditDraft,
  onCreate,
  onEditStart,
  onEditCancel,
  onSave,
  actionState,
}) => (
  <div className="grid gap-5" data-testid="superadmin-planes-panel">
    <Card className="premium-card">
      <SectionHeader
        title="Planes"
        description="Catálogo comercial controlado. Define reglas comerciales; no ejecuta cobros ni checkout por sí solo."
      />
      <section aria-label="Crear plan" className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <input aria-label="Nombre del plan" placeholder="Nombre" value={draft.nombre} onChange={(e) => setDraft((c) => ({ ...c, nombre: e.target.value }))} style={inputStyle} />
        <input aria-label="Precio mensual" type="number" value={draft.precioMensualCOP} onChange={(e) => setDraft((c) => ({ ...c, precioMensualCOP: Number(e.target.value) }))} style={inputStyle} />
        <input aria-label="Precio anual" type="number" value={draft.precioAnualCOP} onChange={(e) => setDraft((c) => ({ ...c, precioAnualCOP: Number(e.target.value) }))} style={inputStyle} />
        <input aria-label="Asientos máximos" type="number" value={draft.asientosMax} onChange={(e) => setDraft((c) => ({ ...c, asientosMax: Number(e.target.value) }))} style={inputStyle} />
        <input aria-label="Limite historias por mes" type="number" value={draft.limiteHistoriasMes} onChange={(e) => setDraft((c) => ({ ...c, limiteHistoriasMes: Number(e.target.value) }))} style={inputStyle} />
        <Button onClick={onCreate} disabled={!draft.nombre.trim() || actionState.crearPlan}>Crear plan</Button>
      </section>
      <p className="mt-3 text-sm text-[var(--muted)]">Wompi real permanece server-side y no se activa desde este formulario.</p>
    </Card>
    <Card className="premium-card">
      <SectionHeader title="Catálogo de planes" description="Planes activos e inactivos visibles para soporte plataforma." />
      {planes.length === 0 ? (
        <EmptyState
          variant="controlled"
          titulo="Catálogo listo para activar"
          mensaje="Aún no hay planes publicados. El módulo queda preparado para cargar límites, asientos y precios cuando se apruebe la oferta comercial."
        />
      ) : null}
      <ul style={listStyle} className="mt-4">
        {planes.map((plan) => (
          <li key={plan.id} style={itemStyle}>
            <div style={lineStyle}>
              <strong>{plan.nombre}</strong>
              <Badge estado={plan.activo ? 'activa' : 'inactiva'}>{plan.activo ? 'activo' : 'inactivo'}</Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <span>${plan.precioMensualCOP}/mes</span>
              <span>${plan.precioAnualCOP}/año</span>
              <span>{plan.asientosMax} asientos</span>
              <span>{plan.limiteHistoriasMes} SOAP/mes</span>
              <span>{plan.historiasGratisTrial} trial</span>
            </div>
            {editId === plan.id ? (
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-6">
                <input aria-label={`Nombre plan ${plan.nombre}`} value={editDraft.nombre} onChange={(e) => setEditDraft((c) => ({ ...c, nombre: e.target.value }))} style={inputStyle} />
                <input aria-label={`Precio mensual plan ${plan.nombre}`} type="number" value={editDraft.precioMensualCOP} onChange={(e) => setEditDraft((c) => ({ ...c, precioMensualCOP: Number(e.target.value) }))} style={inputStyle} />
                <input aria-label={`Precio anual plan ${plan.nombre}`} type="number" value={editDraft.precioAnualCOP} onChange={(e) => setEditDraft((c) => ({ ...c, precioAnualCOP: Number(e.target.value) }))} style={inputStyle} />
                <input aria-label={`Asientos plan ${plan.nombre}`} type="number" value={editDraft.asientosMax} onChange={(e) => setEditDraft((c) => ({ ...c, asientosMax: Number(e.target.value) }))} style={inputStyle} />
                <input aria-label={`SOAP plan ${plan.nombre}`} type="number" value={editDraft.limiteHistoriasMes} onChange={(e) => setEditDraft((c) => ({ ...c, limiteHistoriasMes: Number(e.target.value) }))} style={inputStyle} />
                <input aria-label={`Trial plan ${plan.nombre}`} type="number" value={editDraft.historiasGratisTrial} onChange={(e) => setEditDraft((c) => ({ ...c, historiasGratisTrial: Number(e.target.value) }))} style={inputStyle} />
                <select aria-label={`Tipo plan ${plan.nombre}`} value={editDraft.tipo} onChange={(e) => setEditDraft((c) => ({ ...c, tipo: e.target.value as Plan['tipo'] }))} style={inputStyle}>
                  <option value="individual">individual</option>
                  <option value="entidad">entidad</option>
                  <option value="ambos">ambos</option>
                </select>
                <select aria-label={`Estado plan ${plan.nombre}`} value={editDraft.activo ? 'activo' : 'inactivo'} onChange={(e) => setEditDraft((c) => ({ ...c, activo: e.target.value === 'activo' }))} style={inputStyle}>
                  <option value="activo">activo</option>
                  <option value="inactivo">inactivo</option>
                </select>
                <div className="flex gap-2 xl:col-span-4">
                  <Button aria-label={`Guardar plan ${plan.nombre}`} onClick={() => onSave(plan.id, editDraft)} disabled={!editDraft.nombre.trim() || actionState.editarPlan}>Guardar plan</Button>
                  <Button variant="ghost" onClick={onEditCancel}>Cancelar</Button>
                </div>
              </div>
            ) : (
              <Button variant="ghost" aria-label={`Editar plan ${plan.nombre}`} onClick={() => onEditStart(plan)}>
                Editar plan
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  </div>
);
