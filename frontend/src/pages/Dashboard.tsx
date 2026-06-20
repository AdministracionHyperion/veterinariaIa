import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "../hooks/useAuth";

import { useMe } from "../features/tenant/hooks";

import type { MeProfile } from "../features/tenant/api";

import { usePacientes } from "../hooks/usePacientes";

import { useConsultas } from "../hooks/useConsultas";

import {
  listarCitas,
  listarCitasProximas2h,
  type Cita as CitaApi,
} from "../features/citas/api";

import { BusinessOverview } from "../features/saas/BusinessOverview";

import { obtenerMetricas } from "../features/metricas/api";

import { resumenVacunasPendientes } from "../features/vacunas/api";

import { puedeVerResumenNegocio } from "../features/saas/business";

import { displayUserLabel } from "../lib/displayUser";

import {
  normalizarRol,
  puedeOperarClinica,
  rolLabel,
} from "../lib/rbac";

import type { NavIcon, RolCanonico } from "../lib/rbac";
import {
  getDashboardModulesForProfile,
  getModuleStatusLabel,
} from "../lib/roleNavigation";

import RouteLoadingSpinner from "../components/RouteLoadingSpinner";
import { PageHeader, SectionHeader, KpiCard, EmptyState } from "../components/ui/Primitives";

