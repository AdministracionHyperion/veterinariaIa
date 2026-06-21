/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../../src/index.css';
import VeterinarioCommandCenter from '../../src/pages/dashboards/VeterinarioCommandCenter';
import AdminVeterinariaCommandCenter from '../../src/pages/dashboards/AdminVeterinariaCommandCenter';
import AdminEntidadCommandCenter from '../../src/pages/dashboards/AdminEntidadCommandCenter';
import SuperAdminCommandCenter from '../../src/pages/dashboards/SuperAdminCommandCenter';
import { roleFromSearch, visualFixtures, VISUAL_ROLES, type VisualRole } from './fixtures';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: Infinity,
      gcTime: Infinity,
    },
  },
});

function RoleCommandCenter({ role }: { role: VisualRole }) {
  const fixture = visualFixtures[role];
  switch (role) {
    case 'veterinario':
      return <VeterinarioCommandCenter me={fixture.profile} user={fixture.authUser} />;
    case 'admin_veterinaria':
      return <AdminVeterinariaCommandCenter me={fixture.profile} />;
    case 'admin_entidad':
      return <AdminEntidadCommandCenter me={fixture.profile} />;
    case 'superadmin':
      return <SuperAdminCommandCenter me={fixture.profile} />;
  }
}

function HarnessApp() {
  const role = roleFromSearch(window.location.search);
  if (!role) {
    return (
      <main className="min-h-screen bg-[var(--bg)] p-6" data-testid="visual-harness-error">
        <section className="premium-card mx-auto max-w-2xl p-6" role="alert">
          <h1 className="text-xl font-black text-[var(--text)]">Rol visual no soportado</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Usa el parametro <code>role</code> con uno de estos valores: {VISUAL_ROLES.join(', ')}.
          </p>
        </section>
      </main>
    );
  }

  const fixture = visualFixtures[role];
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <main
          className="min-h-screen bg-[var(--bg)] px-4 py-4 sm:px-6 sm:py-6 lg:px-8"
          data-testid="role-command-center-visual-harness"
          data-role={role}
          aria-label={`Harness visual ${fixture.label}`}
        >
          <div className="mx-auto max-w-7xl">
            <RoleCommandCenter role={role} />
          </div>
        </main>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('No se encontro #root para el visual harness.');
}

createRoot(root).render(
  <React.StrictMode>
    <HarnessApp />
  </React.StrictMode>,
);
