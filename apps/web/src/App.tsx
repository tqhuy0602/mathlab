import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Tooltip from '@radix-ui/react-tooltip';
import { useThemeStore } from './stores/themeStore';
import { ToastProvider } from './components/ToastProvider';
import { AuthGuard } from './components/AuthGuard';
import { Skeleton } from './components/Feedback';
import { LoginPage } from './pages/LoginPage';
import { FirstLoginPage } from './pages/FirstLoginPage';
import { ProblemsPage } from './pages/ProblemsPage';
import { ExamPlaceholderPage } from './pages/ExamPlaceholderPage';
import { ProfilePage } from './pages/ProfilePage';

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

function RouteFallback() {
  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '40px auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton height={28} width="50%" />
      <Skeleton height={180} />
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
                path="/exam"
                element={
                  <AuthGuard>
                    <ExamPlaceholderPage />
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
          </BrowserRouter>
        </ToastProvider>
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
