import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '../features/tenant/hooks';
import { normalizarRol } from '../lib/rbac';
import type { Rol, RolCanonico } from '../lib/rbac';
import RouteLoadingSpinner from './RouteLoadingSpinner';

// Guard de ruta por rol. Superadmin es soporte/plataforma explicito, no
// fallback tenant. Legacy: admin => admin_entidad, vet => veterinario.
const NIVEL: Record<RolCanonico, number> = {
  superadmin: 4,
  admin_entidad: 3,
  admin_veterinaria: 2,
  veterinario: 1,
};

const RoleRoute: React.FC<{ min: Rol }> = ({ min }) => {
  const { data, isLoading } = useMe();
  if (isLoading) {
    return <RouteLoadingSpinner />;
  }
  const rol = normalizarRol(data?.role ?? data?.rol ?? null);
  const minimo = normalizarRol(min);
  if (rol === 'superadmin' && minimo !== 'superadmin') {
    return <Navigate to="/" replace />;
  }
  if (minimo === 'admin_veterinaria' && rol !== 'admin_veterinaria') {
    return <Navigate to="/" replace />;
  }
  if (!rol || !minimo || NIVEL[rol] < NIVEL[minimo]) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default RoleRoute;
export { RoleRoute };
