import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CreditCard, Stethoscope, Users } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { useMe } from '../features/tenant/hooks';
import { crearInvitacionVeterinaria } from '../features/tenant/api';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { BusinessOverview } from '../features/saas/BusinessOverview';
import { Button, Card } from '../components/ui/Primitives';
import { puedeVerSuscripcion, rolLabel } from '../lib/rbac';
import { getErrorMessage } from '../lib/errors';

const acciones = [
  {
    titulo: 'Pacientes de la veterinaria',
    descripcion: 'Historias, propietarios y seguimiento clinico de la sede.',
    to: '/pacientes',
    icon: Users,
  },
  {
    titulo: 'Agenda operativa',
    descripcion: 'Citas, estados y atenciones programadas del equipo.',
    to: '/agenda',
    icon: Calendar,
  },
  {
    titulo: 'Equipo clinico',
    descripcion: 'Gestion de miembros vinculados a la veterinaria.',
    to: '/veterinaria',
    icon: Stethoscope,
  },
  {
    titulo: 'Consumo y plan',
    descripcion: 'Uso de IA, cupos y estado de la suscripcion heredada o propia.',
    to: '/suscripcion',
    icon: CreditCard,
  },
];

const AdminVeterinaria: React.FC = () => {
  const { data: me } = useMe();
  const accionesVisibles = acciones.filter((accion) => accion.to !== '/suscripcion' || puedeVerSuscripcion(me ?? null));
  const rol = me?.role ?? me?.rol ?? null;
  const [email, setEmail] = useState('');
  const [enlace, setEnlace] = useState('');
  const [error, setError] = useState('');

  const invitarVeterinario = useMutation({
    mutationFn: () => {
      if (!me?.veterinariaId) {
        throw new Error('Tu perfil no tiene veterinariaId asignado.');
      }
      return crearInvitacionVeterinaria({
        email,
        veterinariaId: me.veterinariaId,
        orgId: me.orgId,
        entidadId: me.entidadId,
        planOwnerType: me.planOwnerType === 'entidad' || me.planOwnerType === 'veterinaria' ? me.planOwnerType : null,
        planOwnerId: me.planOwnerId,
      });
    },
    onSuccess: (res) => {
      setEnlace(`${window.location.origin}/invitacion?token=${res.token}`);
      setEmail('');
      setError('');
    },
    onError: (e) => setError(getErrorMessage(e, 'No se pudo crear la invitacion.')),
  });

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_18px_45px_-32px_rgba(15,23,42,0.45)]">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0F6E56]">
          {rolLabel(rol)}
        </p>
        <h1 className="mt-1 text-2xl font-black text-slate-900">Mi veterinaria</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Gestiona la operacion diaria de la sede: equipo, pacientes, agenda, consumo y flujo clinico.
        </p>
      </div>

      <MetricsPanel rol={rol} />
      <BusinessOverview rol={rol} profile={me ?? null} />

      <Card className="shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)]">
        <h2 className="text-base font-bold text-slate-900">Invitar veterinario a la clinica</h2>
        <p className="mt-1 text-sm text-slate-500">
          Genera un enlace temporal para vincular un veterinario operativo solo a esta veterinaria.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            aria-label="Email del veterinario"
            placeholder="veterinario@clinica.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-10 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/15"
          />
          <Button
            onClick={() => invitarVeterinario.mutate()}
            disabled={!email || !me?.veterinariaId || invitarVeterinario.isPending}
          >
            Generar invitacion
          </Button>
        </div>
        {!me?.veterinariaId && (
          <p className="mt-2 text-sm text-amber-700">
            Esta cuenta aun no tiene veterinariaId V2. Crea el scope local/emulado antes de invitar.
          </p>
        )}
        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        {enlace && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Enlace temporal</p>
            <code className="mt-1 block break-all text-xs text-slate-700">{enlace}</code>
          </div>
        )}
      </Card>

      <section aria-label="Gestion de veterinaria" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {accionesVisibles.map((accion) => {
          const Icon = accion.icon;
          return (
            <Link key={accion.titulo} to={accion.to} className="group">
              <Card className="h-full shadow-[0_14px_35px_-30px_rgba(15,23,42,0.45)] transition-all group-hover:-translate-y-0.5 group-hover:shadow-[0_18px_45px_-32px_rgba(15,110,86,0.55)]">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F6E56]/10 text-[#0F6E56]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-[#0F6E56]">
                      {accion.titulo}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">{accion.descripcion}</p>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </section>
    </div>
  );
};

export default AdminVeterinaria;
export { AdminVeterinaria };
