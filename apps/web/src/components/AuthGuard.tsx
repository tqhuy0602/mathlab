import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMe } from '../hooks/useAuth';
import { RouteFallback } from '../ui/RouteFallback';

export function AuthGuard({
  children,
  allowMustChange = false,
  requireAdmin = false,
}: {
  children: ReactNode;
  allowMustChange?: boolean;
  requireAdmin?: boolean;
}) {
  const location = useLocation();
  const { data: me, isLoading, error } = useMe();

  if (isLoading) {
    return <RouteFallback />;
  }

  if (error || !me) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (me.mustChangePassword && !allowMustChange) {
    return <Navigate to="/first-login" replace />;
  }

  if (!me.mustChangePassword && allowMustChange && location.pathname === '/first-login') {
    return <Navigate to="/problems" replace />;
  }

  if (requireAdmin && me.role !== 'admin') {
    return <Navigate to="/problems" replace />;
  }

  return <>{children}</>;
}
