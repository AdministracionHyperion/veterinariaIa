import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listarVacunasPaciente, crearVacuna } from './api';
import { Card, Button, Badge } from '../../components/ui/Primitives';

// Tabla de vacunas por paciente con estado por fecha (Al día / Próxima / Vencida) — PDF 04.C.
const VacunasPanel: React.FC<{ pacienteId: string }> = ({ pacienteId }) => {
  const qc = useQueryClient();
  const [nombre, setNombre] = useState('');
  const [proximaDosis, setProximaDosis] = useState('');

  const vacunas = useQuery({
    queryKey: ['vacunas', pacienteId],
    queryFn: () => listarVacunasPaciente(pacienteId),
    enabled: !!pacienteId,
  });
  const crear = useMutation({
    mutationFn: () => crearVacuna({ pacienteId, nombre, proximaDosis: proximaDosis || undefined }),
    onSuccess: () => {
      setNombre('');
      setProximaDosis('');
      qc.invalidateQueries({ queryKey: ['vacunas', pacienteId] });
    },
  });

  return (
    <Card>
      <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Vacunas</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <input aria-label="Nombre de la vacuna" placeholder="Vacuna (ej. Rabia)" value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          style={{ flex: 1, minWidth: 160, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }} />
        <input aria-label="Próxima dosis" type="date" value={proximaDosis}
          onChange={(e) => setProximaDosis(e.target.value)}
          style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }} />
        <Button disabled={!nombre || crear.isPending} onClick={() => crear.mutate()}>Agregar</Button>
      </div>
      {(vacunas.data ?? []).length === 0 ? (
        <p style={{ color: 'var(--muted)' }}>Sin vacunas registradas.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
          {(vacunas.data ?? []).map((v) => (
            <li key={v.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{v.nombre}{v.proximaDosis ? ` · próxima ${new Date(v.proximaDosis).toLocaleDateString('es-CO')}` : ''}</span>
              <Badge estado={v.estado}>{v.estado ?? 'al_dia'}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

export default VacunasPanel;
export { VacunasPanel };
