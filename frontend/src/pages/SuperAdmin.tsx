import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BillingSummary } from '../features/saas/BillingSummary';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { crearPlan, listarPagos, listarPlanes, type Plan } from '../features/saas/api';
import { useMe } from '../features/tenant/hooks';
import {
  aprobarSolicitudTecnica,
  listarSolicitudesTecnicas,
  rechazarSolicitudTecnica,
} from '../features/tenant/api';
import {
  actualizarEntidadGlobalBackoffice,
  actualizarVeterinariaBackoffice,
  crearEntidadBackoffice,
  crearVeterinariaBackoffice,
  listarAuditoriaBackoffice,
  listarConsumosBackoffice,
  listarEntidadesBackoffice,
  listarMiembrosBackoffice,
  listarSuscripcionesBackoffice,
  listarVeterinariasBackoffice,
  setBloqueoMiembroBackoffice,
  type BackofficeConsumo,
  type BackofficeEntidad,
  type BackofficeMiembro,
  type BackofficeVeterinaria,
} from '../features/backoffice/api';
import { Badge, Button, Card } from '../components/ui/Primitives';

const planVacio: Omit<Plan, 'id'> = {
  nombre: '',
  precioMensualCOP: 0,
  precioAnualCOP: 0,
  asientosMax: 1,
  limiteHistoriasMes: 50,
  historiasGratisTrial: 10,
  tipo: 'ambos',
  activo: true,
};

type EntidadDraft = {
  nombre: string;
  tipo: '' | NonNullable<BackofficeEntidad['tipo']>;
  direccion: string;
  ciudad: string;
  pais: string;
  telefono: string;
  emailContacto: string;
  logoUrl: string;
  estado: BackofficeEntidad['estado'];
};

type SedeDraft = Pick<BackofficeVeterinaria, 'nombre' | 'ciudad' | 'estado'>;
type SedeCreateDraft = {
  entidadId: string;
  nombre: string;
  ciudad: string;
  pais: string;
  emailContacto: string;
  planOwnerType: BackofficeVeterinaria['planOwnerType'];
};

const entidadVacia: EntidadDraft = {
  nombre: '',
  tipo: '',
  direccion: '',
  ciudad: '',
  pais: '',
  telefono: '',
  emailContacto: '',
  logoUrl: '',
  estado: 'activa',
};

const sedeNuevaVacia: SedeCreateDraft = {
  entidadId: '',
  nombre: '',
  ciudad: '',
  pais: '',
  emailContacto: '',
  planOwnerType: 'entidad',
};

const listStyle: React.CSSProperties = { listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 };
const itemStyle: React.CSSProperties = {
  display: 'grid',
  gap: 10,
  padding: 12,
  border: '1px solid var(--border)',
  borderRadius: 12,
};
const lineStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 12,
  flexWrap: 'wrap',
};
const inputStyle: React.CSSProperties = {
  minWidth: 0,
  padding: 8,
  border: '1px solid var(--border)',
  borderRadius: 8,
};

function text(value: unknown, fallback = 'Sin dato'): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function isVeterinario(miembro: BackofficeMiembro): boolean {
  return miembro.role === 'veterinario' || miembro.rol === 'vet';
}

function estadoMiembro(miembro: BackofficeMiembro): string {
  if (miembro.bloqueado) return 'bloqueado';
  return miembro.estado ?? 'activo';
}

function esCuentaActual(me: { uid?: string | null; membershipId?: string | null } | undefined, miembro: BackofficeMiembro): boolean {
  return Boolean((me?.uid && me.uid === miembro.uid) || (me?.membershipId && me.membershipId === miembro.id));
}

function sumarConsumo(consumos: BackofficeConsumo[]): { usados: number; limite: number } {
  return consumos.reduce(
    (acc, consumo) => ({
      usados: acc.usados + (Number.isFinite(consumo.usados) ? consumo.usados : 0),
      limite: acc.limite + (typeof consumo.limite === 'number' && consumo.limite > 0 ? consumo.limite : 0),
    }),
    { usados: 0, limite: 0 },
  );
}

