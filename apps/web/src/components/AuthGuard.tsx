import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMe } from '../hooks/useAuth';
import { Skeleton } from './Feedback';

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
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div style={{ width: 320, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Skeleton height={24} width="60%" />
          <Skeleton height={16} />
          <Skeleton height={16} width="80%" />
        </div>
      </div>
    );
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
