import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '../features/tenant/hooks';
import { clinicalRedirectPath, puedeOperarClinica } from '../lib/rbac';
import RouteLoadingSpinner from './RouteLoadingSpinner';

const ClinicalRoute: React.FC = () => {
  const { data, isLoading } = useMe();
  if (isLoading) {
    return <RouteLoadingSpinner />;
  }
  if (!puedeOperarClinica(data ?? null)) {
    return <Navigate to={clinicalRedirectPath(data ?? null)} replace />;
  }
  return <Outlet />;
};

export default ClinicalRoute;
export { ClinicalRoute };