function consumoLabel(consumos: BackofficeConsumo[]): string {
  const total = sumarConsumo(consumos);
  return `${total.usados}${total.limite > 0 ? `/${total.limite}` : ''}`;
}

function statusFromRecord(value: Record<string, unknown>): string {
  return text(value.estado ?? value.status, 'sin_estado');
}

function planOwnerLabel(value: Record<string, unknown>): string {
  return text(value.planOwnerId ?? value.veterinarioId ?? value.orgId ?? value.id);
}

function optionalText(value: string): string | undefined {
  const clean = value.trim();
  return clean.length > 0 ? clean : undefined;
}

function entidadToDraft(entidad: BackofficeEntidad): EntidadDraft {
  return {
    nombre: entidad.nombre,
    tipo: entidad.tipo ?? '',
    direccion: entidad.direccion ?? '',
    ciudad: entidad.ciudad ?? '',
    pais: entidad.pais ?? '',
    telefono: entidad.telefono ?? '',
    emailContacto: entidad.emailContacto ?? '',
    logoUrl: entidad.logoUrl ?? '',
    estado: entidad.estado,
  };
}

function entidadPayload(input: EntidadDraft) {
  return {
    nombre: input.nombre.trim(),
    tipo: input.tipo || undefined,
    direccion: optionalText(input.direccion),
    ciudad: optionalText(input.ciudad),
    pais: optionalText(input.pais),
    telefono: optionalText(input.telefono),
    emailContacto: optionalText(input.emailContacto),
    logoUrl: optionalText(input.logoUrl),
    estado: input.estado,
  };
}

function sedePayload(input: SedeCreateDraft) {
  return {
    entidadId: input.entidadId,
    nombre: input.nombre.trim(),
    ciudad: optionalText(input.ciudad),
    pais: optionalText(input.pais),
    emailContacto: optionalText(input.emailContacto),
    planOwnerType: input.planOwnerType,
  };
}

