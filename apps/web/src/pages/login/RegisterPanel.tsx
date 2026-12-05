import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  GraduationCap,
  KeyRound,
  QrCode,
  RefreshCw,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react';
import { api, ApiClientError } from '../../lib/api';
import { Button, Field, Input } from '../../ui';
import vietQrImg from '../../assets/payment/vietqr.jpg';
import {
  loadSavedRegistration,
  saveRegistration,
  type SavedAuthRequest,
} from './authRequestStorage';
import styles from './LoginPage.module.css';

const SCHOOL_OPTIONS = [
  'ĐH Khoa học Tự nhiên - ĐHQG TP.HCM (HCMUS)',
  'ĐH Bách khoa - ĐHQG TP.HCM (HCMUT)',
  'ĐH Công nghệ Thông tin - ĐHQG TP.HCM (UIT)',
  'ĐH Bách khoa Hà Nội (HUST)',
  'ĐH Khoa học Tự nhiên - ĐHQG Hà Nội (HUS)',
  'ĐH Công nghệ - ĐHQG Hà Nội (UET)',
  'ĐH Sư phạm Kỹ thuật TP.HCM (HCMUTE)',
  'ĐH Tôn Đức Thắng (TDTU)',
  'ĐH Cần Thơ (CTU)',
  'ĐH Bách khoa Đà Nẵng (DUT)',
  'ĐH FPT',
  'Đã đi làm',
  'Học sinh THPT / Tự học',
  '__OTHER__',
] as const;

interface RegisterPanelProps {
  initialView?: 'form' | 'status' | 'lookup';
  onBackToLogin: () => void;
  onQuickLogin: (username: string, password: string) => Promise<void>;
  onPrefillLogin: (username: string, password: string) => void;
  loginBusy: boolean;
}

