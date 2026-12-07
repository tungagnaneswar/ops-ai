import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '../../hooks/useAuth';
import { getDefaultRouteForRoles } from '../../contexts/AuthContext';
import { ROUTES } from './paths';

const FullPageLoader: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
    <Spin size="large" tip="Verifying session..." />
  </div>
);

/**
 * PublicRoute: Accessible to guests; optionally redirects authenticated users
 * (for example on /login and /register) to their intended destination or role home.
 */
export const PublicRoute: React.FC<{ redirectIfAuthenticated?: boolean }> = ({
  redirectIfAuthenticated = false,
}) => {
  const { isAuthenticated, isLoading, roles } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (redirectIfAuthenticated && isAuthenticated) {
    const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
    const target = fromState?.pathname
      ? `${fromState.pathname}${fromState.search ?? ''}`
      : getDefaultRouteForRoles(roles);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
};

/**
 * ProtectedRoute: Requires a valid authenticated session.
 * Redirects unauthenticated visitors to /login while preserving intended destination.
 */
export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  return <Outlet />;
};

/**
 * CustomerRoute: Requires an authenticated non-admin customer account.
 * Unauthenticated users go to /login; admins are redirected to /admin so they
 * are never accidentally treated as customers.
 */
export const CustomerRoute: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (isAdmin) {
    return <Navigate to={ROUTES.ADMIN} replace />;
  }

  return <Outlet />;
};

/**
 * AdminRoute: Requires an authenticated account with ROLE_ADMIN.
 * Unauthenticated users go to /login; non-admin customers go to /unauthorized.
 */
export const AdminRoute: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return <Outlet />;
};
