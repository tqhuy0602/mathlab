import { lazy, Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Tooltip from '@radix-ui/react-tooltip';
import { useThemeStore } from './stores/themeStore';
import { ToastProvider } from './components/ToastProvider';
import { ME_QUERY_KEY } from './hooks/useAuth';
import { sessionEvents } from './lib/api';
import { AuthGuard } from './components/AuthGuard';
import { RouteFallback } from './ui/RouteFallback';
import { LoginPage } from './pages/LoginPage';
import { FirstLoginPage } from './pages/FirstLoginPage';
import { ProblemsPage } from './pages/ProblemsPage';
import { ProfilePage } from './pages/ProfilePage';
import { PremiumPage } from './pages/PremiumPage';

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({
    default: m.AnalyticsPage,
  })),
);

const ExamPage = lazy(() =>
  import('./pages/ExamPage').then((m) => ({
    default: m.ExamPage,
  })),
);

const ProblemWorkspacePage = lazy(() =>
  import('./pages/ProblemWorkspacePage').then((m) => ({
    default: m.ProblemWorkspacePage,
  })),
);

const AdminUsersPage = lazy(() =>
  import('./pages/AdminUsersPage').then((m) => ({
    default: m.AdminUsersPage,
  })),
);

function RouteFade({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const frame = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // Restart the CSS fade while preserving route state across parameter changes.
    frame.current?.classList.toggle('route-fade-alternate');
  }, [pathname]);

  return (
    <div ref={frame} className="route-fade">
      {children}
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

sessionEvents.addEventListener('session-changed', () => {
  void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
});

function ThemeSync() {
  const syncFromSystem = useThemeStore((s) => s.syncFromSystem);

  useEffect(() => {
    syncFromSystem();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => syncFromSystem();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [syncFromSystem]);

  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Tooltip.Provider delayDuration={300}>
        <ToastProvider>
          <ThemeSync />
          <BrowserRouter>
            <RouteFade>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/first-login"
                  element={
                    <AuthGuard allowMustChange>
                      <FirstLoginPage />
                    </AuthGuard>
                  }
                />
                <Route
                  path="/problems"
                  element={
                    <AuthGuard>
                      <ProblemsPage />
                    </AuthGuard>
                  }
                />
                <Route
                  path="/problems/:slug"
                  element={
                    <AuthGuard>
                      <Suspense fallback={<RouteFallback />}>
                        <ProblemWorkspacePage />
                      </Suspense>
                    </AuthGuard>
                  }
                />
                <Route
                  path="/exam/:examId?"
                  element={
                    <AuthGuard>
                      <Suspense fallback={<RouteFallback />}>
                        <ExamPage />
                      </Suspense>
                    </AuthGuard>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <AuthGuard>
                      <Suspense fallback={<RouteFallback />}>
                        <AnalyticsPage />
                      </Suspense>
                    </AuthGuard>
                  }
                />
                <Route
                  path="/premium"
                  element={
                    <AuthGuard>
                      <PremiumPage />
                    </AuthGuard>
                  }
                />
                <Route
                  path="/me"
                  element={
                    <AuthGuard>
                      <ProfilePage />
                    </AuthGuard>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <AuthGuard requireAdmin>
                      <Suspense fallback={<RouteFallback />}>
                        <AdminUsersPage />
                      </Suspense>
                    </AuthGuard>
                  }
                />
                <Route path="/" element={<Navigate to="/problems" replace />} />
                <Route path="*" element={<Navigate to="/problems" replace />} />
              </Routes>
            </RouteFade>
          </BrowserRouter>
        </ToastProvider>
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