export function RegisterPanel({
  initialView,
  onBackToLogin,
  onQuickLogin,
  onPrefillLogin,
  loginBusy,
}: RegisterPanelProps) {
  const [saved, setSaved] = useState<SavedAuthRequest | null>(() => loadSavedRegistration());
  const [view, setView] = useState<'form' | 'status' | 'lookup'>(() => {
    if (initialView === 'status' && loadSavedRegistration()) return 'status';
    if (initialView === 'lookup') return 'lookup';
    return 'form';
  });

  // Registration form fields
  const [fullName, setFullName] = useState('');
  const [schoolChoice, setSchoolChoice] = useState<string>(SCHOOL_OPTIONS[0]);
  const [customSchool, setCustomSchool] = useState('');
  const [username, setUsername] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lookup form fields
  const [lookupUsername, setLookupUsername] = useState('');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  // Copy states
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

  const transferMemo = `MLAB ${username.trim().toLowerCase() || 'tendangnhap'}`;

  const statusQuery = useQuery({
    queryKey: ['register-status', saved?.username, saved?.claimCode],
    queryFn: () =>
      api.checkRegisterStatus({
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
      saveRegistration(null);
    }
  }, [statusQuery.data?.passwordClaimed]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const resolvedSchool = schoolChoice === '__OTHER__' ? customSchool.trim() : schoolChoice;
    if (fullName.trim().length < 2) {
      setError('Vui lòng nhập họ và tên (ít nhất 2 ký tự).');
      return;
    }
    if (resolvedSchool.length < 2) {
      setError('Vui lòng chọn hoặc nhập tên trường / đơn vị công tác.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim())) {
      setError('Tên đăng nhập cần từ 3–64 ký tự, chỉ gồm chữ không dấu, số và . _ -');
      return;
    }
    if (!paymentConfirmed) {
      setError('Vui lòng đánh dấu xác nhận bạn đã chuyển tiền qua mã QR trước khi gửi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.register({
        fullName: fullName.trim(),
        school: resolvedSchool,
        username: username.trim().toLowerCase(),
        transferNote: transferNote.trim() || undefined,
        paymentConfirmed: true,
      });
      const nextSaved: SavedAuthRequest = {
        username: res.username,
        claimCode: res.claimCode,
        referenceCode: res.referenceCode,
      };
      saveRegistration(nextSaved);
      setSaved(nextSaved);
      setView('status');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể gửi đăng ký. Vui lòng thử lại.',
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
      const res = await api.checkRegisterStatus({
        username: lookupUsername.trim().toLowerCase(),
        claimCode: lookupCode.trim(),
      });
      const nextSaved: SavedAuthRequest = {
        username: res.username,
        claimCode: lookupCode.trim().toUpperCase(),
        referenceCode: res.referenceCode,
      };
      saveRegistration(nextSaved);
      setSaved(nextSaved);
      setView('status');
    } catch (err) {
      setLookupError(
        err instanceof ApiClientError
          ? err.message
          : 'Không tìm thấy yêu cầu đăng ký. Vui lòng thử lại.',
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
    <section className={styles.formArea} aria-labelledby="register-heading">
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
            Tra cứu đăng ký
          </button>
        )}
      </div>

      {view === 'form' && (
        <>
          <header className={styles.subHeading}>
            <h1 id="register-heading">Đăng ký tài khoản</h1>
            <p>
              Điền thông tin, quét mã QR chuyển khoản và bấm xác nhận. Quản trị viên sẽ duyệt và
              trả về mật khẩu để bạn đăng nhập.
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
                Bạn đã gửi đăng ký <strong>@{saved.username}</strong> ({saved.referenceCode}) — Xem
                trạng thái
              </span>
            </button>
          )}

          <form onSubmit={handleRegisterSubmit} className={styles.compactFields}>
            {error && (
              <div className="ui-alert" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <Field htmlFor="reg-fullname" label="Họ và tên">
              <Input
                id="reg-fullname"
                type="text"
                className={styles.input}
                surface="card"
                placeholder="Ví dụ: Nguyễn Văn An"
                leading={<UserRound size={17} strokeWidth={1.7} />}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
                required
                autoFocus
              />
            </Field>

            <Field htmlFor="reg-school" label="Trường / Đơn vị">
              <div className={styles.selectWrap}>
                <GraduationCap className={styles.selectLeading} size={17} strokeWidth={1.7} aria-hidden />
                <select
                  id="reg-school"
                  className={styles.selectInput}
                  value={schoolChoice}
                  onChange={(e) => setSchoolChoice(e.target.value)}
                >
                  {SCHOOL_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === '__OTHER__' ? 'Trường / Đơn vị khác (tự nhập)...' : opt}
                    </option>
                  ))}
                </select>
                <ChevronDown className={styles.selectTrailing} size={16} strokeWidth={2} aria-hidden />
              </div>
            </Field>

            {schoolChoice === '__OTHER__' && (
              <Field htmlFor="reg-school-other" label="Nhập tên trường / nơi làm việc">
                <Input
                  id="reg-school-other"
                  type="text"
                  className={styles.input}
                  surface="card"
                  placeholder="Ví dụ: ĐH Kinh tế TP.HCM hoặc Công ty ABC"
                  leading={<GraduationCap size={17} strokeWidth={1.7} />}
                  value={customSchool}
                  onChange={(e) => setCustomSchool(e.target.value)}
                  maxLength={120}
                  required
                />
              </Field>
            )}

            <Field htmlFor="reg-username" label="Tên đăng nhập mong muốn">
              <Input
                id="reg-username"
                type="text"
                className={styles.input}
                surface="card"
                placeholder="Ví dụ: 25125053 hoặc nguyenvana"
                leading={<AtSign size={17} strokeWidth={1.7} />}
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={64}
                required
              />
            </Field>

            <div className={styles.qrCard}>
              <div className={styles.qrHeader}>
                <QrCode size={16} strokeWidth={2} aria-hidden />
                <span>Mã QR chuyển tiền (VietQR · Napas 247)</span>
              </div>
              <div className={styles.qrBody}>
                <a
                  href={vietQrImg}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.qrImageWrap}
                  aria-label="Mở ảnh mã QR 30.000 đồng trong tab mới"
                >
                  <img
                    src={vietQrImg}
                    alt="Mã QR chuyển khoản VietQR Napas 247, 30.000 đồng"
                    width={780}
                    height={1013}
                    className={styles.qrImage}
                  />
                </a>
                <div className={styles.qrMeta}>
                  <p className={styles.qrGuide}>
                    Quét mã để chuyển <strong>30.000 đồng</strong> và nhập nội dung bên dưới để
                    quản trị viên đối chiếu. Bấm vào ảnh để mở mã ở kích thước đầy đủ.
                  </p>
                  <div className={styles.memoBox}>
                    <span className={styles.memoLabel}>Nội dung CK</span>
                    <div className={styles.memoRow}>
                      <code className="font-mono">{transferMemo}</code>
                      <button
                        type="button"
                        className={styles.copyMiniBtn}
                        onClick={() => void copyText('memo', transferMemo)}
                        aria-label="Sao chép nội dung chuyển khoản"
                      >
                        {copiedField === 'memo' ? (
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
                </div>
              </div>
            </div>

            <Field htmlFor="reg-note" label="Ghi chú chuyển khoản / SĐT liên hệ (tùy chọn)">
              <Input
                id="reg-note"
                type="text"
                className={styles.inputPlain}
                surface="card"
                placeholder="VD: Đã CK từ Techcombank hoặc SĐT/Zalo"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                maxLength={200}
              />
            </Field>

            <label className={styles.confirmTransfer}>
              <input
                type="checkbox"
                checked={paymentConfirmed}
                onChange={(e) => setPaymentConfirmed(e.target.checked)}
              />
              <span>
                Tôi xác nhận <strong>đã chuyển tiền</strong> qua mã QR trên và chờ quản trị viên
                duyệt cấp mật khẩu.
              </span>
            </label>

            <Button
              type="submit"
              variant="primary"
              className={styles.submit}
              loading={submitting}
              disabled={!paymentConfirmed}
            >
              Xác nhận đã chuyển tiền &amp; Đăng ký
              <ArrowRight className={styles.submitArrow} size={18} aria-hidden />
            </Button>
          </form>
        </>
      )}

      {view === 'lookup' && (
        <>
          <header className={styles.subHeading}>
            <h1 id="register-heading">Tra cứu đăng ký</h1>
            <p>
              Nhập tên đăng nhập và mã tra cứu bạn nhận được sau khi xác nhận chuyển tiền để xem
              trạng thái duyệt hoặc nhận mật khẩu.
            </p>
          </header>

          <form onSubmit={handleLookupSubmit} className={styles.fields}>
            {lookupError && (
              <div className="ui-alert" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>{lookupError}</span>
              </div>
            )}

            <Field htmlFor="reg-lookup-user" label="Tên đăng nhập">
              <Input
                id="reg-lookup-user"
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

            <Field htmlFor="reg-lookup-code" label="Mã tra cứu">
              <Input
                id="reg-lookup-code"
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

            <button
              type="button"
              className={styles.demoBtn}
              onClick={() => setView('form')}
            >
              Chưa đăng ký? Điền form đăng ký mới
            </button>
          </form>
        </>
      )}

      {view === 'status' && saved && (
        <>
          <header className={styles.subHeading}>
            <h1 id="register-heading">Trạng thái đăng ký</h1>
            <p>Hệ thống tự động cập nhật khi quản trị viên xác nhận giao dịch chuyển khoản.</p>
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
                  <strong>Đã xác nhận chuyển tiền · Đang chờ Admin duyệt</strong>
                  <p>
                    Ngay sau khi quản trị viên xác nhận đã nhận tiền, mật khẩu đăng nhập sẽ tự động
                    hiển thị tại màn hình này.
                  </p>
                </div>
              </div>
            )}

            {statusQuery.data?.status === 'approved' && (
              <div className={styles.statusBanner} data-tone="approved" role="status">
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden />
                <div>
                  <strong>Admin đã xác nhận chuyển khoản!</strong>
                  <p>
                    {statusQuery.data.issuedPassword
                      ? 'Tài khoản của bạn đã sẵn sàng. Hãy dùng mật khẩu bên dưới để đăng nhập.'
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
                  <strong>Yêu cầu đăng ký bị từ chối</strong>
                  <p>
                    {statusQuery.data.rejectReason ||
                      'Chưa xác nhận được giao dịch chuyển khoản. Vui lòng kiểm tra lại.'}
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
                  <span className={styles.credentialLabel}>Mật khẩu đăng nhập</span>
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
              {statusQuery.data?.fullName && (
                <div>
                  <dt>Họ và tên</dt>
                  <dd>{statusQuery.data.fullName}</dd>
                </div>
              )}
              {statusQuery.data?.school && (
                <div>
                  <dt>Trường / Đơn vị</dt>
                  <dd>{statusQuery.data.school}</dd>
                </div>
              )}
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
                {statusQuery.data?.status === 'rejected'
                  ? 'Gửi lại yêu cầu đăng ký mới'
                  : 'Đăng ký tài khoản khác'}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
