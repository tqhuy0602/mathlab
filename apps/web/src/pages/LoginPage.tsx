import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Terminal } from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { Button, IconButton } from '../components/Button';
import { ThemeMenuButton } from '../components/ThemeToggle';

function sanitizeNext(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return '/problems';
  }
  if (next.startsWith('/login')) return '/problems';
  return next;
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me, isLoading } = useMe();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && me) {
    if (me.mustChangePassword) {
      return <Navigate to="/first-login" replace />;
    }
    return <Navigate to={sanitizeNext(searchParams.get('next'))} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await api.login({
        username: username.trim(),
        password,
        remember,
      });
      queryClient.setQueryData(ME_QUERY_KEY, res.user);
      if (res.mustChangePassword) {
        navigate('/first-login', { replace: true });
      } else {
        navigate(sanitizeNext(searchParams.get('next')), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ position: 'fixed', top: 16, right: 16 }}>
        <ThemeMenuButton />
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <span className="brand-mark" aria-hidden="true">
              <Terminal size={16} strokeWidth={2} />
            </span>
            <span>MATLAB Lab</span>
          </div>
          <p className="auth-subtitle">Luyện MATLAB ôn thi cuối kỳ</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <div className="alert alert-bad" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="login-username">
              Tên đăng nhập
            </label>
            <input
              id="login-username"
              type="text"
              className="input"
              placeholder="Ví dụ: 25125053"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="login-password">
              Mật khẩu
            </label>
            <div className="input-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="input input-with-trailing"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <span className="input-trailing">
                <IconButton
                  size="sm"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? (
                    <EyeOff size={15} strokeWidth={1.75} />
                  ) : (
                    <Eye size={15} strokeWidth={1.75} />
                  )}
                </IconButton>
              </span>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Ghi nhớ đăng nhập 30 ngày</span>
          </label>

          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            style={{ width: '100%' }}
          >
            Đăng nhập
          </Button>
        </form>

        <div className="auth-note">
          Chưa có tài khoản hoặc quên mật khẩu?
          <br />
          Liên hệ quản trị viên để được cấp lại.
        </div>
      </div>

      <div
        style={{
          marginTop: 20,
          fontSize: 12,
          color: 'var(--text-3)',
          textAlign: 'center',
        }}
      >
        Dự án học tập phi lợi nhuận, không liên kết với MathWorks.
      </div>
    </div>
  );
}
