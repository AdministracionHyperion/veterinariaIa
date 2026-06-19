import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Home, Info } from 'lucide-react';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  targetLabel?: string;
  targetPath?: string;
}

const pageClass =
  'mx-auto flex min-h-[42vh] max-w-3xl flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_45px_-32px_rgba(15,23,42,0.45)]';

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({
  title,
  description,
  targetLabel = 'Volver al dashboard',
  targetPath = '/',
}) => (
  <section className={pageClass} aria-label={title}>
    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F6E56]/10 text-[#0F6E56]">
      <Info className="h-5 w-5" />
    </div>
    <p className="text-xs font-bold uppercase tracking-wider text-[#0F6E56]">Modulo reservado</p>
    <h1 className="mt-1 text-2xl font-black text-slate-900">{title}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
    <div className="mt-6">
      <Link
        to={targetPath}
        className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0c5945]"
      >
        {targetLabel}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  </section>
);

export const NotFound: React.FC = () => (
  <section className={pageClass} aria-label="Ruta no encontrada">
    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
      <AlertTriangle className="h-5 w-5" />
    </div>
    <p className="text-xs font-bold uppercase tracking-wider text-amber-700">404</p>
    <h1 className="mt-1 text-2xl font-black text-slate-900">Ruta no encontrada</h1>
    <p className="mt-3 text-sm leading-6 text-slate-500">
      Esta direccion no existe o no esta disponible para el rol actual.
    </p>
    <div className="mt-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-[#0F6E56] hover:text-[#0F6E56]"
      >
        <Home className="h-4 w-4" />
        Volver al dashboard
      </Link>
    </div>
  </section>
);

export default NotFound;