// Consola global de plataforma. No reutiliza pantallas tenant para evitar mezclar scopes.
const SuperAdmin: React.FC = () => {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [nuevo, setNuevo] = useState<Omit<Plan, 'id'>>(planVacio);
  const [entidadNueva, setEntidadNueva] = useState<EntidadDraft>(entidadVacia);
  const [entidadEditId, setEntidadEditId] = useState<string | null>(null);
  const [entidadDraft, setEntidadDraft] = useState<EntidadDraft>(entidadVacia);
  const [sedeNueva, setSedeNueva] = useState<SedeCreateDraft>(sedeNuevaVacia);
  const [sedeEditId, setSedeEditId] = useState<string | null>(null);
  const [sedeDraft, setSedeDraft] = useState<SedeDraft>({ nombre: '', ciudad: '', estado: 'activa' });

  const planes = useQuery({ queryKey: ['planes'], queryFn: listarPlanes });
  const pagos = useQuery({ queryKey: ['pagos'], queryFn: listarPagos });
  const entidades = useQuery({ queryKey: ['backoffice-entidades'], queryFn: listarEntidadesBackoffice });
  const veterinarias = useQuery({ queryKey: ['backoffice-veterinarias'], queryFn: listarVeterinariasBackoffice });
  const miembros = useQuery({ queryKey: ['backoffice-miembros'], queryFn: listarMiembrosBackoffice });
  const consumos = useQuery({ queryKey: ['backoffice-consumos'], queryFn: listarConsumosBackoffice });
  const suscripciones = useQuery({ queryKey: ['backoffice-suscripciones'], queryFn: listarSuscripcionesBackoffice });
  const auditoria = useQuery({ queryKey: ['backoffice-auditoria'], queryFn: listarAuditoriaBackoffice });
  const solicitudesTecnicas = useQuery({
    queryKey: ['solicitudes-tecnicas'],
    queryFn: () => listarSolicitudesTecnicas(),
  });

  const crear = useMutation({
    mutationFn: () => crearPlan(nuevo),
    onSuccess: () => {
      setNuevo(planVacio);
      qc.invalidateQueries({ queryKey: ['planes'] });
    },
  });
  const aprobar = useMutation({
    mutationFn: (id: string) => aprobarSolicitudTecnica(id, 'Vinculacion aprobada por Area Tecnica.'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['solicitudes-tecnicas'] }),
  });
  const rechazar = useMutation({
    mutationFn: (id: string) => rechazarSolicitudTecnica(id, 'Vinculacion rechazada por Area Tecnica.'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['solicitudes-tecnicas'] }),
  });
  const crearEntidad = useMutation({
    mutationFn: () => crearEntidadBackoffice(entidadPayload(entidadNueva)),
    onSuccess: () => {
      setEntidadNueva(entidadVacia);
      qc.invalidateQueries({ queryKey: ['backoffice-entidades'] });
      qc.invalidateQueries({ queryKey: ['backoffice-auditoria'] });
    },
  });
  const editarEntidad = useMutation({
    mutationFn: ({ id, input }: { id: string; input: EntidadDraft }) =>
      actualizarEntidadGlobalBackoffice(id, entidadPayload(input)),
    onSuccess: () => {
      setEntidadEditId(null);
      qc.invalidateQueries({ queryKey: ['backoffice-entidades'] });
      qc.invalidateQueries({ queryKey: ['backoffice-auditoria'] });
    },
  });
  const crearSede = useMutation({
    mutationFn: () => crearVeterinariaBackoffice(sedePayload(sedeNueva)),
    onSuccess: () => {
      setSedeNueva(sedeNuevaVacia);
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias'] });
      qc.invalidateQueries({ queryKey: ['backoffice-auditoria'] });
    },
  });
  const editarSede = useMutation({
    mutationFn: ({ id, input }: { id: string; input: SedeDraft }) => actualizarVeterinariaBackoffice(id, input),
    onSuccess: () => {
      setSedeEditId(null);
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias'] });
      qc.invalidateQueries({ queryKey: ['backoffice-auditoria'] });
    },
  });
  const cambiarBloqueo = useMutation({
    mutationFn: ({ id, bloqueado }: { id: string; bloqueado: boolean }) => setBloqueoMiembroBackoffice(id, bloqueado),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['backoffice-miembros'] });
      qc.invalidateQueries({ queryKey: ['backoffice-auditoria'] });
    },
  });

  const entidadesData = entidades.data ?? [];
  const veterinariasData = veterinarias.data ?? [];
  const miembrosData = miembros.data ?? [];
  const consumosData = consumos.data ?? [];
  const suscripcionesData = suscripciones.data ?? [];
  const auditoriaData = auditoria.data ?? [];
  const solicitudesData = solicitudesTecnicas.data ?? [];
  const pagosData = pagos.data ?? [];
  const veterinariosData = miembrosData.filter(isVeterinario);

  const relaciones = useMemo(() => {
    const entidadById = new Map<string, BackofficeEntidad>();
    const sedesByEntidad = new Map<string, BackofficeVeterinaria[]>();
    const vetsBySede = new Map<string, BackofficeMiembro[]>();
    const consumoBySede = new Map<string, BackofficeConsumo[]>();
    const consumoByEntidad = new Map<string, BackofficeConsumo[]>();

    entidadesData.forEach((entidad) => entidadById.set(entidad.id, entidad));
    veterinariasData.forEach((sede) => {
      const entidadId = sede.entidadId ?? sede.planOwnerId;
      if (!entidadId) return;
      sedesByEntidad.set(entidadId, [...(sedesByEntidad.get(entidadId) ?? []), sede]);
    });
    veterinariosData.forEach((vet) => {
      const sedeId = vet.veterinariaId ?? (vet.accountType === 'veterinaria' ? vet.accountId : undefined);
      if (!sedeId) return;
      vetsBySede.set(sedeId, [...(vetsBySede.get(sedeId) ?? []), vet]);
    });
    consumosData.forEach((consumo) => {
      if (consumo.veterinariaId) {
        consumoBySede.set(consumo.veterinariaId, [...(consumoBySede.get(consumo.veterinariaId) ?? []), consumo]);
      }
      if (consumo.entidadId) {
        consumoByEntidad.set(consumo.entidadId, [...(consumoByEntidad.get(consumo.entidadId) ?? []), consumo]);
      }
    });

    return { entidadById, sedesByEntidad, vetsBySede, consumoBySede, consumoByEntidad };
  }, [consumosData, entidadesData, veterinariasData, veterinariosData]);

  const stats = [
    ['Entidades', entidadesData.length],
    ['Sedes', veterinariasData.length],
    ['Usuarios', miembrosData.length],
    ['Veterinarios', veterinariosData.length],
    ['Suscripciones', suscripcionesData.length],
    ['Consumo IA', consumoLabel(consumosData)],
    ['Pagos', pagosData.length],
    ['Alertas', miembrosData.filter((m) => m.bloqueado || m.estado === 'bloqueado').length + solicitudesData.length],
  ];

  const iniciarEdicionSede = (sede: BackofficeVeterinaria) => {
    setSedeEditId(sede.id);
    setSedeDraft({ nombre: sede.nombre, ciudad: sede.ciudad ?? '', estado: sede.estado });
  };

  const iniciarEdicionEntidad = (entidad: BackofficeEntidad) => {
    setEntidadEditId(entidad.id);
    setEntidadDraft(entidadToDraft(entidad));
  };

  const entidadNuevaError = !entidadNueva.nombre.trim() ? 'Completa nombre de entidad.' : null;
  const sedeNuevaError = !sedeNueva.entidadId
    ? 'Selecciona entidad objetivo.'
    : !sedeNueva.nombre.trim()
      ? 'Completa nombre de sede.'
      : null;

  return (
    <div style={{ display: 'grid', gap: 20, maxWidth: 1160, margin: '0 auto' }}>
      <section className="command-hero p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex rounded-full border border-white/15 bg-white/12 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-100">
              Soporte plataforma
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">Operacion centralizada</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/78">
              Gestion administrada por soporte plataforma para entidades, sedes, usuarios, facturacion, auditoria y soporte tecnico.
            </p>
          </div>
          <div className="command-panel-dark p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/55">Modo global</p>
            <strong className="mt-1 block text-2xl font-black text-white">Super Admin</strong>
            <p className="mt-2 text-xs leading-5 text-white/68">No opera clinica tenant; administra plataforma y soporte.</p>
          </div>
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
        {stats.map(([label, total]) => (
          <Card key={label} className="premium-card">
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</p>
            <strong style={{ color: 'var(--text)', fontSize: 24 }}>{total}</strong>
          </Card>
        ))}
      </section>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Gestion global</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Alta de entidades y sedes desde soporte global. No crea usuarios, claims, planes ni suscripciones.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>
          <section aria-label="Crear entidad global" style={{ display: 'grid', gap: 8 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Crear entidad global</h3>
            <input
              aria-label="Nombre entidad global"
              placeholder="Nombre"
              value={entidadNueva.nombre}
              onChange={(e) => setEntidadNueva((current) => ({ ...current, nombre: e.target.value }))}
              style={inputStyle}
            />
            <select
              aria-label="Tipo entidad global"
              value={entidadNueva.tipo}
              onChange={(e) =>
                setEntidadNueva((current) => ({
                  ...current,
                  tipo: e.target.value as EntidadDraft['tipo'],
                }))
              }
              style={inputStyle}
            >
              <option value="">Tipo</option>
              <option value="gobierno">gobierno</option>
              <option value="cadena">cadena</option>
              <option value="ong">ong</option>
              <option value="entidad">entidad</option>
            </select>
            <input
              aria-label="Ciudad entidad global"
              placeholder="Ciudad"
              value={entidadNueva.ciudad}
              onChange={(e) => setEntidadNueva((current) => ({ ...current, ciudad: e.target.value }))}
              style={inputStyle}
            />
            <input
              aria-label="Correo entidad global"
              placeholder="Correo contacto"
              value={entidadNueva.emailContacto}
              onChange={(e) => setEntidadNueva((current) => ({ ...current, emailContacto: e.target.value }))}
              style={inputStyle}
            />
            {entidadNuevaError && <p style={{ color: 'var(--muted)', fontSize: 13 }}>{entidadNuevaError}</p>}
            <Button
              onClick={() => crearEntidad.mutate()}
              disabled={Boolean(entidadNuevaError) || crearEntidad.isPending}
            >
              Crear entidad
            </Button>
          </section>

          <section aria-label="Crear sede global" style={{ display: 'grid', gap: 8 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Crear sede global</h3>
            <select
              aria-label="Entidad objetivo sede"
              value={sedeNueva.entidadId}
              onChange={(e) => setSedeNueva((current) => ({ ...current, entidadId: e.target.value }))}
              style={inputStyle}
            >
              <option value="">Entidad objetivo</option>
              {entidadesData.map((entidad) => (
                <option key={entidad.id} value={entidad.id}>
                  {entidad.nombre}
                </option>
              ))}
            </select>
            <input
              aria-label="Nombre sede global"
              placeholder="Nombre sede"
              value={sedeNueva.nombre}
              onChange={(e) => setSedeNueva((current) => ({ ...current, nombre: e.target.value }))}
              style={inputStyle}
            />
            <input
              aria-label="Ciudad sede global"
              placeholder="Ciudad"
              value={sedeNueva.ciudad}
              onChange={(e) => setSedeNueva((current) => ({ ...current, ciudad: e.target.value }))}
              style={inputStyle}
            />
            <input
              aria-label="Correo sede global"
              placeholder="Correo contacto"
              value={sedeNueva.emailContacto}
              onChange={(e) => setSedeNueva((current) => ({ ...current, emailContacto: e.target.value }))}
              style={inputStyle}
            />
            {sedeNuevaError && <p style={{ color: 'var(--muted)', fontSize: 13 }}>{sedeNuevaError}</p>}
            <Button onClick={() => crearSede.mutate()} disabled={Boolean(sedeNuevaError) || crearSede.isPending}>
              Crear sede
            </Button>
          </section>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Entidades globales</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Lectura y edicion global filtrada por la API.
        </p>
        {(entidadesData.length === 0 && !entidades.isLoading) && <p style={{ color: 'var(--muted)' }}>Sin entidades.</p>}
        <ul style={listStyle}>
          {entidadesData.slice(0, 10).map((entidad) => {
            const sedes = relaciones.sedesByEntidad.get(entidad.id) ?? [];
            const consumosEntidad = relaciones.consumoByEntidad.get(entidad.id) ?? [];
            const editando = entidadEditId === entidad.id;
            return (
              <li key={entidad.id} style={itemStyle}>
                <div style={lineStyle}>
                  <strong>{entidad.nombre}</strong>
                  <Badge estado={entidad.estado}>{entidad.estado}</Badge>
                </div>
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                  {text(entidad.tipo, 'entidad')} - {text(entidad.ciudad)} - {text(entidad.pais)}
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
                  <span>{sedes.length} sedes</span>
                  <span>Consumo {consumoLabel(consumosEntidad)}</span>
                  <span>{text(entidad.emailContacto, 'Sin correo')}</span>
                </div>
                {editando ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 }}>
                    <input
                      aria-label={`Nombre entidad ${entidad.nombre}`}
                      value={entidadDraft.nombre}
                      onChange={(e) => setEntidadDraft((current) => ({ ...current, nombre: e.target.value }))}
                      style={inputStyle}
                    />
                    <select
                      aria-label={`Tipo entidad ${entidad.nombre}`}
                      value={entidadDraft.tipo}
                      onChange={(e) =>
                        setEntidadDraft((current) => ({
                          ...current,
                          tipo: e.target.value as EntidadDraft['tipo'],
                        }))
                      }
                      style={inputStyle}
                    >
                      <option value="">Tipo</option>
                      <option value="gobierno">gobierno</option>
                      <option value="cadena">cadena</option>
                      <option value="ong">ong</option>
                      <option value="entidad">entidad</option>
                    </select>
                    <input
                      aria-label={`Ciudad entidad ${entidad.nombre}`}
                      value={entidadDraft.ciudad}
                      onChange={(e) => setEntidadDraft((current) => ({ ...current, ciudad: e.target.value }))}
                      style={inputStyle}
                    />
                    <input
                      aria-label={`Correo entidad ${entidad.nombre}`}
                      value={entidadDraft.emailContacto}
                      onChange={(e) => setEntidadDraft((current) => ({ ...current, emailContacto: e.target.value }))}
                      style={inputStyle}
                    />
                    <select
                      aria-label={`Estado entidad ${entidad.nombre}`}
                      value={entidadDraft.estado}
                      onChange={(e) =>
                        setEntidadDraft((current) => ({
                          ...current,
                          estado: e.target.value === 'inactiva' ? 'inactiva' : 'activa',
                        }))
                      }
                      style={inputStyle}
                    >
                      <option value="activa">activa</option>
                      <option value="inactiva">inactiva</option>
                    </select>
                    <Button
                      aria-label={`Guardar entidad ${entidad.nombre}`}
                      onClick={() => editarEntidad.mutate({ id: entidad.id, input: entidadDraft })}
                      disabled={!entidadDraft.nombre.trim() || editarEntidad.isPending}
                    >
                      Guardar
                    </Button>
                    <Button variant="ghost" onClick={() => setEntidadEditId(null)} disabled={editarEntidad.isPending}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Button
                      variant="ghost"
                      aria-label={`Editar entidad ${entidad.nombre}`}
                      onClick={() => iniciarEdicionEntidad(entidad)}
                    >
                      Editar entidad
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Sedes y veterinarias</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Edicion limitada a datos operativos que ya valida el backend. La creacion global queda pendiente sin selector seguro de entidad destino.
        </p>
        {(veterinariasData.length === 0 && !veterinarias.isLoading) && (
          <p style={{ color: 'var(--muted)' }}>Sin veterinarias.</p>
        )}
        <ul style={listStyle}>
          {veterinariasData.slice(0, 12).map((sede) => {
            const vets = relaciones.vetsBySede.get(sede.id) ?? [];
            const consumosSede = relaciones.consumoBySede.get(sede.id) ?? [];
            const entidad = sede.entidadId ? relaciones.entidadById.get(sede.entidadId) : undefined;
            const editando = sedeEditId === sede.id;
            return (
              <li key={sede.id} style={itemStyle}>
                <div style={lineStyle}>
                  <div>
                    <strong>{sede.nombre}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                      {entidad?.nombre ?? text(sede.entidadId ?? sede.planOwnerId)} - {text(sede.ciudad)}
                    </div>
                  </div>
                  <Badge estado={sede.estado}>{sede.estado}</Badge>
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
                  <span>{vets.length} veterinarios</span>
                  <span>Consumo {consumoLabel(consumosSede)}</span>
                  <span>{text(sede.emailContacto, 'Sin correo')}</span>
                </div>
                {editando ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 }}>
                    <input
                      aria-label={`Nombre sede ${sede.nombre}`}
                      value={sedeDraft.nombre}
                      onChange={(e) => setSedeDraft((current) => ({ ...current, nombre: e.target.value }))}
                      style={inputStyle}
                    />
                    <input
                      aria-label={`Ciudad sede ${sede.nombre}`}
                      value={sedeDraft.ciudad ?? ''}
                      onChange={(e) => setSedeDraft((current) => ({ ...current, ciudad: e.target.value }))}
                      style={inputStyle}
                    />
                    <select
                      aria-label={`Estado sede ${sede.nombre}`}
                      value={sedeDraft.estado}
                      onChange={(e) =>
                        setSedeDraft((current) => ({
                          ...current,
                          estado: e.target.value === 'inactiva' ? 'inactiva' : 'activa',
                        }))
                      }
                      style={inputStyle}
                    >
                      <option value="activa">activa</option>
                      <option value="inactiva">inactiva</option>
                    </select>
                    <Button
                      aria-label={`Guardar sede ${sede.nombre}`}
                      onClick={() => editarSede.mutate({ id: sede.id, input: sedeDraft })}
                      disabled={!sedeDraft.nombre.trim() || editarSede.isPending}
                    >
                      Guardar
                    </Button>
                    <Button variant="ghost" onClick={() => setSedeEditId(null)} disabled={editarSede.isPending}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Button variant="ghost" aria-label={`Editar sede ${sede.nombre}`} onClick={() => iniciarEdicionSede(sede)}>
                      Editar sede
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Usuarios y roles</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Miembros globales con roles RBAC V2, scope y estado. La cuenta actual no se puede desactivar desde esta vista.
        </p>
        {(miembrosData.length === 0 && !miembros.isLoading) && <p style={{ color: 'var(--muted)' }}>Sin usuarios.</p>}
        <ul style={listStyle}>
          {miembrosData.slice(0, 14).map((miembro) => {
            const actual = esCuentaActual(me, miembro);
            const bloqueado = miembro.bloqueado || miembro.estado === 'bloqueado';
            const nombre = miembro.email ?? miembro.uid;
            return (
              <li key={miembro.id} style={itemStyle}>
                <div style={lineStyle}>
                  <div>
                    <strong>{nombre}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                      {miembro.role ?? miembro.rol} - {miembro.accountType ?? 'legacy'} - {text(miembro.accountId ?? miembro.orgId)}
                    </div>
                  </div>
                  <Badge estado={estadoMiembro(miembro)}>{estadoMiembro(miembro)}</Badge>
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
                  <span>Entidad {text(miembro.entidadId)}</span>
                  <span>Sede {text(miembro.veterinariaId)}</span>
                  <span>Plan {text(miembro.planOwnerId)}</span>
                </div>
                <div>
                  <Button
                    variant="ghost"
                    aria-label={actual ? 'Cuenta actual sin accion' : `${bloqueado ? 'Activar' : 'Desactivar'} usuario ${nombre}`}
                    onClick={() => cambiarBloqueo.mutate({ id: miembro.id, bloqueado: !bloqueado })}
                    disabled={actual || cambiarBloqueo.isPending}
                  >
                    {actual ? 'Cuenta actual' : bloqueado ? 'Activar' : 'Desactivar'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Area Tecnica</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Solicitudes de vinculacion con conflicto de organizacion, sede o plan.
        </p>
        {solicitudesTecnicas.isLoading && <p style={{ color: 'var(--muted)' }}>Cargando...</p>}
        {(solicitudesData.length === 0 && !solicitudesTecnicas.isLoading) && (
          <p style={{ color: 'var(--muted)' }}>Sin solicitudes tecnicas.</p>
        )}
        <ul style={listStyle}>
          {solicitudesData.map((solicitud) => (
            <li key={solicitud.id} style={itemStyle}>
              <div style={lineStyle}>
                <span>
                  <strong>{solicitud.emailInvitado}</strong> - {solicitud.rolSolicitado}
                </span>
                <Badge estado={solicitud.estado === 'pendiente' ? 'pendiente' : solicitud.estado}>
                  {solicitud.estado}
                </Badge>
              </div>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                {solicitud.conflicto ?? solicitud.motivo ?? 'Solicitud pendiente de decision tecnica.'}
              </span>
              {solicitud.estado === 'pendiente' && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button
                    onClick={() => aprobar.mutate(solicitud.id)}
                    disabled={aprobar.isPending || rechazar.isPending}
                  >
                    Aprobar vinculacion
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => rechazar.mutate(solicitud.id)}
                    disabled={aprobar.isPending || rechazar.isPending}
                  >
                    Rechazar
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <MetricsPanel rol={me?.role ?? me?.rol} />
      <BillingSummary pagos={pagosData} isLoading={pagos.isLoading} />

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Consumo y suscripciones globales</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Lectura global de consumo, cuentas de plan y estado de suscripcion.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Consumos</h3>
            {(consumosData.length === 0 && !consumos.isLoading) && <p style={{ color: 'var(--muted)' }}>Sin consumos.</p>}
            <ul style={listStyle}>
              {consumosData.slice(0, 8).map((consumo) => (
                <li key={consumo.id} style={itemStyle}>
                  <div style={lineStyle}>
                    <span>
                      {consumo.scopeId ?? consumo.id} - {consumo.periodo}
                    </span>
                    <strong>{consumo.usados}{typeof consumo.limite === 'number' ? `/${consumo.limite}` : ''}</strong>
                  </div>
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                    {text(consumo.entidadId, 'sin entidad')} - {text(consumo.veterinariaId, 'sin sede')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Suscripciones</h3>
            {(suscripcionesData.length === 0 && !suscripciones.isLoading) && (
              <p style={{ color: 'var(--muted)' }}>Sin suscripciones.</p>
            )}
            <ul style={listStyle}>
              {suscripcionesData.slice(0, 8).map((suscripcion) => (
                <li key={String(suscripcion.id)} style={itemStyle}>
                  <div style={lineStyle}>
                    <span>{planOwnerLabel(suscripcion)}</span>
                    <Badge estado={statusFromRecord(suscripcion)}>{statusFromRecord(suscripcion)}</Badge>
                  </div>
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                    Plan {text(suscripcion.planId)} - {text(suscripcion.planOwnerType)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Auditoria global</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
          Ultimos eventos criticos registrados por la API.
        </p>
        {(auditoriaData.length === 0 && !auditoria.isLoading) && (
          <p style={{ color: 'var(--muted)' }}>Sin eventos de auditoria.</p>
        )}
        <ul style={listStyle}>
          {auditoriaData.slice(0, 10).map((evento) => (
            <li key={evento.id} style={itemStyle}>
              <div style={lineStyle}>
                <span>{evento.accion ?? 'evento'} - {evento.actorUid ?? 'sistema'}</span>
                <span style={{ color: 'var(--muted)' }}>{evento.orgId ?? 'global'}</span>
              </div>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>{evento.recurso ?? evento.id}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Crear plan</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 }}>
          <input
            aria-label="Nombre del plan"
            placeholder="Nombre"
            value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
            style={inputStyle}
          />
          <input
            aria-label="Precio mensual"
            type="number"
            placeholder="Precio mensual COP"
            value={nuevo.precioMensualCOP}
            onChange={(e) => setNuevo({ ...nuevo, precioMensualCOP: Number(e.target.value) })}
            style={inputStyle}
          />
          <input
            aria-label="Asientos maximos"
            type="number"
            placeholder="Asientos"
            value={nuevo.asientosMax}
            onChange={(e) => setNuevo({ ...nuevo, asientosMax: Number(e.target.value) })}
            style={inputStyle}
          />
          <input
            aria-label="Limite historias por mes"
            type="number"
            placeholder="Limite IA/mes"
            value={nuevo.limiteHistoriasMes}
            onChange={(e) => setNuevo({ ...nuevo, limiteHistoriasMes: Number(e.target.value) })}
            style={inputStyle}
          />
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={() => crear.mutate()} disabled={!nuevo.nombre || crear.isPending}>
            Crear plan
          </Button>
        </div>
      </Card>

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 style={{ fontWeight: 700, marginBottom: 12 }}>Planes</h2>
        <ul style={listStyle}>
          {(planes.data ?? []).map((plan) => (
            <li key={plan.id} style={itemStyle}>
              <div style={lineStyle}>
                <span>
                  {plan.nombre} - ${plan.precioMensualCOP}/mes - {plan.asientosMax} asientos -{' '}
                  {plan.limiteHistoriasMes} IA/mes
                </span>
                <Badge estado={plan.activo ? 'activa' : 'cancelada'}>{plan.activo ? 'activo' : 'inactivo'}</Badge>
              </div>
            </li>
          ))}
          {(planes.data ?? []).length === 0 && <li style={{ color: 'var(--muted)' }}>Sin planes.</li>}
        </ul>
      </Card>
    </div>
  );
};

export default SuperAdmin;
export { SuperAdmin };
