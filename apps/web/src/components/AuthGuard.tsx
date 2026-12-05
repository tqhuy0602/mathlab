import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMe } from '../hooks/useAuth';
import { authPath } from '../lib/authNavigation';
import { Button } from '../ui';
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
  const { data: me, isLoading, error, refetch, isFetching } = useMe();
  const next = allowMustChange
    ? new URLSearchParams(location.search).get('next')
    : location.pathname + location.search + location.hash;

  if (isLoading) {
    return <RouteFallback />;
  }

  if (error?.status === 401 || error?.status === 403) {
    return <Navigate to={authPath('/login', next)} replace />;
  }

  if (error && !me) {
    return (
      <main className="auth-layout first-login-layout surface-grid">
        <section className="auth-panel">
          <p role="alert">Không thể kiểm tra phiên đăng nhập. Vui lòng thử lại.</p>
          <Button loading={isFetching} onClick={() => void refetch()}>
            Thử lại
          </Button>
        </section>
      </main>
    );
  }

  if (!me) return <Navigate to={authPath('/login', next)} replace />;

  if (me.mustChangePassword && !allowMustChange) {
    return <Navigate to={authPath('/first-login', next)} replace />;
  }

  if (requireAdmin && me.role !== 'admin') {
    return <Navigate to="/problems" replace />;
  }

  return <>{children}</>;
}
