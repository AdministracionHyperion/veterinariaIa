import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CreditCard, Stethoscope, Users } from 'lucide-react';
import { useMe } from '../features/tenant/hooks';
import { MetricsPanel } from '../features/metricas/MetricsPanel';
import { BusinessOverview } from '../features/saas/BusinessOverview';
import { Card } from '../components/ui/Primitives';
import { rolLabel } from '../lib/rbac';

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

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_18px_45px_-32px_rgba(15,23,42,0.45)]">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0F6E56]">
          {rolLabel(me?.rol)}
        </p>
        <h1 className="mt-1 text-2xl font-black text-slate-900">Mi veterinaria</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Gestiona la operacion diaria de la sede: equipo, pacientes, agenda, consumo y flujo clinico.
        </p>
      </div>

      <MetricsPanel rol={me?.rol} />
      <BusinessOverview rol={me?.rol} />

      <section aria-label="Gestion de veterinaria" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {acciones.map((accion) => {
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
