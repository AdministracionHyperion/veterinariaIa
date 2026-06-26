import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CreditCard,
  Mail,
  PlusCircle,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMe } from '../features/tenant/hooks';
import {
  crearInvitacionEntidadFreelance,
  crearInvitacionEntidadSede,
  listarSolicitudesTecnicas,
} from '../features/tenant/api';
import {
  actualizarEntidadBackoffice,
  actualizarVeterinariaBackoffice,
  crearVeterinariaBackoffice,
  listarConsumosBackoffice,
  listarMiembrosBackoffice,
  listarVeterinariasBackoffice,
  obtenerEntidadBackoffice,
  setBloqueoMiembroBackoffice,
  vincularVeterinariaExistenteBackoffice,
  type BackofficeConsumo,
  type BackofficeEntidad,
  type BackofficeMiembro,
  type BackofficeVeterinaria,
} from '../features/backoffice/api';
import { Badge, Button, Card, EmptyState } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';
import { DEMO_ACTION_HINT, isDemoSession } from '../lib/demoSession';
import { uploadAccountLogo } from '../lib/logoStorage';

type EntidadSectionId = 'resumen' | 'perfil' | 'sedes' | 'equipo' | 'soporte';

type EntidadModuleTab = {
  id: EntidadSectionId;
  label: string;
  eyebrow: string;
  value: React.ReactNode;
  description: string;
  icon: React.ReactNode;
};

type EntidadForm = {
  nombre: string;
  tipo: BackofficeEntidad['tipo'] | '';
  direccion: string;
  ciudad: string;
  pais: string;
  telefono: string;
  emailContacto: string;
  logoUrl: string;
  nit: string;
  razonSocial: string;
  direccionFiscal: string;
  regimenFiscal: string;
};

type SedeForm = {
  nombre: string;
  ciudad: string;
  estado: BackofficeVeterinaria['estado'];
};

const entidadTipos: Array<{ value: Exclude<BackofficeEntidad['tipo'], null | undefined>; label: string }> = [
  { value: 'entidad', label: 'Entidad' },
  { value: 'cadena', label: 'Cadena' },
  { value: 'gobierno', label: 'Gobierno' },
  { value: 'ong', label: 'ONG' },
];

const inputClass =
  'min-h-11 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:bg-slate-50 disabled:text-slate-400';
const fieldClass = 'grid gap-1.5 text-sm font-bold text-slate-700';
const inlineFormClass = 'grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.55fr)_auto]';
const softPanelClass = 'rounded-2xl border border-slate-200/75 bg-white/72 p-4 shadow-[0_18px_50px_-44px_rgba(7,17,31,0.62)]';
const workspacePanelClass = 'premium-card overflow-hidden';

function textOrEmpty(value: string | null | undefined): string {
  return value ?? '';
}

function nullableText(value: string): string | null {
  const limpio = value.trim();
  return limpio.length > 0 ? limpio : null;
}

function sumarConsumos(consumos: BackofficeConsumo[]): { usados: number; limite: number | null } {
  const usados = consumos.reduce((acc, c) => acc + c.usados, 0);
  const limites = consumos.map((c) => c.limite).filter((v): v is number => typeof v === 'number');
  return { usados, limite: limites.length > 0 ? limites.reduce((acc, v) => acc + v, 0) : null };
}

function formatoConsumo(consumos: BackofficeConsumo[]): string {
  const total = sumarConsumos(consumos);
  return `${total.usados}${typeof total.limite === 'number' ? `/${total.limite}` : ''}`;
}

function esVeterinario(miembro: BackofficeMiembro): boolean {
  return miembro.role === 'veterinario' || miembro.rol === 'vet';
}

