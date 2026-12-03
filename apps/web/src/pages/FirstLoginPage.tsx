import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, EyeOff, ShieldAlert, Terminal } from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { Button, IconButton } from '../components/Button';
import { toast } from '../components/ToastProvider';

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'var(--surface-3)' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) score++;
  score = Math.min(4, Math.max(1, score));

  if (score <= 1) return { score: 1, label: 'Yếu', color: 'var(--bad)' };
  if (score === 2) return { score: 2, label: 'Trung bình', color: 'var(--warn)' };
  if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'var(--link)' };
  return { score: 4, label: 'Mạnh', color: 'var(--ok)' };
}

export function FirstLoginPage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<'password' | 'profile'>('password');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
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
      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      toast({
        title: 'Đã cập nhật mật khẩu',
        description: 'Bạn có thể đặt thêm tên hiển thị và ngày thi.',
        variant: 'ok',
      });
      setStep('profile');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể đổi mật khẩu. Vui lòng thử lại.',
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
      navigate('/problems', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể lưu thông tin.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <span className="brand-mark" aria-hidden="true">
              <Terminal size={16} strokeWidth={2} />
            </span>
            <span>MATLAB Lab</span>
          </div>
          <p className="auth-subtitle">
            {step === 'password'
              ? 'Đổi mật khẩu lần đăng nhập đầu tiên'
              : 'Thiết lập nhanh tài khoản (tùy chọn)'}
          </p>
        </div>

        {step === 'password' ? (
          <form onSubmit={handlePasswordSubmit} className="auth-form">
            <div className="alert alert-info">
              <ShieldAlert size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Tài khoản của bạn đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để bắt đầu luyện tập.
              </span>
            </div>

            {error && (
              <div className="alert alert-bad" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="fl-old">
                Mật khẩu tạm hiện tại
              </label>
              <input
                id="fl-old"
                type="password"
                className="input"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="fl-new">
                Mật khẩu mới
              </label>
              <div className="input-wrap">
                <input
                  id="fl-new"
                  type={showNew ? 'text' : 'password'}
                  className="input input-with-trailing"
                  placeholder="Tối thiểu 8 ký tự"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <span className="input-trailing">
                  <IconButton
                    size="sm"
                    aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowNew((v) => !v)}
                  >
                    {showNew ? (
                      <EyeOff size={15} strokeWidth={1.75} />
                    ) : (
                      <Eye size={15} strokeWidth={1.75} />
                    )}
                  </IconButton>
                </span>
              </div>
              {newPassword && (
                <div>
                  <div className="strength-bar">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="strength-segment"
                        style={{
                          backgroundColor:
                            n <= strength.score ? strength.color : undefined,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    className="field-hint"
                    style={{ color: strength.color, marginTop: 4 }}
                  >
                    Độ mạnh: {strength.label}
                  </div>
                </div>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="fl-confirm">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="fl-confirm"
                type="password"
                className="input"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              style={{ width: '100%' }}
            >
              Đặt mật khẩu và tiếp tục
            </Button>
          </form>
        ) : (
          <form onSubmit={handleProfileSubmit} className="auth-form">
            <div className="alert alert-ok">
              <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Mật khẩu đã được cập nhật thành công.</span>
            </div>

            {error && (
              <div className="alert alert-bad" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="fl-name">
                Tên hiển thị
              </label>
              <input
                id="fl-name"
                type="text"
                className="input"
                placeholder="Ví dụ: Quốc Huy"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="fl-exam">
                Ngày thi cuối kỳ (tùy chọn)
              </label>
              <input
                id="fl-exam"
                type="date"
                className="input"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                variant="ghost"
                style={{ flex: 1 }}
                onClick={() => navigate('/problems', { replace: true })}
              >
                Bỏ qua
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                style={{ flex: 1 }}
              >
                Bắt đầu luyện tập
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
