import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import CommandPalette from './CommandPalette';
import OfflineIndicator from './OfflineIndicator';
import { useAuth } from '../hooks/useAuth';
import { useInactivityLogout } from '../hooks/useInactivityLogout';

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  // Auto-logout por inactividad (default 8h). Solo activo si hay sesion.
  useInactivityLogout(() => void logout(), { enabled: !!user });

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <CommandPalette />
      <OfflineIndicator />
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children || <Outlet />}
      </main>
      <footer className="border-t border-slate-100 bg-white py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div>
            &copy; {new Date().getFullYear()} <span className="font-semibold text-slate-600">Vethos AI</span>. Diseñado para veterinarios del futuro.
          </div>
          <div className="flex gap-4">
            <Link to="/como-funciona" className="hover:text-slate-600 transition-colors">
              Ayuda
            </Link>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-400">Privacidad (próximamente)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
export { Layout };
