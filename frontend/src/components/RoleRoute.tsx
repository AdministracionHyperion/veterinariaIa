import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '../features/tenant/hooks';
import type { Rol } from '../lib/rbac';

// Guard de ruta por rol (jerarquico: superadmin >= admin >= vet). Mientras carga /me
// muestra un placeholder; si el rol no alcanza, redirige al inicio.
const NIVEL: Record<Rol, number> = { superadmin: 3, admin: 2, vet: 1, asistente: 0 };

const RoleRoute: React.FC<{ min: Rol }> = ({ min }) => {
  const { data, isLoading } = useMe();
  if (isLoading) {
    return <div style={{ padding: 24, color: 'var(--muted)' }}>Cargando permisos...</div>;
  }
  const rol = data?.rol ?? null;
  if (!rol || NIVEL[rol] < NIVEL[min]) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default RoleRoute;
export { RoleRoute };
