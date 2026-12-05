import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  LockKeyhole,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { authDestination, authPath } from '../lib/authNavigation';
import { RouteFallback } from '../ui/RouteFallback';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { Button, Field, IconButton, Input } from '../ui';
import { ThemeMenuButton } from '../components/ThemeToggle';
import { LoginHero } from './login/LoginHero';
import { RegisterPanel } from './login/RegisterPanel';
import { ForgotPasswordPanel } from './login/ForgotPasswordPanel';
import {
  loadSavedPasswordReset,
  loadSavedRegistration,
} from './login/authRequestStorage';
import styles from './login/LoginPage.module.css';

type LoginMode =
  | { kind: 'login' }
  | { kind: 'register'; view?: 'form' | 'status' | 'lookup' }
  | { kind: 'forgot'; view?: 'form' | 'status' | 'lookup' };

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: me, isLoading, isError } = useMe();
  const next = authDestination(searchParams.get('next'));

  const [mode, setMode] = useState<LoginMode>({ kind: 'login' });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) return <RouteFallback />;

  if (me && !isError) {
    if (me.mustChangePassword) {
      return <Navigate to={authPath('/first-login', next)} replace />;
    }
    return <Navigate to={next} replace />;
  }

  const performLogin = async (loginUsername: string, loginPassword: string) => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await api.login({
        username: loginUsername.trim(),
        password: loginPassword,
        remember,
      });
      await queryClient.cancelQueries();
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0] });
      queryClient.setQueryData(ME_QUERY_KEY, res.user);
    } catch (err) {
      setMode({ kind: 'login' });
      setUsername(loginUsername);
      setPassword(loginPassword);
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(username, password);
  };

  const handlePrefillLogin = (nextUser: string, nextPassword: string) => {
    setUsername(nextUser);
    setPassword(nextPassword);
    setError(null);
    setMode({ kind: 'login' });
  };

  const savedRegistration = mode.kind === 'login' ? loadSavedRegistration() : null;
  const savedPasswordReset = mode.kind === 'login' ? loadSavedPasswordReset() : null;

  const PasswordIcon = showPassword ? EyeOff : Eye;

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.panel} data-mode={mode.kind}>
          <div className={styles.theme}>
            <ThemeMenuButton />
          </div>

          {mode.kind === 'login' && (
            <section className={styles.formArea} aria-labelledby="login-heading">
              <header className={styles.formHeading}>
                <h1 id="login-heading">Đăng nhập</h1>
                <p>Sử dụng tài khoản đã đăng ký hoặc do quản trị viên cấp.</p>
              </header>

              {savedRegistration && (
                <button
                  type="button"
                  className={styles.savedBanner}
                  onClick={() => setMode({ kind: 'register', view: 'status' })}
                >
                  <Clock size={15} strokeWidth={2} aria-hidden />
                  <span>
                    Yêu cầu đăng ký <strong>@{savedRegistration.username}</strong> — Xem trạng thái
                    / nhận mật khẩu
                  </span>
                </button>
              )}

              {savedPasswordReset && (
                <button
                  type="button"
                  className={styles.savedBanner}
                  onClick={() => setMode({ kind: 'forgot', view: 'status' })}
                >
                  <Clock size={15} strokeWidth={2} aria-hidden />
                  <span>
                    Yêu cầu cấp lại mật khẩu <strong>@{savedPasswordReset.username}</strong> — Kiểm
                    tra ngay
                  </span>
                </button>
              )}

              <form onSubmit={handleSubmit} className={styles.fields}>
                {error && (
                  <div className="ui-alert" data-variant="bad" role="alert">
                    <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                    <span>{error}</span>
                  </div>
                )}

                <Field htmlFor="login-username" label="Tên đăng nhập">
                  <Input
                    id="login-username"
                    type="text"
                    className={styles.input}
                    surface="card"
                    placeholder="Ví dụ: 25125053"
                    leading={<UserRound size={18} strokeWidth={1.7} />}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoFocus
                  />
                </Field>

                <Field htmlFor="login-password" label="Mật khẩu">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className={styles.input}
                    surface="card"
                    placeholder="Nhập mật khẩu"
                    leading={<LockKeyhole size={18} strokeWidth={1.7} />}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    trailing={
                      <IconButton
                        size="sm"
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        aria-controls="login-password"
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        <PasswordIcon size={17} strokeWidth={1.75} aria-hidden />
                      </IconButton>
                    }
                  />
                </Field>

                <div className={styles.rememberRow}>
                  <label className={styles.remember}>
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <span>Ghi nhớ đăng nhập 30 ngày</span>
                  </label>
                  <button
                    type="button"
                    className={styles.inlineLink}
                    onClick={() => {
                      setError(null);
                      setMode({ kind: 'forgot', view: 'form' });
                    }}
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className={styles.submit}
                  loading={submitting}
                >
                  Đăng nhập
                  <ArrowRight className={styles.submitArrow} size={18} aria-hidden />
                </Button>
              </form>

              <div className={styles.registerBar}>
                <span>Chưa có tài khoản?</span>
                <button
                  type="button"
                  className={styles.registerTrigger}
                  onClick={() => {
                    setError(null);
                    setMode({ kind: 'register', view: 'form' });
                  }}
                >
                  <UserPlus size={15} strokeWidth={2} aria-hidden />
                  <span>Đăng ký ngay</span>
                </button>
              </div>
            </section>
          )}

          {mode.kind === 'register' && (
            <RegisterPanel
              initialView={mode.view}
              onBackToLogin={() => setMode({ kind: 'login' })}
              onQuickLogin={performLogin}
              onPrefillLogin={handlePrefillLogin}
              loginBusy={submitting}
            />
          )}

          {mode.kind === 'forgot' && (
            <ForgotPasswordPanel
              initialView={mode.view}
              onBackToLogin={() => setMode({ kind: 'login' })}
              onQuickLogin={performLogin}
              onPrefillLogin={handlePrefillLogin}
              loginBusy={submitting}
            />
          )}

          <svg
            className={styles.cornerWave}
            viewBox="0 0 450 140"
            preserveAspectRatio="none"
            aria-hidden
          >
            <defs>
              <linearGradient id="login-panel-wave" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--login-wave-start)" />
                <stop offset="100%" stopColor="var(--login-wave-end)" />
              </linearGradient>
            </defs>
            <path d="M0 140C112 69 201 47 303 63S406 47 450 22V140Z" fill="url(#login-panel-wave)" />
            <path d="M109 140C181 137 233 104 292 57S395 3 450 0V140Z" fill="url(#login-panel-wave)" />
          </svg>
        </div>
        <LoginHero />
      </div>
    </main>
  );
}