import {
  Users,
  FileText,
  CheckCircle,
  Plus,
  TrendingUp,
  Play,
  Calendar,
  Syringe,
  Mic,
  ArrowRight,
  Building2,
  ShieldCheck,
  CreditCard,
  Activity,
  Sparkles,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type { Consulta, Paciente, Cita, Veterinario } from "../types";

const MODULE_ICON: Record<NavIcon, LucideIcon> = {
  dashboard: FileText,

  pacientes: Users,

  agenda: Calendar,

  vacunas: Syringe,

  brigadas: Activity,

  nuevo: CheckCircle,

  entidad: Building2,

  veterinaria: Building2,

  suscripcion: CreditCard,

  soporte: ShieldCheck,
};

const fechaDiaLocal = (iso: string): string => {
  const d = new Date(iso);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const horaDesdeIso = (iso: string): string =>
  new Date(iso).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const limpiaPrefijoProfesional = (nombre: string): string =>
  nombre.replace(/^(dr\.?|dra\.?|doctor|doctora)\s+/i, "").trim();

const saludoPorRol = (rolCanonico: RolCanonico | null, nombreVisible: string): string => {
  const nombre = limpiaPrefijoProfesional(nombreVisible);
  if (rolCanonico === "veterinario") return `Hola, ${nombreVisible.trim() || nombre}`;
  if (rolCanonico === "admin_veterinaria") return `Hola, ${nombre}`;
  if (rolCanonico === "admin_entidad") return `Hola, ${nombre}`;
  return `Hola, ${nombre}`;
};

const mapCitaApi = (c: CitaApi, nombrePaciente: string): Cita => ({
  id: c.id,

  pacienteId: c.pacienteId ?? "",

  nombrePaciente: c.pacienteNombre ?? nombrePaciente,

  veterinarioId: "",

  fecha: fechaDiaLocal(c.fecha),

  horaInicio: horaDesdeIso(c.fecha),

  duracion: 30,

  motivo: c.motivo ?? c.titulo,

  estado: c.estado,

  consultaId: c.consultaId,

  creadoEn: new Date(),
});

function useSaludoDashboard(
  me: MeProfile | undefined,
  user: Veterinario | null,
) {
  const rol = me?.role ?? me?.rol ?? null;

  const rolCanonico = normalizarRol(rol);

  const nombreVisible = displayUserLabel({
    nombre: me?.nombre ?? user?.nombre,

    email: me?.email ?? user?.email,
  });

  const esRolClinico =
    rolCanonico === "veterinario" || rolCanonico === "admin_veterinaria";

  const tituloSaludo = saludoPorRol(rolCanonico, nombreVisible);

  const subtituloDashboard = esRolClinico
    ? "¿Listo para simplificar tus consultas de hoy? Graba y deja que la IA haga el resto."
    : rolCanonico === "superadmin"
      ? "Soporte y operaciones globales de Vethos AI."
      : rolCanonico === "admin_entidad"
        ? "Gestiona veterinarias, equipo, consumo y métricas de tu entidad."
        : "Accede a los módulos habilitados para tu rol.";

  return {
    rol,
    rolCanonico,
    tituloSaludo,
    subtituloDashboard,
    modulosRol: getDashboardModulesForProfile(me ?? null),
  };
}

const DashboardHeader: React.FC<{
  rol: ReturnType<typeof useSaludoDashboard>["rol"];
  tituloSaludo: string;
  subtituloDashboard: string;
  accion?: React.ReactNode;
}> = ({ rol, tituloSaludo, subtituloDashboard, accion }) => (
  <PageHeader
    badge={`Centro operativo · ${rolLabel(rol)}`}
    title={tituloSaludo}
    description={subtituloDashboard}
    action={accion}
  />
);

const DashboardModulos: React.FC<{
  modulosRol: ReturnType<typeof getDashboardModulesForProfile>;
}> = ({ modulosRol }) => {
  if (modulosRol.length === 0) return null;

  return (
    <section aria-label="Modulos disponibles para tu rol" className="space-y-4">
      <SectionHeader
        title="Módulos disponibles"
        description="Accesos seguros para el rol activo y su contexto de cuenta."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modulosRol.map((modulo) => {
          const Icon = MODULE_ICON[modulo.icon];

          return (
            <Link
              key={modulo.id}
              to={modulo.path}
              className="group premium-card premium-card-hover relative overflow-hidden p-5"
            >
              <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-full bg-[var(--accent-soft)] blur-2xl transition-transform group-hover:scale-125" />
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[color-mix(in_srgb,var(--accent)_14%,transparent)]">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text)] group-hover:text-[var(--accent)]">
                      {modulo.label}
                    </h3>

                    {modulo.badge && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {modulo.badge}
                      </span>
                    )}

                    {modulo.status !== "active" && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                        {getModuleStatusLabel(modulo)}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    {modulo.description}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

const DashboardCtaRol: React.FC<{ rolCanonico: RolCanonico | null }> = ({
  rolCanonico,
}) => {
  if (rolCanonico === "admin_entidad") {
    return (
      <section
        aria-label="Acceso principal admin entidad"
        className="rounded-2xl border border-[color-mix(in_srgb,var(--accent)_22%,var(--border))] bg-[var(--accent-soft)] p-6"
      >
        <h2 className="text-base font-bold text-slate-900">
          Panel de la entidad
        </h2>

        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Consulta consumo agregado, veterinarias vinculadas, equipo y
          solicitudes técnicas desde un solo lugar.
        </p>

        <Link
          to="/entidad"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-contrast)] shadow-[var(--shadow-accent)] hover:brightness-95"
        >
          <Building2 className="h-4 w-4" />
          Ir al panel de la entidad
        </Link>
      </section>
    );
  }

  if (rolCanonico === "superadmin") {
    return (
      <section
        aria-label="Acceso principal superadmin"
        className="rounded-2xl border border-[color-mix(in_srgb,var(--accent)_22%,var(--border))] bg-[var(--accent-soft)] p-6"
      >
        <h2 className="text-base font-bold text-slate-900">
          Soporte de plataforma
        </h2>

        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Planes, pagos, auditoría global y resolución de solicitudes técnicas
          desde el panel de soporte.
        </p>

        <Link
          to="/admin"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-contrast)] shadow-[var(--shadow-accent)] hover:brightness-95"
        >
          <ShieldCheck className="h-4 w-4" />
          Ir a soporte plataforma
        </Link>
      </section>
    );
  }

  return null;
};

const ActionShortcut: React.FC<{
  to: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  primary?: boolean;
}> = ({ to, title, description, icon, primary = false }) => (
  <Link
    to={to}
    className={`group command-panel-dark flex min-h-[132px] flex-col justify-between p-4 transition-all hover:-translate-y-1 ${
      primary ? "bg-white/18" : ""
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/14 text-white ring-1 ring-white/15">
        {icon}
      </span>
      <ArrowRight className="h-4 w-4 text-white/55 transition-transform group-hover:translate-x-1 group-hover:text-white" />
    </div>
    <div>
      <h3 className="text-sm font-black text-white">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-white/72">{description}</p>
    </div>
  </Link>
);

const ClinicalCommandHero: React.FC<{
  title: string;
  description: string;
  totalPacientes: number;
  totalConsultas: number;
  consultasProcesadas: number;
  citasHoy: number;
  puedeCrearPaciente: boolean;
}> = ({
  title,
  description,
  totalPacientes,
  totalConsultas,
  consultasProcesadas,
  citasHoy,
  puedeCrearPaciente,
}) => (
  <section className="command-hero p-5 sm:p-7 lg:p-8" aria-label="Centro clinico de hoy">
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-stretch">
      <div className="flex min-h-[360px] flex-col justify-between gap-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-100">
            <Sparkles className="h-3.5 w-3.5" />
            Centro clinico de hoy
          </span>
          <h1 className="mt-5 max-w-3xl text-3xl font-black leading-[1.03] tracking-tight text-white sm:text-5xl">
            {title.replace(/^Hola,\s*/i, "")}: opera tu clinica con IA, agenda y expedientes en una sola vista.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/78 sm:text-base">
            {description} Prioriza consultas, revisa pacientes recientes y deja cada historia lista para aprobacion.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Pacientes", totalPacientes],
            ["Consultas", totalConsultas],
            ["SOAP IA", consultasProcesadas],
            ["Citas hoy", citasHoy],
          ].map(([label, value]) => (
            <div key={String(label)} className="command-panel-dark p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/55">{label}</p>
              <strong className="mt-1 block text-2xl font-black text-white">{value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <ActionShortcut
          to="/pacientes"
          title="Nueva consulta"
          description="Elige un paciente y abre audio, SOAP o modo manual."
          icon={<Mic className="h-5 w-5" />}
          primary
        />
        {puedeCrearPaciente && (
          <ActionShortcut
            to="/pacientes/nuevo"
            title="Nuevo paciente"
            description="Crea ficha y deja listo el expediente clinico."
            icon={<Plus className="h-5 w-5" />}
          />
        )}
        <ActionShortcut
          to="/agenda"
          title="Agenda"
          description="Citas proximas, estados y atenciones de hoy."
          icon={<Calendar className="h-5 w-5" />}
        />
        <ActionShortcut
          to="/pacientes"
          title="Pacientes"
          description="Busca historial, vacunas y consultas previas."
          icon={<Users className="h-5 w-5" />}
        />
      </div>
    </div>
  </section>
);

const DashboardOperativo: React.FC<{
  me: MeProfile | undefined;
  user: Veterinario | null;
}> = ({ me, user }) => {
  const { rol, rolCanonico, tituloSaludo, subtituloDashboard, modulosRol } =
    useSaludoDashboard(me, user);

  return (
    <div className="space-y-8 animate-fade-in">
      <DashboardHeader
        rol={rol}
        tituloSaludo={tituloSaludo}
        subtituloDashboard={subtituloDashboard}
      />

      <DashboardModulos modulosRol={modulosRol} />

      {puedeVerResumenNegocio(me ?? null) && (
        <BusinessOverview rol={rol} compact profile={me ?? null} />
      )}

      <DashboardCtaRol rolCanonico={rolCanonico} />
    </div>
  );
};

const DashboardClinico: React.FC<{
  me: MeProfile | undefined;
  user: Veterinario | null;
}> = ({ me, user }) => {
  const { pacientes, loading: loadingPacientes } = usePacientes();

  const { fetchTodasConsultas } = useConsultas();

  const vacunasPendientes = useQuery({
    queryKey: ["vacunas-pendientes"],

    queryFn: resumenVacunasPendientes,
  });

  const metricas = useQuery({
    queryKey: ["metricas-dashboard"],

    queryFn: () => obtenerMetricas(),
  });

  const citasProximas2h = useQuery({
    queryKey: ["citas-proximas-2h"],

    queryFn: listarCitasProximas2h,
  });

  const [todasConsultas, setTodasConsultas] = useState<Consulta[]>([]);

  const [citasHoy, setCitasHoy] = useState<Cita[]>([]);

  const [loadingGeneral, setLoadingGeneral] = useState(true);

  const { rol, tituloSaludo, subtituloDashboard, modulosRol } =
    useSaludoDashboard(me, user);

  const puedeCrearPaciente = modulosRol.some(
    (modulo) => modulo.id === "nuevo-paciente",
  );

  const puedeNuevaConsulta = modulosRol.some(
    (modulo) => modulo.id === "nueva-consulta",
  );

  useEffect(() => {
    const loadDashboardData = async () => {
      if (!user) return;

      setLoadingGeneral(true);

      const list = await fetchTodasConsultas();

      setTodasConsultas(list || []);

      try {
        const today = new Date();

        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

        const apiCitas = await listarCitas();

        const cList = apiCitas

          .filter((c) => fechaDiaLocal(c.fecha) === todayStr)

          .map((c) =>
            mapCitaApi(
              c,

              c.pacienteId
                ? (pacientes.find((p) => p.id === c.pacienteId)?.nombre ??
                    c.titulo)
                : c.titulo,
            ),
          );

        cList.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

        setCitasHoy(cList);
      } catch {
        setCitasHoy([]);
      }

      setLoadingGeneral(false);
    };

    void loadDashboardData();
  }, [user, fetchTodasConsultas, pacientes]);

  const totalPacientes = pacientes.length;

  const totalConsultas = todasConsultas.length;

  const consultasProcesadas = todasConsultas.filter(
    (c) => c.estado === "aprobada" || c.soap,
  ).length;

  const pendientesVacunas =
    (vacunasPendientes.data?.proximas ?? 0) +
    (vacunasPendientes.data?.vencidas ?? 0);

  const getPatientName = (pacienteId: string) => {
    const p = pacientes.find((pat) => pat.id === pacienteId);

    return p ? p.nombre : "Paciente desconocido";
  };

  const getPatientSpecies = (pacienteId: string): Paciente["especie"] => {
    const p = pacientes.find((pat) => pat.id === pacienteId);

    return p ? p.especie : "otro";
  };

  const getSpeciesEmoji = (esp: string) => {
    switch (esp) {
      case "perro":
        return "🐶";

      case "gato":
        return "🐱";

      case "ave":
        return "🦜";

      case "reptil":
        return "🦎";

      default:
        return "🐾";
    }
  };

  if (loadingPacientes || loadingGeneral) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0F6E56] border-t-transparent" />

          <p className="text-sm font-semibold text-slate-500">
            Cargando panel...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <ClinicalCommandHero
        title={tituloSaludo}
        description={subtituloDashboard}
        totalPacientes={totalPacientes}
        totalConsultas={totalConsultas}
        consultasProcesadas={consultasProcesadas}
        citasHoy={citasHoy.length}
        puedeCrearPaciente={puedeCrearPaciente}
      />

      <DashboardModulos modulosRol={modulosRol} />

      {puedeVerResumenNegocio(me ?? null) && (
        <BusinessOverview rol={rol} compact profile={me ?? null} />
      )}

      {metricas.data && (
        <section
          aria-label="Metricas operativas"
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
        >
          <div className="metric-tile p-5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              SOAP usados vs limite
            </p>

            <h2 className="mt-1 text-2xl font-black text-slate-900">
              {metricas.data.soapUsados ?? 0}/{metricas.data.soapLimite ?? 0}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {metricas.data.tiempoAhorradoMinutos ?? 0} min ahorrados
            </p>
          </div>

          <div className="metric-tile p-5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Top diagnosticos
            </p>

            {(metricas.data.topDiagnosticos ?? []).length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                Sin diagnosticos aprobados.
              </p>
            ) : (
              <div className="mt-2 grid gap-1">
                {(metricas.data.topDiagnosticos ?? []).slice(0, 3).map((d) => (
                  <div
                    key={d.nombre}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span className="text-slate-700">{d.nombre}</span>

                    <strong>{d.total}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="metric-tile p-5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Citas proximas 2h
            </p>

            <h2 className="mt-1 text-2xl font-black text-slate-900">
              {citasProximas2h.data?.length ?? 0}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {metricas.data.citasNoAsistio ?? 0} no asistio ·{" "}
              {metricas.data.citasRealizadas ?? 0} realizadas
            </p>
          </div>

          {(metricas.data.distribucionEspecies ?? []).length > 0 && (
            <div className="metric-tile p-5 lg:col-span-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Distribucion por especie
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {(metricas.data.distribucionEspecies ?? []).map((e) => (
                  <span
                    key={e.clave}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600"
                  >
                    {e.clave}: {e.total}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Total Pacientes" value={totalPacientes} icon={<Users className="h-7 w-7" />} />
        <KpiCard label="Consultas Totales" value={totalConsultas} icon={<FileText className="h-7 w-7" />} accent="info" />
        <KpiCard label="SOAP con IA" value={consultasProcesadas} icon={<CheckCircle className="h-7 w-7" />} accent="success" />
        <Link to="/vacunas" className="block transition-transform hover:-translate-y-0.5">
          <KpiCard
            label="Vacunas Pendientes"
            value={pendientesVacunas}
            hint={`${vacunasPendientes.data?.vencidas ?? 0} vencidas`}
            icon={<Syringe className="h-7 w-7" />}
            accent="danger"
          />
        </Link>
        <KpiCard
          label="Eficiencia de IA"
          value={totalConsultas > 0 ? `${Math.round((consultasProcesadas / totalConsultas) * 100)}%` : "0%"}
          icon={<TrendingUp className="h-7 w-7" />}
          accent="warn"
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="premium-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F6E56]/10 text-[#0F6E56]">
                  <Calendar className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Próximas Citas Hoy
                  </h2>

                  <p className="text-[10px] text-slate-400">
                    {new Date().toLocaleDateString("es-ES", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </p>
                </div>
              </div>

              <Link
                to="/agenda"
                className="text-xs font-bold text-[#0F6E56] hover:underline"
              >
                Ver Agenda
              </Link>
            </div>

            {citasHoy.length === 0 ? (
              <EmptyState
                titulo="Sin citas para hoy"
                mensaje="No hay citas programadas. Agenda la próxima atención desde el módulo de agenda."
                icon={<Calendar className="h-6 w-6" />}
                accion={
                  <Link to="/agenda" className="text-sm font-bold text-[var(--accent)] hover:underline">
                    Ir a Agenda
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-slate-50">
                {citasHoy.map((cita) => (
                  <div
                    key={cita.id}
                    className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-slate-50/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex min-w-[48px] flex-col items-center text-center">
                        <span className="text-sm font-black text-[#0F6E56]">
                          {cita.horaInicio}
                        </span>

                        <span className="text-[9px] font-medium text-slate-400">
                          {cita.duracion} min
                        </span>
                      </div>

                      <div className="h-8 w-px bg-slate-100" />

                      <div>
                        <h4 className="text-sm font-bold text-slate-800">
                          {cita.nombrePaciente}
                        </h4>

                        <p className="max-w-[200px] truncate text-[11px] text-slate-400">
                          {cita.motivo}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        cita.estado === "programada"
                          ? "bg-blue-50 text-blue-700"
                          : cita.estado === "realizada"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                      }`}
                    >
                      {cita.estado}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="premium-card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-5">
              <h2 className="text-base font-bold text-slate-800">
                Consultas Recientes
              </h2>

              <p className="text-[10px] text-slate-400">
                Últimas consultas clínicas realizadas
              </p>
            </div>

            {todasConsultas.length === 0 ? (
              <EmptyState
                titulo="Sin consultas registradas"
                mensaje="Cuando registres tu primera consulta clínica, aparecerá aquí con su estado SOAP."
                icon={<FileText className="h-6 w-6" />}
              />
            ) : (
              <div className="divide-y divide-slate-50">
                {todasConsultas.slice(0, 5).map((consulta) => {
                  const patientName = getPatientName(consulta.pacienteId);

                  const species = getPatientSpecies(consulta.pacienteId);

                  return (
                    <div
                      key={consulta.id}
                      className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-slate-50/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">
                          {getSpeciesEmoji(species)}
                        </span>

                        <div>
                          <Link
                            to={`/pacientes/${consulta.pacienteId}`}
                            className="text-sm font-semibold text-slate-800 hover:text-[#0F6E56] hover:underline"
                          >
                            {patientName}
                          </Link>

                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                            <span>
                              {new Date(
                                consulta.fechaHora,
                              ).toLocaleDateString()}
                            </span>

                            <span>•</span>

                            <span>
                              {new Date(consulta.fechaHora).toLocaleTimeString(
                                [],
                                {
                                  hour: "2-digit",

                                  minute: "2-digit",
                                },
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            consulta.estado === "aprobada"
                              ? "bg-emerald-50 text-emerald-700"
                              : consulta.estado === "procesando"
                                ? "bg-amber-50 text-amber-700 animate-pulse"
                                : consulta.estado === "error"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {consulta.estado === "aprobada"
                            ? "Completado"
                            : consulta.estado === "procesando"
                              ? "Procesando"
                              : consulta.estado === "error"
                                ? "Error"
                                : "Borrador"}
                        </span>

                        <Link
                          to={`/pacientes/${consulta.pacienteId}/consultas/${consulta.id}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition-all hover:border-[#0F6E56] hover:bg-[#0F6E56]/5 hover:text-[#0F6E56]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="premium-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-800">
                Pacientes Recientes
              </h2>

              <Link
                to="/pacientes"
                className="text-xs font-bold text-[#0F6E56] hover:underline"
              >
                Ver todos
              </Link>
            </div>

            {pacientes.length === 0 ? (
              <EmptyState
                titulo="Sin pacientes aún"
                mensaje="Registra tu primer paciente para comenzar el flujo clínico con IA."
                icon={<Users className="h-6 w-6" />}
              />
            ) : (
              <div className="space-y-3">
                {pacientes.slice(0, 4).map((paciente) => (
                  <Link
                    key={paciente.id}
                    to={`/pacientes/${paciente.id}`}
                    className="group flex items-center justify-between rounded-xl border border-slate-50 bg-slate-50/30 p-3.5 transition-all hover:border-[#0F6E56]/20 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3.5">
                      {paciente.foto ? (
                        <img
                          src={paciente.foto}
                          alt={paciente.nombre}
                          className="h-9 w-9 shrink-0 rounded-full border border-slate-100 object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F6E56]/10 text-lg">
                          {getSpeciesEmoji(paciente.especie)}
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-bold leading-snug text-slate-800 transition-colors group-hover:text-[#0F6E56]">
                          {paciente.nombre}
                        </h4>

                        <p className="text-xs capitalize text-slate-400">
                          {paciente.sexo} • {paciente.raza || "Mestizo"}
                        </p>
                      </div>
                    </div>

                    <ArrowRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-[#0F6E56]" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {puedeNuevaConsulta && (
        <Link
          to="/pacientes"
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-[var(--shadow-lg)] transition-all hover:scale-105 hover:brightness-95 sm:bottom-8 sm:right-8"
          title="Crear consulta desde paciente"
          aria-label="Crear consulta desde paciente"
        >
          <Mic className="h-6 w-6" />
        </Link>
      )}
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  const { data: me, isLoading: meLoading } = useMe();

  if (meLoading) {
    return <RouteLoadingSpinner message="Cargando panel..." />;
  }

  if (!puedeOperarClinica(me ?? null)) {
    return <DashboardOperativo me={me} user={user} />;
  }

  return <DashboardClinico me={me} user={user} />;
};

export default Dashboard;

export { Dashboard };
