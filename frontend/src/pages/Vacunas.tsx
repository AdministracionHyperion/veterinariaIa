import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Syringe } from 'lucide-react';
import { usePacientes } from '../hooks/usePacientes';
import { Card, Button, Badge, Skeleton } from '../components/ui/Primitives';
import {
  listarVacunas,
  marcarVacunaAplicada,
  etiquetaEstadoVacuna,
  toDateInput,
  type EstadoVacuna,
  type Vacuna,
} from '../features/vacunas/api';
import type { Paciente } from '../types';

const inputStyle: React.CSSProperties = {
  padding: 8,
  border: '1px solid var(--border)',
  borderRadius: 8,
};

const ESTADOS: Array<{ value: EstadoVacuna | ''; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'proxima_a_vencer', label: 'Proximas' },
  { value: 'vencida', label: 'Vencidas' },
  { value: 'al_dia', label: 'Al dia' },
];

const ESPECIES: Array<Paciente['especie'] | ''> = ['', 'perro', 'gato', 'ave', 'reptil', 'otro'];

const fechaCorta = (iso?: string): string => {
  if (!iso) return 'Sin fecha';
  const input = toDateInput(iso);
  return input || iso;
};

const Vacunas: React.FC = () => {
  const qc = useQueryClient();
  const { pacientes } = usePacientes();
  const [pacienteId, setPacienteId] = useState('');
  const [especie, setEspecie] = useState('');
  const [estado, setEstado] = useState<EstadoVacuna | ''>('proxima_a_vencer');
  const [tipo, setTipo] = useState('');

  const filtros = useMemo(
    () => ({
      pacienteId: pacienteId || undefined,
      especie: especie || undefined,
      estado: estado || undefined,
      tipo: tipo || undefined,
    }),
    [estado, especie, pacienteId, tipo],
  );

  const vacunas = useQuery({
    queryKey: ['vacunas-listado', filtros],
    queryFn: () => listarVacunas(filtros),
  });

  const aplicar = useMutation({
    mutationFn: (v: Vacuna) => marcarVacunaAplicada(v.pacienteId, v.id),
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['vacunas-listado'] });
      qc.invalidateQueries({ queryKey: ['vacunas', v.pacienteId] });
    },
  });

  const pacienteNombre = (id: string): string =>
    pacientes.find((p) => p.id === id)?.nombre ?? 'Paciente';

  const lista = vacunas.data ?? [];
  const proximas = lista.filter((v) => v.estado === 'proxima_a_vencer').length;
  const vencidas = lista.filter((v) => v.estado === 'vencida').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_18px_45px_-32px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F6E56]/10 text-[#0F6E56]">
              <Syringe className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-950">Vacunas</h1>
              <p className="text-sm text-slate-500">
                Seguimiento de proximas dosis, vencidas y aplicaciones por paciente.
              </p>
            </div>
          </div>
          <Link
            to="/pacientes"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Pacientes
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--warn)' }}>{proximas}</div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Proximas a vencer</div>
        </Card>
        <Card>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--danger)' }}>{vencidas}</div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Vencidas</div>
        </Card>
        <Card>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)' }}>{lista.length}</div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Resultados filtrados</div>
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end', marginBottom: 16 }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--muted)' }}>
            Estado
            <select
              aria-label="Filtrar por estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoVacuna | '')}
              style={inputStyle}
            >
              {ESTADOS.map((item) => (
                <option key={item.value || 'todos'} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--muted)' }}>
            Especie
            <select
              aria-label="Filtrar por especie"
              value={especie}
              onChange={(e) => setEspecie(e.target.value)}
              style={inputStyle}
            >
              {ESPECIES.map((item) => (
                <option key={item || 'todas'} value={item}>
                  {item || 'Todas'}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--muted)' }}>
            Paciente
            <select
              aria-label="Filtrar por paciente"
              value={pacienteId}
              onChange={(e) => setPacienteId(e.target.value)}
              style={{ ...inputStyle, minWidth: 180 }}
            >
              <option value="">Todos</option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--muted)' }}>
            Tipo
            <input
              aria-label="Filtrar por tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              placeholder="Rabia o codigo"
              style={inputStyle}
            />
          </label>

          <Button
            variant="ghost"
            onClick={() => {
              setPacienteId('');
              setEspecie('');
              setEstado('');
              setTipo('');
            }}
          >
            Limpiar
          </Button>
        </div>

        {vacunas.isLoading ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <Skeleton height={40} />
            <Skeleton height={40} />
          </div>
        ) : lista.length === 0 ? (
          <div style={{ color: 'var(--muted)', textAlign: 'center', padding: 24 }}>
            No hay vacunas para los filtros seleccionados.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {lista.map((v) => (
              <div
                key={v.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(180px, 1fr) auto',
                  gap: 12,
                  alignItems: 'center',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <strong>{v.nombre}</strong>
                    <Badge estado={v.estado}>{etiquetaEstadoVacuna(v.estado)}</Badge>
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                    <Link to={`/pacientes/${v.pacienteId}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                      {pacienteNombre(v.pacienteId)}
                    </Link>
                    {' · '}
                    {v.especie ?? 'especie n/d'}
                    {' · '}
                    Proxima: {fechaCorta(v.proximaDosis)}
                    {v.aplicada ? ` · Aplicada: ${fechaCorta(v.aplicada)}` : ''}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  disabled={aplicar.isPending}
                  onClick={() => aplicar.mutate(v)}
                >
                  Marcar aplicada
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Vacunas;
export { Vacunas };