const AdminEntidad: React.FC = () => {
  const { data: me } = useMe();
  const demoSession = isDemoSession(me ?? null);
  const scopeKey = me?.entidadId ?? me?.orgId ?? me?.accountId ?? 'sin-scope';
  const entidadId = me?.entidadId ?? null;
  const orgId = me?.orgId ?? null;
  const qc = useQueryClient();

  const [formEntidad, setFormEntidad] = useState<EntidadForm>({
    nombre: '',
    tipo: '',
    direccion: '',
    ciudad: '',
    pais: '',
    telefono: '',
    emailContacto: '',
    logoUrl: '',
    nit: '',
    razonSocial: '',
    direccionFiscal: '',
    regimenFiscal: '',
  });
  const [nuevaSede, setNuevaSede] = useState({ nombre: '', ciudad: '' });
  const [sedeExistenteId, setSedeExistenteId] = useState('');
  const [sedesForm, setSedesForm] = useState<Record<string, SedeForm>>({});
  const [emailsSede, setEmailsSede] = useState<Record<string, string>>({});
  const [emailFreelance, setEmailFreelance] = useState('');
  const [enlace, setEnlace] = useState('');
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState<EntidadSectionId>('resumen');

  const scopeListo = Boolean(me?.entidadId ?? me?.orgId ?? me?.accountId);
  const entidad = useQuery({
    queryKey: ['backoffice-entidad', scopeKey],
    queryFn: obtenerEntidadBackoffice,
    enabled: scopeListo,
  });
  const veterinarias = useQuery({
    queryKey: ['backoffice-veterinarias', scopeKey],
    queryFn: listarVeterinariasBackoffice,
    enabled: scopeListo,
  });
  const miembros = useQuery({
    queryKey: ['backoffice-miembros', scopeKey],
    queryFn: listarMiembrosBackoffice,
    enabled: scopeListo,
  });
  const consumos = useQuery({
    queryKey: ['backoffice-consumos', scopeKey],
    queryFn: listarConsumosBackoffice,
    enabled: scopeListo,
  });
  const solicitudes = useQuery({
    queryKey: ['solicitudes-tecnicas', scopeKey],
    queryFn: () => listarSolicitudesTecnicas(),
    enabled: scopeListo,
  });

  useEffect(() => {
    if (!entidad.data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza el formulario editable con la query cargada.
    setFormEntidad({
      nombre: entidad.data.nombre,
      tipo: entidad.data.tipo ?? '',
      direccion: textOrEmpty(entidad.data.direccion),
      ciudad: textOrEmpty(entidad.data.ciudad),
      pais: textOrEmpty(entidad.data.pais),
      telefono: textOrEmpty(entidad.data.telefono),
      emailContacto: textOrEmpty(entidad.data.emailContacto),
      logoUrl: textOrEmpty(entidad.data.logoUrl),
      nit: textOrEmpty(entidad.data.nit),
      razonSocial: textOrEmpty(entidad.data.razonSocial),
      direccionFiscal: textOrEmpty(entidad.data.direccionFiscal),
      regimenFiscal: textOrEmpty(entidad.data.regimenFiscal),
    });
  }, [entidad.data]);

  useEffect(() => {
    const next = Object.fromEntries(
      (veterinarias.data ?? []).map((sede) => [
        sede.id,
        {
          nombre: sede.nombre,
          ciudad: textOrEmpty(sede.ciudad),
          estado: sede.estado,
        },
      ]),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mantiene drafts por sede al cambiar la coleccion cargada.
    setSedesForm(next);
  }, [veterinarias.data]);

  const veterinarios = useMemo(() => (miembros.data ?? []).filter(esVeterinario), [miembros.data]);
  const administrativos = useMemo(() => (miembros.data ?? []).filter((m) => !esVeterinario(m)), [miembros.data]);
  const freelancers = useMemo(
    () =>
      veterinarios.filter(
        (m) => m.vinculoTipo === 'freelance' || (m.accountType === 'entidad' && !m.veterinariaId),
      ),
    [veterinarios],
  );
  const consumosAll = consumos.data ?? [];
  const consumoMaestroEntidad = consumosAll.filter(
    (c) =>
      entidadId &&
      (c.scopeId === entidadId || c.entidadId === entidadId) &&
      !c.veterinariaId &&
      !c.veterinarioId,
  );
  const consumosDetalle = consumoMaestroEntidad.length > 0 ? consumosAll.filter((c) => !consumoMaestroEntidad.includes(c)) : consumosAll;
  const consumosResumen = consumoMaestroEntidad.length > 0 ? consumoMaestroEntidad : consumosAll;

  const actualizarEntidad = useMutation({
    mutationFn: () =>
      actualizarEntidadBackoffice({
        nombre: formEntidad.nombre.trim(),
        tipo: formEntidad.tipo || null,
        direccion: nullableText(formEntidad.direccion),
        ciudad: nullableText(formEntidad.ciudad),
        pais: nullableText(formEntidad.pais),
        telefono: nullableText(formEntidad.telefono),
        emailContacto: nullableText(formEntidad.emailContacto),
        logoUrl: nullableText(formEntidad.logoUrl),
        nit: nullableText(formEntidad.nit),
        razonSocial: nullableText(formEntidad.razonSocial),
        direccionFiscal: nullableText(formEntidad.direccionFiscal),
        regimenFiscal: nullableText(formEntidad.regimenFiscal),
      }),
    onSuccess: () => {
      setError('');
      qc.invalidateQueries({ queryKey: ['backoffice-entidad', scopeKey] });
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo guardar la entidad.')),
  });

  const subirLogoEntidad = useMutation({
    mutationFn: (file: File) => {
      const scopeId = entidad.data?.id ?? me?.entidadId ?? me?.accountId ?? me?.orgId;
      if (!scopeId) {
        throw new Error('No hay entidad activa para subir el logo.');
      }
      return uploadAccountLogo('entidades', scopeId, file);
    },
    onSuccess: (url) => {
      setFormEntidad((actual) => ({ ...actual, logoUrl: url }));
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo subir el logo.')),
  });

  const crearSede = useMutation({
    mutationFn: () =>
      crearVeterinariaBackoffice({
        nombre: nuevaSede.nombre.trim(),
        ciudad: nullableText(nuevaSede.ciudad),
        planOwnerType: 'entidad',
      }),
    onSuccess: () => {
      setNuevaSede({ nombre: '', ciudad: '' });
      setError('');
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias', scopeKey] });
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la sede.')),
  });

  const actualizarSede = useMutation({
    mutationFn: (input: { id: string; payload: SedeForm }) =>
      actualizarVeterinariaBackoffice(input.id, {
        nombre: input.payload.nombre.trim(),
        ciudad: nullableText(input.payload.ciudad),
        estado: input.payload.estado,
      }),
    onSuccess: () => {
      setError('');
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias', scopeKey] });
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo guardar la sede.')),
  });

  const vincularSedeExistente = useMutation({
    mutationFn: () =>
      vincularVeterinariaExistenteBackoffice(sedeExistenteId.trim(), entidadId ? { entidadId } : {}),
    onSuccess: () => {
      setSedeExistenteId('');
      setError('');
      qc.invalidateQueries({ queryKey: ['backoffice-veterinarias', scopeKey] });
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo vincular la sede existente.')),
  });

  const invitarSede = useMutation({
    mutationFn: ({ veterinariaId, email }: { veterinariaId: string; email: string }) => {
      if (!entidadId) throw new Error('La invitación por sede requiere una entidad activa.');
      return crearInvitacionEntidadSede({
        email: email.trim(),
        veterinariaId,
        orgId,
        entidadId,
        planOwnerId: entidad.data?.planOwnerId ?? entidadId,
      });
    },
    onSuccess: (res, vars) => {
      setEnlace(`${window.location.origin}/invitacion?token=${res.token}`);
      setEmailsSede((actual) => ({ ...actual, [vars.veterinariaId]: '' }));
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la invitacion de sede.')),
  });

  const invitarFreelance = useMutation({
    mutationFn: () => {
      if (!entidadId) throw new Error('La invitacion freelance requiere entidadId.');
      return crearInvitacionEntidadFreelance({ email: emailFreelance.trim(), orgId, entidadId });
    },
    onSuccess: (res) => {
      setEnlace(`${window.location.origin}/invitacion?token=${res.token}`);
      setEmailFreelance('');
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la invitacion freelance.')),
  });

  const bloqueo = useMutation({
    mutationFn: (v: { id: string; bloqueado: boolean }) => setBloqueoMiembroBackoffice(v.id, v.bloqueado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['backoffice-miembros', scopeKey] }),
    onError: (e) => setError(getErrorMessage(e, 'No se pudo cambiar el estado del usuario.')),
  });

  const sedesTotal = (veterinarias.data ?? []).length;
  const veterinariosTotal = veterinarios.length;
  const consumoEntidadLabel = formatoConsumo(consumosResumen);
  const sedes = veterinarias.data ?? [];
  const solicitudesData = solicitudes.data ?? [];
  const moduleTabs = [
    {
      id: 'resumen',
      label: 'Resumen',
      eyebrow: 'Control',
      value: `${sedesTotal}/${veterinariosTotal}`,
      description: 'Plan, métricas y lectura ejecutiva.',
      icon: <Activity className="h-4 w-4" />,
    },
    {
      id: 'perfil',
      label: 'Perfil',
      eyebrow: 'Entidad',
      value: entidad.data?.estado ?? 'Pendiente',
      description: 'Datos, logo y contacto institucional.',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      id: 'sedes',
      label: 'Sedes',
      eyebrow: 'Operación',
      value: sedesTotal,
      description: 'Veterinarias, equipos e invitaciones.',
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'equipo',
      label: 'Equipo',
      eyebrow: 'Usuarios',
      value: veterinariosTotal + administrativos.length,
      description: 'Freelancers y administradores.',
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: 'soporte',
      label: 'Soporte',
      eyebrow: 'Acceso',
      value: solicitudesData.length,
      description: 'Solicitudes y seguridad operativa.',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
  ] satisfies EntidadModuleTab[];
  const activeModule = moduleTabs.find((module) => module.id === activeSection) ?? moduleTabs[0]!;

  return (
    <div className="mx-auto grid max-w-7xl gap-8">
      <section className="command-hero p-6 sm:p-8 lg:p-10">
        <div className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full border border-white/15 bg-white/12 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-100">
                Administración entidad
              </span>
              <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-white/75">
                {entidadId ? 'Entidad activa' : 'Cuenta activa'}
              </span>
            </div>
            <h1 className="mt-4 max-w-3xl text-3xl font-black leading-[1.04] tracking-tight text-white sm:text-5xl">
              Vista entidad
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/78 sm:text-base">
              Consola ejecutiva para coordinar sedes, equipo clínico, freelancers, consumo y configuración sin mezclar información entre cuentas.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-2">
            <HeroStat label="Sedes" value={sedesTotal} hint="bajo entidad" icon={<Building2 className="h-4 w-4" />} />
            <HeroStat label="Equipo" value={veterinariosTotal} hint={`${freelancers.length} freelance`} icon={<Users className="h-4 w-4" />} />
            <HeroStat label="Consumo" value={consumoEntidadLabel} hint="maestro" icon={<CreditCard className="h-4 w-4" />} />
            <HeroStat label="Solicitudes" value={(solicitudes.data ?? []).length} hint="técnicas" icon={<Activity className="h-4 w-4" />} />
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" style={{ color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 10, padding: 12 }}>
          {error}
        </div>
      )}

      {demoSession && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {DEMO_ACTION_HINT}
        </div>
      )}

      <EntitySectionNavigator
        modules={moduleTabs}
        activeModule={activeModule}
        activeSection={activeSection}
        onSelect={setActiveSection}
      />

      <section className={activeSection === 'resumen' ? 'grid gap-5' : 'hidden'}>
        <div className="premium-card overflow-hidden">
          <div className="grid gap-0 xl:grid-cols-[0.72fr_1.28fr]">
            <aside className="relative overflow-hidden bg-[linear-gradient(135deg,rgba(231,246,241,0.96),rgba(255,255,255,0.88))] p-5 sm:p-6">
              <div className="absolute inset-y-0 right-0 w-28 bg-[radial-gradient(circle_at_100%_20%,rgba(12,107,90,0.18),transparent_58%)]" />
              <div className="relative">
                <span className="inline-flex rounded-full border border-[color-mix(in_srgb,var(--accent)_20%,transparent)] bg-white/70 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
                  Vista ejecutiva
                </span>
                <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950">Control maestro</h2>
                <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
                  Lectura compacta de sedes, equipo, consumo y alcance seguro antes de entrar a cada módulo operativo.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <ExecutiveFact label="Cuenta" value={entidadId ? 'Entidad activa' : 'Acceso activo'} />
                  <ExecutiveFact label="Estado" value={entidad.data?.estado ?? 'activo'} />
                </div>
              </div>
            </aside>

            <div className="p-5 sm:p-6">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <ModuleMetric label="Sedes activas" value={sedesTotal} icon={<Building2 className="h-4 w-4" />} tone="accent" />
                <ModuleMetric label="Equipo clínico" value={veterinariosTotal} icon={<Users className="h-4 w-4" />} tone="info" />
                <ModuleMetric label="Consumo maestro" value={consumoEntidadLabel} icon={<CreditCard className="h-4 w-4" />} tone="warn" />
                <ModuleMetric label="Solicitudes" value={solicitudesData.length} icon={<ShieldCheck className="h-4 w-4" />} tone="success" />
              </div>
              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                <ExternalModuleLink
                  href="/metricas"
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="Métricas operativas"
                  description="Detalle multi-sede, consultas, SOAP y comportamiento clínico consolidado."
                  action="Abrir métricas"
                />
                <ExternalModuleLink
                  href="/suscripcion"
                  icon={<CreditCard className="h-5 w-5" />}
                  title="Plan y consumo"
                  description="Cupos, estado del plan, consumo del periodo y gestión de suscripción."
                  action="Abrir plan"
                />
                <ExternalModuleLink
                  href="/brigadas"
                  icon={<Activity className="h-5 w-5" />}
                  title="Brigadas"
                  description="Jornadas clínicas y operación de campo fuera del expediente individual."
                  action="Gestionar brigadas"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Card className={activeSection === 'perfil' ? 'premium-card' : 'hidden'} id="perfil-entidad">
        <WorkspaceHeader
          eyebrow="Configuración"
          title="Perfil de entidad"
          description="Datos administrativos guardados dentro de la entidad activa."
          action={entidad.data ? <Badge estado={entidad.data.estado}>{entidad.data.estado}</Badge> : null}
        />
        {entidad.isError && <p role="alert" style={{ color: 'var(--danger)' }}>No se pudo cargar la entidad.</p>}
        {!entidad.isLoading && !entidad.data && !entidad.isError && (
          <div className="mt-4">
            <EmptyState
              variant="controlled"
              titulo="Entidad no configurada"
              mensaje="La cuenta no tiene una entidad activa para editar. La navegación queda cerrada hasta completar la configuración."
            />
          </div>
        )}
        {entidad.data && (
          <form
            className="mt-5 grid gap-5 lg:grid-cols-[0.72fr_1.28fr]"
            onSubmit={(e) => {
              e.preventDefault();
              actualizarEntidad.mutate();
            }}
          >
            <aside className="rounded-3xl border border-slate-200/80 bg-white/75 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]">
                  {formEntidad.logoUrl ? (
                    <img src={formEntidad.logoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Building2 className="h-7 w-7" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-black text-slate-950">{formEntidad.nombre || entidad.data.nombre}</p>
                  <p className="mt-1 text-sm text-slate-500">{formEntidad.ciudad || 'Ciudad no definida'}</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3">
                <EntityFact label="Tipo" value={formEntidad.tipo || 'Sin clasificar'} />
                <EntityFact label="NIT" value={formEntidad.nit || 'Sin NIT'} />
                <EntityFact label="Razon social" value={formEntidad.razonSocial || 'Sin razon social'} />
                <EntityFact label="Contacto" value={formEntidad.emailContacto || 'Sin correo'} />
                <EntityFact label="Teléfono" value={formEntidad.telefono || 'Sin teléfono'} />
              </div>
            </aside>

            <div className="grid gap-5">
              <div className="grid gap-3 md:grid-cols-2">
                <CampoEntidad
                  label="Nombre de la entidad"
                  ariaLabel="Nombre de la entidad"
                  value={formEntidad.nombre}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, nombre: value }))}
                />
                <label className={fieldClass}>
                Tipo de entidad
                  <select
                    aria-label="Tipo de entidad"
                    value={formEntidad.tipo ?? ''}
                    onChange={(e) =>
                      setFormEntidad((actual) => ({
                        ...actual,
                        tipo: e.target.value as EntidadForm['tipo'],
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Sin clasificar</option>
                    {entidadTipos.map((tipo) => (
                      <option key={tipo.value} value={tipo.value}>
                        {tipo.label}
                      </option>
                    ))}
                  </select>
                </label>
                <CampoEntidad
                  label="NIT"
                  ariaLabel="NIT de la entidad"
                  value={formEntidad.nit}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, nit: value }))}
                />
                <CampoEntidad
                  label="Razon social"
                  ariaLabel="Razon social de la entidad"
                  value={formEntidad.razonSocial}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, razonSocial: value }))}
                />
                <CampoEntidad
                  label="Direccion fiscal"
                  ariaLabel="Direccion fiscal de la entidad"
                  value={formEntidad.direccionFiscal}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, direccionFiscal: value }))}
                />
                <CampoEntidad
                  label="Regimen fiscal"
                  ariaLabel="Regimen fiscal de la entidad"
                  value={formEntidad.regimenFiscal}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, regimenFiscal: value }))}
                />
                <CampoEntidad
                  label="Dirección principal"
                  ariaLabel="Direccion principal"
                  value={formEntidad.direccion}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, direccion: value }))}
                />
                <CampoEntidad
                  label="Ciudad"
                  ariaLabel="Ciudad de la entidad"
                  value={formEntidad.ciudad}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, ciudad: value }))}
                />
                <CampoEntidad
                  label="País"
                  ariaLabel="Pais de la entidad"
                  value={formEntidad.pais}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, pais: value }))}
                />
                <CampoEntidad
                  label="Teléfono"
                  ariaLabel="Telefono de la entidad"
                  value={formEntidad.telefono}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, telefono: value }))}
                />
                <CampoEntidad
                  label="Correo de contacto"
                  ariaLabel="Correo de contacto"
                  type="email"
                  value={formEntidad.emailContacto}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, emailContacto: value }))}
                />
                <CampoEntidad
                  label="Logo URL"
                  ariaLabel="Logo URL"
                  value={formEntidad.logoUrl}
                  onChange={(value) => setFormEntidad((actual) => ({ ...actual, logoUrl: value }))}
                />
                <label className={fieldClass}>
                  Subir logo
                  <input
                    aria-label="Subir logo de la entidad"
                    type="file"
                    accept="image/*"
                    disabled={demoSession || subirLogoEntidad.isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) subirLogoEntidad.mutate(file);
                      e.currentTarget.value = '';
                    }}
                    className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-bold`}
                  />
                  <span className="text-xs font-medium text-slate-500">
                    {subirLogoEntidad.isPending ? 'Subiendo logo...' : 'PNG, JPG, WEBP o SVG hasta 2 MB.'}
                  </span>
                </label>
              </div>
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-slate-500">Cambios guardados dentro de la entidad activa.</span>
                <Button type="submit" disabled={demoSession || !formEntidad.nombre.trim() || actualizarEntidad.isPending} title={demoSession ? DEMO_ACTION_HINT : undefined}>
                  Guardar entidad
                </Button>
              </div>
            </div>
          </form>
        )}
      </Card>

      <section id="sedes-entidad" className={activeSection === 'sedes' ? `${workspacePanelClass} p-5 sm:p-6` : 'hidden'}>
        <WorkspaceHeader
          eyebrow="Operación"
          title="Sedes y veterinarios"
          description="Veterinarias asociadas a la entidad activa, con equipo clínico y consumo por sede."
          action={<Badge estado="activa">{sedesTotal} sedes</Badge>}
        />
        <div className={softPanelClass}>
          <div className={inlineFormClass}>
          <input
            aria-label="Nombre de nueva sede"
            placeholder="Nueva sede"
            value={nuevaSede.nombre}
            onChange={(e) => setNuevaSede((actual) => ({ ...actual, nombre: e.target.value }))}
            className={inputClass}
          />
          <input
            aria-label="Ciudad de nueva sede"
            placeholder="Ciudad"
            value={nuevaSede.ciudad}
            onChange={(e) => setNuevaSede((actual) => ({ ...actual, ciudad: e.target.value }))}
            className={inputClass}
          />
          <Button className="min-h-11" onClick={() => crearSede.mutate()} disabled={demoSession || !nuevaSede.nombre.trim() || crearSede.isPending} title={demoSession ? DEMO_ACTION_HINT : undefined}>
            <PlusCircle className="h-4 w-4" />
            Crear sede
          </Button>
          </div>
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input
              aria-label="ID de sede existente"
              placeholder="ID de veterinaria existente"
              value={sedeExistenteId}
              onChange={(e) => setSedeExistenteId(e.target.value)}
              className={inputClass}
            />
            <Button
              className="min-h-11"
              variant="ghost"
              onClick={() => vincularSedeExistente.mutate()}
              disabled={demoSession || !sedeExistenteId.trim() || vincularSedeExistente.isPending}
              title={demoSession ? DEMO_ACTION_HINT : undefined}
            >
              Vincular sede existente
            </Button>
          </div>
        </div>
        {(veterinarias.data ?? []).length === 0 && !veterinarias.isLoading && (
          <EmptyState
            variant="controlled"
            titulo="Sin sedes registradas"
            mensaje="La entidad está lista para crear veterinarias/sedes sin mezclar datos de otros tenants."
          />
        )}
        <ul className="grid gap-4">
          {sedes.map((sede) => {
            const draft = sedesForm[sede.id] ?? { nombre: sede.nombre, ciudad: textOrEmpty(sede.ciudad), estado: sede.estado };
            const vetsSede = veterinarios.filter(
              (m) => m.veterinariaId === sede.id || (m.accountType === 'veterinaria' && m.accountId === sede.id),
            );
            const consumoSede = consumosDetalle.filter((c) => c.veterinariaId === sede.id || c.scopeId === sede.id);
            const emailSede = emailsSede[sede.id] ?? '';
            return (
              <li
                key={sede.id}
                className="premium-card p-5"
              >
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                    <h3 className="text-base font-black text-[var(--text)]">{sede.nombre}</h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {textOrEmpty(sede.ciudad) || 'Ciudad no definida'} · {vetsSede.length} veterinarios · Consumo {formatoConsumo(consumoSede)}
                    </p>
                    </div>
                  </div>
                  <Badge estado={sede.estado}>{sede.estado}</Badge>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <label className={fieldClass}>
                    Nombre de sede {sede.nombre}
                    <input
                      aria-label={`Nombre de sede ${sede.nombre}`}
                      value={draft.nombre}
                      onChange={(e) =>
                        setSedesForm((actual) => ({
                          ...actual,
                          [sede.id]: { ...draft, nombre: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className={fieldClass}>
                    Ciudad de sede {sede.nombre}
                    <input
                      aria-label={`Ciudad de sede ${sede.nombre}`}
                      value={draft.ciudad}
                      onChange={(e) =>
                        setSedesForm((actual) => ({
                          ...actual,
                          [sede.id]: { ...draft, ciudad: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className={fieldClass}>
                    Estado de sede {sede.nombre}
                    <select
                      aria-label={`Estado de sede ${sede.nombre}`}
                      value={draft.estado}
                      onChange={(e) =>
                        setSedesForm((actual) => ({
                          ...actual,
                          [sede.id]: { ...draft, estado: e.target.value as BackofficeVeterinaria['estado'] },
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="activa">activa</option>
                      <option value="inactiva">inactiva</option>
                    </select>
                  </label>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">{vetsSede.length} veterinarios</span>
                  <strong className="text-sm text-[var(--text)]">Consumo {formatoConsumo(consumoSede)}</strong>
                  <Button
                    variant="ghost"
                    onClick={() => actualizarSede.mutate({ id: sede.id, payload: draft })}
                    disabled={demoSession || !draft.nombre.trim() || actualizarSede.isPending}
                    title={demoSession ? DEMO_ACTION_HINT : undefined}
                  >
                    Guardar sede {sede.nombre}
                  </Button>
                </div>
                <div className="mt-4 rounded-2xl border border-slate-200/75 bg-slate-50/70 p-4">
                  <strong className="text-sm text-slate-950">Veterinarios de {sede.nombre}</strong>
                  {vetsSede.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      Sin veterinarios vinculados. Usa invitación por sede para sumar equipo.
                    </p>
                  ) : (
                    <ul className="mt-3 grid gap-2">
                      {vetsSede.map((vet) => (
                        <li key={vet.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                          <span className="min-w-0 text-sm text-slate-700">
                            {vet.email ?? vet.uid} - <Badge estado={vet.estado ?? (vet.bloqueado ? 'bloqueado' : 'activo')}>
                              {vet.estado ?? (vet.bloqueado ? 'bloqueado' : 'activo')}
                            </Badge>
                          </span>
                          <AccionBloqueo miembro={vet} uidActual={me?.uid} bloqueo={bloqueo} demoSession={demoSession} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    type="email"
                    aria-label={`Email veterinario para ${sede.nombre}`}
                    placeholder="veterinario@clinica.com"
                    value={emailSede}
                    onChange={(e) => setEmailsSede((actual) => ({ ...actual, [sede.id]: e.target.value }))}
                    className={`${inputClass} min-w-[240px] flex-1`}
                  />
                  <Button
                    onClick={() => invitarSede.mutate({ veterinariaId: sede.id, email: emailSede })}
                    disabled={demoSession || !entidadId || !emailSede.trim() || invitarSede.isPending}
                    title={demoSession ? DEMO_ACTION_HINT : !entidadId ? 'La invitación por sede requiere una entidad activa.' : undefined}
                  >
                    <UserPlus className="h-4 w-4" />
                    Invitar a sede
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={activeSection === 'equipo' ? 'grid gap-5' : 'hidden'}>
        <Card className={activeSection === 'equipo' ? 'premium-card' : 'hidden'}>
          <WorkspaceHeader
            eyebrow="Equipo"
            title="Freelancers directos"
            description="Veterinarios vinculados directamente a la entidad, sin sede asignada."
            action={<Badge estado={freelancers.length > 0 ? 'activa' : 'readonly'}>{freelancers.length} vinculados</Badge>}
          />
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200/75 bg-white/72 p-4 sm:flex-row">
            <input
              type="email"
              aria-label="Email freelance"
              placeholder="freelance@entidad.com"
              value={emailFreelance}
              onChange={(e) => setEmailFreelance(e.target.value)}
              className={`${inputClass} flex-1`}
            />
            <Button
              onClick={() => invitarFreelance.mutate()}
              disabled={demoSession || !entidadId || !emailFreelance.trim() || invitarFreelance.isPending}
              title={demoSession ? DEMO_ACTION_HINT : !entidadId ? 'La invitación freelance requiere entidadId.' : undefined}
            >
              <Mail className="h-4 w-4" />
              Invitar freelance
            </Button>
          </div>
          {freelancers.length === 0 ? (
            <EmptyState
              variant="controlled"
              titulo="Sin freelancers directos"
              mensaje="El espacio queda preparado para vínculos directos cuando la configuración de la cuenta lo permita."
            />
          ) : (
            <ul className="mt-4 grid gap-3">
              {freelancers.map((vet) => (
                <li key={vet.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/75 bg-white/75 p-4">
                  <span className="min-w-0 text-sm text-slate-700">
                    {vet.email ?? vet.uid} - <Badge estado={vet.estado ?? (vet.bloqueado ? 'bloqueado' : 'activo')}>
                      {vet.estado ?? (vet.bloqueado ? 'bloqueado' : 'activo')}
                    </Badge>
                  </span>
                  <AccionBloqueo miembro={vet} uidActual={me?.uid} bloqueo={bloqueo} demoSession={demoSession} />
                </li>
              ))}
            </ul>
          )}
          {enlace && (
            <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-black uppercase tracking-[0.12em] text-[var(--accent)]">Enlace de invitación</p>
              <code className="mt-2 block break-all text-xs text-slate-700">{enlace}</code>
            </div>
          )}
        </Card>

      </section>

      <section className={activeSection === 'equipo' || activeSection === 'soporte' ? 'grid gap-5' : 'hidden'}>
        <Card className={activeSection === 'equipo' ? 'premium-card' : 'hidden'}>
          <WorkspaceHeader
            eyebrow="Accesos"
            title="Usuarios administrativos"
            description="Cuentas de administración dentro de la entidad."
          />
          {administrativos.length === 0 && !miembros.isLoading && (
            <EmptyState
              variant="controlled"
              titulo="Sin usuarios administrativos"
              mensaje="No hay administradores adicionales vinculados a esta entidad."
            />
          )}
          <ul className="mt-4 grid gap-3">
            {administrativos.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/75 bg-white/75 p-4">
                <span className="min-w-0 text-sm text-slate-700">
                  {m.email ?? m.uid} - <strong>{m.role ?? m.rol}</strong> {m.bloqueado && '(bloqueado)'}
                </span>
                <AccionBloqueo miembro={m} uidActual={me?.uid} bloqueo={bloqueo} demoSession={demoSession} />
              </li>
            ))}
          </ul>
        </Card>

        <Card className={activeSection === 'soporte' ? 'premium-card' : 'hidden'}>
          <WorkspaceHeader
            eyebrow="Soporte"
            title="Solicitudes técnicas"
            description="Seguimiento de vinculaciones con conflicto, sin abrir acciones inseguras."
          />
          {solicitudes.isLoading && <p style={{ color: 'var(--muted)' }}>Cargando...</p>}
          {(solicitudes.data ?? []).length === 0 && !solicitudes.isLoading && (
            <EmptyState
              variant="controlled"
              titulo="Sin solicitudes técnicas"
              mensaje="No hay decisiones pendientes para esta entidad."
            />
          )}
          <ul className="mt-4 grid gap-3">
            {(solicitudes.data ?? []).map((s) => (
              <li key={s.id} className="rounded-2xl border border-slate-200/75 bg-white/75 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <strong className="text-sm text-slate-950">{s.emailInvitado}</strong>
                  <Badge estado={s.estado}>{s.estado}</Badge>
                </div>
                <span className="mt-2 block text-sm text-slate-500">
                  {s.conflicto ?? s.motivo ?? 'Revisión pendiente.'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
};

function HeroStat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="command-panel-dark p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/55">{label}</p>
          <strong className="mt-1 block truncate text-2xl font-black text-white">{value}</strong>
          <p className="mt-1 text-xs text-white/55">{hint}</p>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/78">
          {icon}
        </span>
      </div>
    </div>
  );
}

function EntitySectionNavigator({
  modules,
  activeModule,
  activeSection,
  onSelect,
}: {
  modules: EntidadModuleTab[];
  activeModule: EntidadModuleTab;
  activeSection: EntidadSectionId;
  onSelect: (section: EntidadSectionId) => void;
}) {
  return (
    <section className="premium-card overflow-hidden p-4 sm:p-5" aria-label="Módulos de administración de entidad">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--accent-soft),rgba(255,255,255,0.92))] text-[var(--accent)] ring-1 ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]">
            {activeModule.icon}
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
              {activeModule.eyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950">{activeModule.label}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{activeModule.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
            {modules.length} áreas
          </span>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--accent)]">
            Vista unificada
          </span>
        </div>
      </div>

      <div role="tablist" aria-label="Secciones de entidad" className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {modules.map((module) => (
          <ModuleTab
            key={module.id}
            module={module}
            active={module.id === activeSection}
            onClick={() => onSelect(module.id)}
          />
        ))}
      </div>
    </section>
  );
}

function ModuleTab({
  module,
  active,
  onClick,
}: {
  module: EntidadModuleTab;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`group min-h-[104px] rounded-2xl border p-3 text-left transition-all duration-200 ${
        active
          ? 'border-[color-mix(in_srgb,var(--accent)_36%,var(--border))] bg-[linear-gradient(135deg,rgba(231,246,241,0.96),rgba(255,255,255,0.94))] shadow-[0_18px_42px_-34px_rgba(12,107,90,0.72)]'
          : 'border-slate-200/80 bg-white/72 hover:border-[color-mix(in_srgb,var(--accent)_24%,var(--border))] hover:bg-white'
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[color-mix(in_srgb,var(--accent)_14%,transparent)]">
          {module.icon}
        </span>
        <strong className="max-w-[7rem] truncate text-right text-base font-black text-slate-950">{module.value}</strong>
      </span>
      <span className="mt-3 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{module.eyebrow}</span>
      <span className="mt-1 block text-sm font-black text-slate-950">{module.label}</span>
      <span className="mt-1 block truncate text-xs text-slate-500">{module.description}</span>
    </button>
  );
}

function WorkspaceHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">{eyebrow}</span>
        <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function ModuleMetric({
  label,
  value,
  icon,
  tone = 'accent',
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  tone?: 'accent' | 'info' | 'warn' | 'success';
}) {
  const toneClass = {
    accent: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    info: 'bg-[var(--info-soft)] text-[var(--info)]',
    warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
    success: 'bg-[var(--success-soft)] text-[var(--success)]',
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/78 p-4 shadow-[0_18px_44px_-42px_rgba(7,17,31,0.62)]">
      <div className="flex items-center justify-between gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClass}`}>
          {icon}
        </span>
        <strong className="truncate text-xl font-black text-slate-950">{value}</strong>
      </div>
      <p className="mt-3 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
    </div>
  );
}

function ExecutiveFact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/65 p-3 shadow-[0_18px_44px_-40px_rgba(7,17,31,0.55)]">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-black text-slate-950">{value}</p>
    </div>
  );
}

function ExternalModuleLink({
  href,
  icon,
  title,
  description,
  action,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <a
      href={href}
      className="group rounded-3xl border border-slate-200/80 bg-white/78 p-4 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent)_26%,var(--border))] hover:bg-white hover:shadow-[0_22px_52px_-42px_rgba(12,107,90,0.72)]"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
        {icon}
      </span>
      <strong className="mt-4 block text-base font-black text-slate-950">{title}</strong>
      <span className="mt-1 block text-sm leading-6 text-slate-500">{description}</span>
      <span className="mt-4 inline-flex items-center text-xs font-black uppercase tracking-[0.14em] text-[var(--accent)]">
        {action}
        <ArrowRight className="ml-2 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </span>
    </a>
  );
}

function EntityFact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-3">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}

function CampoEntidad({
  label,
  ariaLabel,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
}) {
  return (
    <label className={fieldClass}>
      {label}
      <input
        type={type}
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function AccionBloqueo({
  miembro,
  uidActual,
  bloqueo,
  demoSession = false,
}: {
  miembro: BackofficeMiembro;
  uidActual?: string;
  bloqueo: UseMutationResult<{ id: string; uid: string; bloqueado: boolean }, Error, { id: string; bloqueado: boolean }>;
  demoSession?: boolean;
}) {
  const id = miembro.id ?? miembro.uid;
  const esUsuarioActual = miembro.uid === uidActual || id === uidActual;
  return (
    <Button
      variant="ghost"
      onClick={() => bloqueo.mutate({ id, bloqueado: !miembro.bloqueado })}
      disabled={demoSession || bloqueo.isPending || esUsuarioActual}
      title={demoSession ? DEMO_ACTION_HINT : esUsuarioActual ? 'No puedes desactivar tu propia cuenta.' : undefined}
    >
      {esUsuarioActual ? 'Tu cuenta' : miembro.bloqueado ? 'Desbloquear' : 'Bloquear'}
    </Button>
  );
}

export default AdminEntidad;
export { AdminEntidad };
