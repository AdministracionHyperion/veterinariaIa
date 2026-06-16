import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  listarVacunasPaciente,
  crearVacuna,
  actualizarVacuna,
  eliminarVacuna,
  etiquetaEstadoVacuna,
  fechaVacuna,
  toDateInput,
  type Vacuna,
} from './api';
import { useMe } from '../tenant/hooks';
import { puedeEliminar } from '../../lib/rbac';
import { Card, Button, Badge, Skeleton } from '../../components/ui/Primitives';

const inputStyle: React.CSSProperties = {
  padding: 8,
  border: '1px solid var(--border)',
  borderRadius: 8,
};

// Tabla de vacunas por paciente con estado por fecha (Al día / Próxima / Vencida) — PDF 04.C.
const VacunasPanel: React.FC<{ pacienteId: string }> = ({ pacienteId }) => {
  const { data: me } = useMe();
  const puedeBorrar = puedeEliminar(me?.rol);
  const qc = useQueryClient();
  const [nombre, setNombre] = useState('');
  const [proximaDosis, setProximaDosis] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editProxima, setEditProxima] = useState('');

  const vacunas = useQuery({
    queryKey: ['vacunas', pacienteId],
    queryFn: () => listarVacunasPaciente(pacienteId),
    enabled: !!pacienteId,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['vacunas', pacienteId] });

  const crear = useMutation({
    mutationFn: () => crearVacuna({ pacienteId, nombre, proximaDosis: proximaDosis || undefined }),
    onSuccess: () => {
      setNombre('');
      setProximaDosis('');
      invalidate();
    },
  });

  const actualizar = useMutation({
    mutationFn: ({ id, campos }: { id: string; campos: Partial<Vacuna> }) =>
      actualizarVacuna(pacienteId, id, campos),
    onSuccess: () => {
      setEditId(null);
      invalidate();
    },
  });

  const eliminar = useMutation({
    mutationFn: (id: string) => eliminarVacuna(pacienteId, id),
    onSuccess: () => invalidate(),
  });

  const iniciarEdicion = (v: Vacuna) => {
    setEditId(v.id);
    setEditNombre(v.nombre);
    setEditProxima(toDateInput(v.proximaDosis ?? v.aplicada));
  };

  const cancelarEdicion = () => {
    setEditId(null);
    setEditNombre('');
    setEditProxima('');
  };

  const confirmarEliminar = (v: Vacuna) => {
    if (
      !window.confirm(
        `¿Eliminar la vacuna "${v.nombre}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    eliminar.mutate(v.id);
  };

  const errorMsg =
    (vacunas.error && 'No se pudieron cargar las vacunas.') ||
    (crear.error && 'Error al agregar la vacuna.') ||
    (actualizar.error && 'Error al guardar los cambios.') ||
    (eliminar.error && 'Error al eliminar la vacuna.') ||
    null;

  return (
    <Card>
      <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Vacunas</h2>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <input
          aria-label="Nombre de la vacuna"
          placeholder="Vacuna (ej. Rabia)"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          style={{ ...inputStyle, flex: 1, minWidth: 160 }}
        />
        <input
          aria-label="Próxima dosis"
          type="date"
          value={proximaDosis}
          onChange={(e) => setProximaDosis(e.target.value)}
          style={inputStyle}
        />
        <Button disabled={!nombre || crear.isPending} onClick={() => crear.mutate()}>
          {crear.isPending ? 'Agregando…' : 'Agregar'}
        </Button>
      </div>

      {errorMsg && (
        <p role="alert" style={{ color: 'var(--danger)', marginBottom: 12 }}>
          {errorMsg}
        </p>
      )}

      {vacunas.isLoading ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <Skeleton height={36} />
          <Skeleton height={36} />
        </div>
      ) : (vacunas.data ?? []).length === 0 ? (
        <p style={{ color: 'var(--muted)' }}>Sin vacunas registradas.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {(vacunas.data ?? []).map((v) => {
            const fecha = fechaVacuna(v);
            const editando = editId === v.id;

            if (editando) {
              return (
                <li
                  key={v.id}
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    padding: 8,
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                  }}
                >
                  <input
                    aria-label="Editar nombre"
                    value={editNombre}
                    onChange={(e) => setEditNombre(e.target.value)}
                    style={{ ...inputStyle, flex: 1, minWidth: 120 }}
                  />
                  <input
                    aria-label="Editar próxima dosis"
                    type="date"
                    value={editProxima}
                    onChange={(e) => setEditProxima(e.target.value)}
                    style={inputStyle}
                  />
                  <Button
                    disabled={!editNombre || actualizar.isPending}
                    onClick={() =>
                      actualizar.mutate({
                        id: v.id,
                        campos: {
                          nombre: editNombre,
                          proximaDosis: editProxima || undefined,
                        },
                      })
                    }
                  >
                    {actualizar.isPending ? 'Guardando…' : 'Guardar'}
                  </Button>
                  <Button variant="ghost" onClick={cancelarEdicion}>
                    Cancelar
                  </Button>
                </li>
              );
            }

            return (
              <li
                key={v.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{v.nombre}</span>
                  {fecha && (
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      {v.aplicada ? 'Aplicada' : 'Próxima'}:{' '}
                      {new Date(fecha).toLocaleDateString('es-CO')}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge estado={v.estado}>{etiquetaEstadoVacuna(v.estado)}</Badge>
                  <Button variant="ghost" aria-label={`Editar ${v.nombre}`} onClick={() => iniciarEdicion(v)}>
                    Editar
                  </Button>
                  {puedeBorrar && (
                    <Button
                      variant="ghost"
                      aria-label={`Eliminar ${v.nombre}`}
                      disabled={eliminar.isPending}
                      onClick={() => confirmarEliminar(v)}
                      style={{ color: 'var(--danger)' }}
                    >
                      {eliminar.isPending ? '…' : 'Eliminar'}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

export default VacunasPanel;
export { VacunasPanel };
