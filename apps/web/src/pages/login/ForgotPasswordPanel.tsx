import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  RefreshCw,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react';
import { api, ApiClientError } from '../../lib/api';
import { Button, Field, Input } from '../../ui';
import {
  loadSavedPasswordReset,
  savePasswordReset,
  type SavedAuthRequest,
} from './authRequestStorage';
import styles from './LoginPage.module.css';

interface ForgotPasswordPanelProps {
  initialView?: 'form' | 'status' | 'lookup';
  onBackToLogin: () => void;
  onQuickLogin: (username: string, password: string) => Promise<void>;
  onPrefillLogin: (username: string, password: string) => void;
  loginBusy: boolean;
}

export function ForgotPasswordPanel({
  initialView,
  onBackToLogin,
  onQuickLogin,
  onPrefillLogin,
  loginBusy,
}: ForgotPasswordPanelProps) {
  const [saved, setSaved] = useState<SavedAuthRequest | null>(() => loadSavedPasswordReset());
  const [view, setView] = useState<'form' | 'status' | 'lookup'>(() => {
    if (initialView === 'status' && loadSavedPasswordReset()) return 'status';
    if (initialView === 'lookup') return 'lookup';
    return 'form';
  });

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lookupUsername, setLookupUsername] = useState('');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((cur) => (cur === key ? null : cur));
      }, 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const statusQuery = useQuery({
    queryKey: ['forgot-password-status', saved?.username, saved?.claimCode],
    queryFn: () =>
      api.checkForgotPasswordStatus({
        username: saved!.username,
        claimCode: saved!.claimCode,
      }),
    enabled: view === 'status' && Boolean(saved),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 5000 : false),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (statusQuery.data?.passwordClaimed) {
      savePasswordReset(null);
    }
  }, [statusQuery.data?.passwordClaimed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim()) {
      setError('Vui lòng nhập tên đăng nhập.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.forgotPassword({
        username: username.trim().toLowerCase(),
        fullName: fullName.trim() || undefined,
        note: note.trim() || undefined,
      });
      const nextSaved: SavedAuthRequest = {
        username: res.username,
        claimCode: res.claimCode,
        referenceCode: res.referenceCode,
      };
      savePasswordReset(nextSaved);
      setSaved(nextSaved);
      setView('status');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể gửi yêu cầu cấp lại mật khẩu. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookingUp(true);
    try {
      const res = await api.checkForgotPasswordStatus({
        username: lookupUsername.trim().toLowerCase(),
        claimCode: lookupCode.trim(),
      });
      const nextSaved: SavedAuthRequest = {
        username: res.username,
        claimCode: lookupCode.trim().toUpperCase(),
        referenceCode: res.referenceCode,
      };
      savePasswordReset(nextSaved);
      setSaved(nextSaved);
      setView('status');
    } catch (err) {
      setLookupError(
        err instanceof ApiClientError
          ? err.message
          : 'Không tìm thấy yêu cầu cấp lại mật khẩu.',
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleStartNew = () => {
    setError(null);
    setView('form');
  };

  return (
    <section className={styles.formArea} aria-labelledby="forgot-heading">
      <div className={styles.subTopBar}>
        <button type="button" className={styles.backLink} onClick={onBackToLogin}>
          <ArrowLeft size={16} strokeWidth={2} aria-hidden />
          <span>Quay lại đăng nhập</span>
        </button>
        {view !== 'lookup' && (
          <button
            type="button"
            className={styles.inlineLink}
            onClick={() => {
              setLookupError(null);
              setView('lookup');
            }}
          >
            Tra cứu yêu cầu
          </button>
        )}
      </div>

      {view === 'form' && (
        <>
          <header className={styles.subHeading}>
            <h1 id="forgot-heading">Quên mật khẩu</h1>
            <p>
              Gửi yêu cầu để quản trị viên xác minh và cấp lại mật khẩu tạm mới cho tài khoản của
              bạn.
            </p>
          </header>

          {saved && (
            <button
              type="button"
              className={styles.savedBanner}
              onClick={() => setView('status')}
            >
              <Clock size={15} strokeWidth={2} aria-hidden />
              <span>
                Bạn có yêu cầu cấp lại mật khẩu <strong>@{saved.username}</strong> (
                {saved.referenceCode}) — Xem trạng thái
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

            <Field htmlFor="fp-username" label="Tên đăng nhập">
              <Input
                id="fp-username"
                type="text"
                className={styles.input}
                surface="card"
                placeholder="Ví dụ: 25125053"
                leading={<UserRound size={17} strokeWidth={1.7} />}
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </Field>

            <Field htmlFor="fp-fullname" label="Họ và tên (giúp Admin đối chiếu)">
              <Input
                id="fp-fullname"
                type="text"
                className={styles.inputPlain}
                surface="card"
                placeholder="Ví dụ: Nguyễn Văn An"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
              />
            </Field>

            <Field htmlFor="fp-note" label="Thông tin liên hệ / Ghi chú (tùy chọn)">
              <Input
                id="fp-note"
                type="text"
                className={styles.inputPlain}
                surface="card"
                placeholder="VD: Trường/lớp hoặc SĐT/Zalo"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
              />
            </Field>

            <Button type="submit" variant="primary" className={styles.submit} loading={submitting}>
              Gửi yêu cầu cấp lại mật khẩu
              <ArrowRight className={styles.submitArrow} size={18} aria-hidden />
            </Button>
          </form>
        </>
      )}

      {view === 'lookup' && (
        <>
          <header className={styles.subHeading}>
            <h1 id="forgot-heading">Tra cứu cấp lại mật khẩu</h1>
            <p>Nhập tên đăng nhập và mã tra cứu để kiểm tra mật khẩu mới từ quản trị viên.</p>
          </header>

          <form onSubmit={handleLookupSubmit} className={styles.fields}>
            {lookupError && (
              <div className="ui-alert" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>{lookupError}</span>
              </div>
            )}

            <Field htmlFor="fp-lookup-user" label="Tên đăng nhập">
              <Input
                id="fp-lookup-user"
                type="text"
                className={styles.input}
                surface="card"
                placeholder="Ví dụ: 25125053"
                leading={<UserRound size={17} strokeWidth={1.7} />}
                autoCapitalize="none"
                spellCheck={false}
                value={lookupUsername}
                onChange={(e) => setLookupUsername(e.target.value)}
                required
                autoFocus
              />
            </Field>

            <Field htmlFor="fp-lookup-code" label="Mã tra cứu">
              <Input
                id="fp-lookup-code"
                type="text"
                className={styles.input}
                surface="card"
                placeholder="Ví dụ: XK7M-9P2R-4T8N"
                leading={<KeyRound size={17} strokeWidth={1.7} />}
                autoCapitalize="characters"
                spellCheck={false}
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                required
              />
            </Field>

            <Button type="submit" variant="primary" className={styles.submit} loading={lookingUp}>
              Kiểm tra trạng thái
              <Search className={styles.submitArrow} size={17} aria-hidden />
            </Button>

            <button type="button" className={styles.demoBtn} onClick={() => setView('form')}>
              Gửi yêu cầu quên mật khẩu mới
            </button>
          </form>
        </>
      )}

      {view === 'status' && saved && (
        <>
          <header className={styles.subHeading}>
            <h1 id="forgot-heading">Trạng thái cấp lại mật khẩu</h1>
            <p>Mật khẩu mới sẽ tự động hiển thị ngay khi quản trị viên duyệt yêu cầu.</p>
          </header>

          <div className={styles.statusStack}>
            {statusQuery.isPending && <p role="status">Đang kiểm tra trạng thái…</p>}
            {statusQuery.isError && (
              <div className="ui-alert" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>
                  {statusQuery.error instanceof ApiClientError
                    ? statusQuery.error.message
                    : 'Không thể kiểm tra trạng thái. Vui lòng thử lại.'}
                </span>
              </div>
            )}

            {statusQuery.data?.status === 'pending' && (
              <div className={styles.statusBanner} data-tone="pending" role="status">
                <Clock size={18} strokeWidth={2} aria-hidden />
                <div>
                  <strong>Đang chờ quản trị viên xác minh</strong>
                  <p>
                    Yêu cầu đã được gửi tới Admin. Khi được duyệt, mật khẩu tạm mới sẽ hiển thị
                    ngay tại đây.
                  </p>
                </div>
              </div>
            )}

            {statusQuery.data?.status === 'approved' && (
              <div className={styles.statusBanner} data-tone="approved" role="status">
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden />
                <div>
                  <strong>Đã cấp lại mật khẩu thành công!</strong>
                  <p>
                    {statusQuery.data.issuedPassword
                      ? 'Hãy dùng mật khẩu tạm bên dưới để đăng nhập và đặt mật khẩu mới.'
                      : statusQuery.data.passwordClaimed
                        ? 'Mật khẩu tạm đã được sử dụng hoặc thay thế.'
                        : 'Mật khẩu tạm hiện không còn hiệu lực. Nếu cần cấp lại, hãy liên hệ quản trị viên.'}
                  </p>
                </div>
              </div>
            )}

            {statusQuery.data?.status === 'rejected' && (
              <div className={styles.statusBanner} data-tone="rejected" role="alert">
                <XCircle size={18} strokeWidth={2} aria-hidden />
                <div>
                  <strong>Yêu cầu bị từ chối</strong>
                  <p>
                    {statusQuery.data.rejectReason ||
                      'Không thể xác minh thông tin tài khoản. Vui lòng liên hệ quản trị viên.'}
                  </p>
                </div>
              </div>
            )}

            {statusQuery.data?.status === 'approved' && statusQuery.data.issuedPassword && (
              <div className={styles.credentialCard}>
                <div className={styles.credentialRow}>
                  <span className={styles.credentialLabel}>Tên đăng nhập</span>
                  <code className="font-mono">{statusQuery.data.username}</code>
                </div>
                <div className={styles.credentialRow}>
                  <span className={styles.credentialLabel}>Mật khẩu tạm mới</span>
                  <div className={styles.credentialSecret}>
                    <code className="font-mono">{statusQuery.data.issuedPassword}</code>
                    <button
                      type="button"
                      className={styles.copyMiniBtn}
                      onClick={() => void copyText('pw', statusQuery.data!.issuedPassword!)}
                    >
                      {copiedField === 'pw' ? (
                        <>
                          <Check size={13} strokeWidth={2.2} aria-hidden />
                          <span>Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} strokeWidth={2} aria-hidden />
                          <span>Chép</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className={styles.credentialActions}>
                  <Button
                    type="button"
                    variant="primary"
                    className={styles.submit}
                    loading={loginBusy}
                    onClick={() =>
                      void onQuickLogin(statusQuery.data!.username, statusQuery.data!.issuedPassword!)
                    }
                  >
                    Đăng nhập ngay
                    <ArrowRight className={styles.submitArrow} size={18} aria-hidden />
                  </Button>
                  <button
                    type="button"
                    className={styles.demoBtn}
                    onClick={() =>
                      onPrefillLogin(statusQuery.data!.username, statusQuery.data!.issuedPassword!)
                    }
                  >
                    Điền sẵn vào form đăng nhập
                  </button>
                </div>
              </div>
            )}

            <dl className={styles.summaryCard}>
              <div>
                <dt>Mã yêu cầu</dt>
                <dd className="font-mono">{statusQuery.data?.referenceCode ?? saved.referenceCode}</dd>
              </div>
              <div>
                <dt>Tên đăng nhập</dt>
                <dd className="font-mono">{statusQuery.data?.username ?? saved.username}</dd>
              </div>
              <div>
                <dt>Mã tra cứu (lưu lại nếu đổi thiết bị)</dt>
                <dd className={styles.claimRow}>
                  <code className="font-mono">{saved.claimCode}</code>
                  <button
                    type="button"
                    className={styles.copyMiniBtn}
                    onClick={() => void copyText('claim', saved.claimCode)}
                  >
                    {copiedField === 'claim' ? (
                      <>
                        <Check size={13} strokeWidth={2.2} aria-hidden />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} strokeWidth={2} aria-hidden />
                        <span>Chép</span>
                      </>
                    )}
                  </button>
                </dd>
              </div>
            </dl>

            <div className={styles.statusActions}>
              {(statusQuery.data?.status === 'pending' || statusQuery.isError) && (
                <button
                  type="button"
                  className={styles.demoBtn}
                  disabled={statusQuery.isFetching}
                  onClick={() => void statusQuery.refetch()}
                >
                  <RefreshCw
                    size={15}
                    className={statusQuery.isFetching ? styles.spin : undefined}
                    aria-hidden
                  />
                  <span>
                    {statusQuery.isFetching ? 'Đang kiểm tra...' : 'Kiểm tra lại ngay'}
                  </span>
                </button>
              )}
              <button type="button" className={styles.inlineLink} onClick={handleStartNew}>
                Gửi yêu cầu khác
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
