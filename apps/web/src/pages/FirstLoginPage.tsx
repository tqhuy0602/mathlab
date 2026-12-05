import { useMemo, useState, type ComponentProps } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { authDestination } from '../lib/authNavigation';
import { api, ApiClientError } from '../lib/api';
import { ME_QUERY_KEY, useLogout, useMe } from '../hooks/useAuth';
import { BrandMark, Button, Field, IconButton, Input } from '../ui';
import { ThemeMenuButton } from '../components/ThemeToggle';
import { toast } from '../components/ToastProvider';

function PasswordInput({
  id,
  ...props
}: Omit<ComponentProps<typeof Input>, 'type' | 'trailing'> & { id: string }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Input
      {...props}
      id={id}
      type={visible ? 'text' : 'password'}
      surface="card"
      trailing={
        <IconButton
          size="sm"
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-controls={id}
          onClick={() => setVisible((showing) => !showing)}
        >
          <Icon size={15} strokeWidth={1.75} aria-hidden />
        </IconButton>
      }
    />
  );
}

function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) score++;
  score = Math.min(4, Math.max(1, score));

  if (score <= 1) return { score: 1, label: 'Yếu' };
  if (score === 2) return { score: 2, label: 'Trung bình' };
  if (score === 3) return { score: 3, label: 'Khá mạnh' };
  return { score: 4, label: 'Mạnh' };
}

export function FirstLoginPage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = authDestination(searchParams.get('next'));
  const logout = useLogout();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<'password' | 'profile'>('password');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [displayName, setDisplayName] = useState(me?.displayName ?? '');
  const [examDate, setExamDate] = useState(me?.examDate ?? '');

  const strength = useMemo(() => passwordStrength(newPassword), [newPassword]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Mật khẩu mới cần có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword === oldPassword) {
      setError('Mật khẩu mới phải khác mật khẩu tạm.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu chưa khớp.');
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword({ oldPassword, newPassword });
      await queryClient.cancelQueries({ queryKey: ME_QUERY_KEY, exact: true });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('profile');
      queryClient.setQueryData<NonNullable<typeof me>>(ME_QUERY_KEY, (current) =>
        current ? { ...current, mustChangePassword: false } : current,
      );
      toast({
        title: 'Đã cập nhật mật khẩu',
        description: 'Bạn có thể đặt thêm tên hiển thị và ngày thi.',
        variant: 'ok',
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Không thể đổi mật khẩu. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const updated = await api.patchMe({
        displayName: displayName.trim() || null,
        examDate: examDate || null,
      });
      queryClient.setQueryData(ME_QUERY_KEY, updated);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể lưu thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const isPasswordStep = step === 'password';

  // A ME refetch can observe the updated password before the submit handler advances the flow.
  if (isPasswordStep && !submitting && me && !me.mustChangePassword) {
    return <Navigate to={next} replace />;
  }

  return (
    <main className="auth-layout first-login-layout surface-grid">
      <div className="auth-theme">
        <ThemeMenuButton />
      </div>
      <div className="first-login-content">
        <BrandMark variant="wordmark" aria-label="MATLAB Lab" />
        <section className="auth-panel first-login-panel" aria-labelledby="first-login-heading">
          <ol className="auth-steps" aria-label="Các bước thiết lập tài khoản">
            <li aria-current={isPasswordStep ? 'step' : undefined} data-complete={!isPasswordStep}>
              <span className="auth-step-number" aria-hidden>
                {isPasswordStep ? '1' : <Check size={12} strokeWidth={2} />}
              </span>
              Đổi mật khẩu
              {!isPasswordStep && <span className="sr-only"> (đã hoàn thành)</span>}
            </li>
            <li aria-current={!isPasswordStep ? 'step' : undefined}>
              <span className="auth-step-number" aria-hidden>
                2
              </span>
              Hồ sơ
            </li>
          </ol>
          <header className="auth-heading">
            <h1 id="first-login-heading">
              {isPasswordStep
                ? 'Đổi mật khẩu lần đăng nhập đầu tiên'
                : 'Thiết lập nhanh tài khoản (tùy chọn)'}
            </h1>
          </header>

          {isPasswordStep ? (
            <form onSubmit={handlePasswordSubmit} className="auth-fields">
              <div className="ui-alert">
                <ShieldAlert size={16} strokeWidth={1.75} aria-hidden />
                <span>
                  Tài khoản của bạn đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để bắt đầu luyện
                  tập.
                </span>
              </div>
              {error && <FirstLoginError message={error} />}

              <Field htmlFor="fl-old" label="Mật khẩu tạm hiện tại">
                <PasswordInput
                  id="fl-old"
                  autoComplete="current-password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                  autoFocus
                />
              </Field>

              <div className="auth-password-strength">
                <Field htmlFor="fl-new" label="Mật khẩu mới">
                  <PasswordInput
                    id="fl-new"
                    autoComplete="new-password"
                    placeholder="Tối thiểu 8 ký tự"
                    minLength={8}
                    maxLength={256}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    aria-describedby={newPassword ? 'fl-strength-label' : undefined}
                    required
                  />
                </Field>
                {newPassword && (
                  <div className="auth-strength" data-score={strength.score}>
                    <div className="strength-bar" aria-hidden>
                      {[1, 2, 3, 4].map((n) => (
                        <span key={n} data-filled={n <= strength.score} />
                      ))}
                    </div>
                    <div id="fl-strength-label">Độ mạnh: {strength.label}</div>
                  </div>
                )}
              </div>

              <Field htmlFor="fl-confirm" label="Xác nhận mật khẩu mới">
                <Input
                  id="fl-confirm"
                  type="password"
                  surface="card"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </Field>

              <Button type="submit" variant="primary" loading={submitting}>
                Đặt mật khẩu và tiếp tục
              </Button>
              <Button variant="ghost" loading={logout.isPending} disabled={submitting} onClick={() => logout.mutate()}>
                Đăng xuất
              </Button>
            </form>
          ) : (
            <form onSubmit={handleProfileSubmit} className="auth-fields">
              <div className="ui-alert" data-variant="ok" role="status">
                <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden />
                <span>Mật khẩu đã được cập nhật thành công.</span>
              </div>
              {error && <FirstLoginError message={error} />}

              <Field htmlFor="fl-name" label="Tên hiển thị">
                <Input
                  id="fl-name"
                  type="text"
                  surface="card"
                  placeholder="Ví dụ: Quốc Huy"
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoFocus
                />
              </Field>

              <Field htmlFor="fl-exam" label="Ngày thi cuối kỳ (tùy chọn)">
                <Input
                  id="fl-exam"
                  type="date"
                  surface="card"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
              </Field>

              <div className="auth-actions">
                <Button
                  variant="ghost"
                  disabled={submitting}
                  onClick={() => navigate(next, { replace: true })}
                >
                  Bỏ qua
                </Button>
                <Button type="submit" variant="primary" loading={submitting}>
                  Bắt đầu luyện tập
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function FirstLoginError({ message }: { message: string }) {
  return (
    <div className="ui-alert" data-variant="bad" role="alert">
      <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
      <span>{message}</span>
    </div>
  );
}
