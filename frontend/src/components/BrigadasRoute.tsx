import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '../features/tenant/hooks';
import { normalizarRol } from '../lib/rbac';
import RouteLoadingSpinner from './RouteLoadingSpinner';

const BrigadasRoute: React.FC = () => {
  const { data, isLoading } = useMe();
  if (isLoading) return <RouteLoadingSpinner />;
  const rol = normalizarRol(data?.role ?? data?.rol ?? null);
  if (rol === 'admin_entidad' || rol === 'admin_veterinaria' || rol === 'veterinario') {
    return <Outlet />;
  }
  return <Navigate to={rol === 'superadmin' ? '/admin' : '/'} replace />;
};

export default BrigadasRoute;
export { BrigadasRoute };
