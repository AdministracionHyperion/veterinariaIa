import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMe } from '../features/tenant/hooks';
import { displayUserLabel } from '../lib/displayUser';
import { navItemsForProfile, rolLabel } from '../lib/rbac';
import type { NavIcon } from '../lib/rbac';
import type { MeProfile } from '../features/tenant/api';
import NotificationBell from './NotificationBell';
import {
  LogOut,
  User,
  Menu,
  X,
  PlusCircle,
  LayoutDashboard,
  Users,
  Calendar,
  Syringe,
  Activity,
  Building2,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const NAV_ICON: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  pacientes: Users,
  agenda: Calendar,
  vacunas: Syringe,
  brigadas: Activity,
  nuevo: PlusCircle,
  entidad: Building2,
  veterinaria: Building2,
  suscripcion: CreditCard,
  soporte: ShieldCheck,
};

/** Perfil del header: una sola fuente (/v1/me) para evitar mezclar nombre stale con rol nuevo. */
function NavbarUserProfile({
  me,
  loading,
  onNavigatePerfil,
  avatarClassName = 'h-9 w-9',
  iconClassName = 'h-4 w-4',
  nameClassName = 'text-sm font-semibold text-slate-800 leading-none group-hover:text-[#0F6E56] transition-colors',
  metaClassName = 'text-xs text-slate-500 mt-0.5',
  orgClassName = 'text-xs text-slate-400 mt-0.5 truncate max-w-[220px]',
}: {
  me: MeProfile | undefined;
  loading: boolean;
  onNavigatePerfil: () => void;
  avatarClassName?: string;
  iconClassName?: string;
  nameClassName?: string;
  metaClassName?: string;
  orgClassName?: string;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <div className={`flex ${avatarClassName} items-center justify-center rounded-full bg-slate-100 animate-pulse`} />
        <div className="flex flex-col gap-1">
          <span className={`${nameClassName} text-slate-400`}>Cargando perfil…</span>
        </div>
      </div>
    );
  }

  if (!me) return null;

  const label = displayUserLabel({ nombre: me.nombre, email: me.email });
  const rol = me.role ?? me.rol;
  const orgLine = me.organizacionNombre?.trim() || null;

  return (
    <div className="flex items-center gap-2 cursor-pointer group" onClick={onNavigatePerfil}>
      {me.foto ? (
        <img
          src={me.foto}
          alt={label}
          className={`${avatarClassName} rounded-full object-cover ring-2 ring-[#0F6E56]/20 group-hover:ring-[#0F6E56]/60 transition-all`}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div
          className={`flex ${avatarClassName} items-center justify-center rounded-full bg-slate-100 text-slate-700 group-hover:bg-slate-200 transition-colors`}
        >
          <User className={iconClassName} />
        </div>
      )}
      <div className="flex flex-col min-w-0">
        <span className={nameClassName}>{label}</span>
        <span className={metaClassName}>{rolLabel(rol)}</span>
        {orgLine ? <span className={orgClassName}>{orgLine}</span> : null}
      </div>
    </div>
  );
}

const Navbar: React.FC = () => {
  const { firebaseUser, logout } = useAuth();
  const { data: me, isLoading: meLoading, isFetching } = useMe();
  const sessionMe = me?.uid === firebaseUser?.uid ? me : undefined;
  const profileLoading = !!firebaseUser && !sessionMe && (meLoading || isFetching);
  const navItems = navItemsForProfile(sessionMe ?? null);
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path: string) => location.pathname === path;
  const isNavActive = (path: string) =>
    path === '/' ? isActive('/') : location.pathname === path || location.pathname.startsWith(`${path}/`);
  const showSession = !!firebaseUser;

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 shadow-[0_8px_30px_-26px_rgba(15,23,42,0.5)] backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 justify-between items-center">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F6E56] text-xl font-bold text-white shadow-sm shadow-[#0F6E56]/20 ring-1 ring-[#0F6E56]/20">
                V
              </span>
              <span className="text-xl font-black tracking-tight text-slate-900">
                Vethos<span className="text-[#0F6E56]"> AI</span>
              </span>
            </Link>
            
            {/* Desktop Navigation */}
            {showSession && (
              <div className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = NAV_ICON[item.icon];
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
                        isNavActive(item.path)
                          ? 'bg-[#0F6E56]/10 text-[#0F6E56] ring-1 ring-[#0F6E56]/10'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* User profile / actions */}
          <div className="hidden md:flex items-center gap-4">
            {showSession ? (
              <div className="flex items-center gap-3 border-l border-slate-200/80 pl-4">
                <NotificationBell />
                <NavbarUserProfile
                  me={sessionMe}
                  loading={profileLoading}
                  onNavigatePerfil={() => navigate('/perfil')}
                />
                
                <button
                  onClick={handleLogout}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-[#0F6E56] px-4 py-2 text-sm font-bold text-white shadow-sm shadow-[#0F6E56]/15 transition-all hover:bg-[#0c5945]"
              >
                Iniciar Sesión
              </Link>
            )}
          </div>

          {/* Mobile: notificaciones + menú */}
          <div className="flex md:hidden items-center gap-1">
            {showSession && <NotificationBell />}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && showSession && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = NAV_ICON[item.icon];
            return (
              <Link
                key={item.id}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium ${
                  isNavActive(item.path)
                    ? 'bg-[#0F6E56]/10 text-[#0F6E56]'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-4 border-t border-slate-100 mt-2">
            <div className="px-3 py-2" onClick={() => { setIsOpen(false); navigate('/perfil'); }}>
              <NavbarUserProfile
                me={sessionMe}
                loading={profileLoading}
                onNavigatePerfil={() => { setIsOpen(false); navigate('/perfil'); }}
                avatarClassName="h-10 w-10"
                iconClassName="h-5 w-5"
                nameClassName="text-sm font-semibold text-slate-800"
                metaClassName="text-xs text-slate-500"
                orgClassName="text-xs text-slate-400 mt-0.5"
              />
            </div>
            <button
              onClick={() => {
                setIsOpen(false);
                handleLogout();
              }}
              className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-red-600 hover:bg-red-50 mt-2 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
export { Navbar };
