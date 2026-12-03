import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { BrandMark, Button, Field, IconButton, Illustration, Input } from '../ui';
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

  const PasswordIcon = showPassword ? EyeOff : Eye;

  return (
    <main className="auth-layout login-layout surface-grid">
      <div className="auth-theme">
        <ThemeMenuButton />
      </div>

      <section className="login-specimen" aria-labelledby="login-specimen-title">
        <div className="login-specimen-content">
          <BrandMark variant="wordmark" aria-label="MATLAB Lab" />
          <h2 id="login-specimen-title">Luyện MATLAB ôn thi cuối kỳ</h2>
          <Illustration name="login-hero" className="login-hero" aria-hidden />
          <div className="login-specimen-details">
            <h3>Môi trường thực hành</h3>
            <ul>
              <li>Chạy lệnh MATLAB và xem đồ thị trực tiếp trên trình duyệt</li>
              <li>Chấm bài tự động theo từng tiêu chí và điểm thành phần</li>
              <li>Gợi ý 3 nấc theo tiến độ và lời giải mẫu chi tiết</li>
            </ul>
          </div>
        </div>
        <p className="auth-disclaimer login-specimen-footer">
          Dự án học tập phi lợi nhuận, không liên kết với MathWorks.
        </p>
      </section>

      <div className="login-form-area">
        <section className="auth-panel login-panel" aria-labelledby="login-heading">
          <header className="auth-heading">
            <h1 id="login-heading">Đăng nhập</h1>
            <p>Sử dụng tài khoản do giảng viên hoặc quản trị viên cấp.</p>
          </header>

          <form onSubmit={handleSubmit} className="auth-fields">
            {error && (
              <div className="ui-alert alert alert-bad" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <Field htmlFor="login-username" label="Tên đăng nhập">
              <Input
                id="login-username"
                type="text"
                className="font-mono"
                surface="card"
                placeholder="Ví dụ: 25125053"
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
                surface="card"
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
                    <PasswordIcon size={15} strokeWidth={1.75} aria-hidden />
                  </IconButton>
                }
              />
            </Field>

            <label className="auth-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Ghi nhớ đăng nhập 30 ngày</span>
            </label>

            <Button type="submit" variant="primary" loading={submitting}>
              Đăng nhập
            </Button>
          </form>

          <p className="auth-note">
            Chưa có tài khoản hoặc quên mật khẩu? Liên hệ quản trị viên để được cấp lại.
          </p>
        </section>
        <p className="auth-disclaimer login-mobile-footer">
          Dự án học tập phi lợi nhuận, không liên kết với MathWorks.
        </p>
      </div>
    </main>
  );
}
