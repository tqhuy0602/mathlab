import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { toast } from '../components/ToastProvider';
import { Badge, Button, Card, Field, Input } from '../ui';
import vietQrPremiumImg from '../assets/payment/vietqr-premium.jpg';
import premiumHeroArt from '../assets/premium/hero-illustration.webp';
import styles from './premium/PremiumPage.module.css';

const PILLARS = [
  {
    icon: Bot,
    title: 'AI Tutor chuyên sâu MATLAB',
    subtitle: 'Trợ giảng 24/7 ngay trong không gian viết code',
    points: [
      'Giải thích mô hình toán học và thuật toán từng bước cho mọi bài tập.',
      'Gợi ý hướng giải thông minh dựa trên đoạn code bạn đang viết — không trừ XP.',
      'Phân tích lỗi cú pháp, lỗi runtime, sai chiều ma trận & tiêu chí chưa đạt.',
      'Đề xuất tối ưu MATLAB code: vector hóa, cấp phát trước mảng & dùng hàm chuẩn.',
    ],
    ctaLabel: 'Mở Workspace thử AI Tutor',
    ctaTo: '/problems/tong-chan#ai-tutor',
  },
  {
    icon: Clock,
    title: 'Exam Simulation (Thi thử mô phỏng)',
    subtitle: 'Phòng thi thực hành sát đề thi cuối kỳ đại học',
    points: [
      '3 chế độ đề: Đề chuẩn (4 câu / 60 phút), Thi nhanh (2 câu / 30 phút), Nâng cao (75 phút).',
      'Đồng hồ đếm ngược đồng bộ theo máy chủ, tự động nộp bài khi hết giờ.',
      'Chạy thử code & đồ thị 2D/3D trực tiếp, tự động lưu nháp khi chuyển câu.',
      'Chấm điểm tự động thang 10 ngay sau khi nộp kèm bảng tiêu chí chi tiết.',
    ],
    ctaLabel: 'Vào phòng Thi thử',
    ctaTo: '/exam',
  },
  {
    icon: BarChart3,
    title: 'Advanced Learning Analytics',
    subtitle: 'Bản đồ năng lực & lộ trình luyện tập cá nhân hóa',
    points: [
      'Tính điểm Sẵn sàng thi cuối kỳ và tiến độ thành thạo theo từng chương (7 chủ đề).',
      'Tự động chỉ ra Điểm mạnh, Điểm yếu và nhóm lỗi MATLAB bạn hay mắc nhất.',
      'Biểu đồ tần suất luyện tập 14 ngày gần nhất và tỉ lệ giải đúng lần đầu.',
      'Đề xuất danh sách bài tập cá nhân hóa theo đúng lỗ hổng kiến thức của bạn.',
    ],
    ctaLabel: 'Xem bảng Phân tích',
    ctaTo: '/analytics',
  },
];

const COMPARISON_ROWS: Array<{ label: string; free: boolean | string; premium: boolean | string }> = [
  { label: 'Ngân hàng bài tập MATLAB & chấm tự động', free: '120 bài miễn phí', premium: 'Trọn bộ 140 bài (+20 bài Khó)' },
  { label: 'Trình chạy MATLAB trên trình duyệt + vẽ đồ thị 2D/3D', free: true, premium: true },
  { label: 'Gợi ý 3 cấp độ & lời giải mẫu chi tiết', free: true, premium: true },
  { label: 'AI Tutor: Giải thích, gợi ý, sửa lỗi & tối ưu code', free: false, premium: true },
  { label: 'Exam Simulation: Thi thử giới hạn thời gian & chấm tự động', free: false, premium: 'Không giới hạn' },
  { label: 'Advanced Learning Analytics & đề xuất bài tập cá nhân hóa', free: false, premium: 'Đầy đủ 7 chương' },
];

const ORDER_STATUS_META = {
  pending: { label: 'Chờ Admin xác nhận', variant: 'warn' as const },
  approved: { label: 'Đã kích hoạt', variant: 'ok' as const },
  rejected: { label: 'Đã từ chối', variant: 'bad' as const },
};

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Không giới hạn';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function PremiumPage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  const queryClient = useQueryClient();

  const [transferNote, setTransferNote] = useState('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMemo, setCopiedMemo] = useState(false);

  const checkoutRef = useRef<HTMLElement>(null);
  const prevPendingIdRef = useRef<string | null>(null);

  const isPremium = Boolean(me?.isPremium);
  const transferMemo = `MLAB PRO ${me?.username ?? 'tendangnhap'}`;

  const ordersQuery = useQuery({
    queryKey: ['premium-requests'],
    queryFn: () => api.listPremiumRequests(),
    refetchInterval: (query) => {
      const hasPending = query.state.data?.some((item) => item.status === 'pending');
      return hasPending ? 5000 : false;
    },
  });

  const orders = ordersQuery.data ?? [];
  const pendingOrder = orders.find((o) => o.status === 'pending') ?? null;
  const latestOrder = orders[0] ?? null;

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['premium-requests'] }),
      queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      queryClient.invalidateQueries({ queryKey: ['exams'] }),
      queryClient.invalidateQueries({ queryKey: ['problems'] }),
      queryClient.invalidateQueries({ queryKey: ['problem'] }),
    ]);
  };

  // Tự động nhận diện khi đơn pending chuyển sang approved
  useEffect(() => {
    const prevPendingId = prevPendingIdRef.current;
    if (pendingOrder) {
      prevPendingIdRef.current = pendingOrder.id;
      return;
    }
    if (prevPendingId) {
      const resolved = orders.find((o) => o.id === prevPendingId);
      if (resolved?.status === 'approved') {
        prevPendingIdRef.current = null;
        void refreshAll();
        toast({
          title: 'Gói Premium 1 tháng đã được kích hoạt!',
          description: resolved.activatedUntil
            ? `Hiệu lực đến ${formatDateTime(resolved.activatedUntil)} (tự động tắt sau đúng 1 tháng).`
            : 'Bạn đã mở khóa đầy đủ AI Tutor, Exam Simulation và Learning Analytics.',
          variant: 'ok',
        });
        if (next && /^\/(?:problems(?:\/[a-z0-9-]+)?|analytics|exam)(?:[?#][^\\]*)?$/.test(next)) {
          navigate(next, { replace: true });
        }
      } else if (resolved?.status === 'rejected') {
        prevPendingIdRef.current = null;
      }
    }
  }, [orders, pendingOrder, next, navigate]);

  // Tự động làm mới trạng thái ngay thời điểm hết hạn 1 tháng nếu người dùng đang mở trang
  useEffect(() => {
    if (!me?.isPremium || !me.premiumUntil) return;
    const msLeft = Date.parse(me.premiumUntil) - Date.now();
    if (!Number.isFinite(msLeft) || msLeft > 24 * 60 * 60 * 1000) return;
    const timer = window.setTimeout(() => {
      void refreshAll();
    }, Math.max(1000, msLeft + 500));
    return () => window.clearTimeout(timer);
  }, [me?.isPremium, me?.premiumUntil]);

  // Cuộn tới phần thanh toán khi truy cập /premium#checkout
  useEffect(() => {
    if (location.hash === '#checkout') {
      checkoutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const scrollToCheckout = () => {
    checkoutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(transferMemo);
      setCopiedMemo(true);
      window.setTimeout(() => setCopiedMemo(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!paymentConfirmed) {
      setError('Vui lòng đánh dấu xác nhận bạn đã chuyển 50.000đ qua mã QR trước khi gửi.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createPremiumRequest({
        transferNote: transferNote.trim() || undefined,
        paymentConfirmed: true,
      });
      prevPendingIdRef.current = created.id;
      setTransferNote('');
      setPaymentConfirmed(false);
      await queryClient.invalidateQueries({ queryKey: ['premium-requests'] });
      toast({
        title: 'Đã gửi xác nhận chuyển tiền!',
        description: `Mã yêu cầu ${created.referenceCode}. Admin sẽ kiểm tra và kích hoạt gói Premium 1 tháng cho bạn.`,
        variant: 'ok',
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể gửi xác nhận chuyển tiền. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell mainClassName={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <Badge variant="warn" className={styles.heroBadge}>
              <Crown size={14} strokeWidth={2} aria-hidden />
              MATLAB Lab Premium · 50.000đ / 1 tháng
            </Badge>
            <h1>Bứt phá điểm thực hành MATLAB với AI Tutor, Thi thử &amp; Phân tích thông minh</h1>
            <p className={styles.heroSub}>
              Mở khóa trọn bộ công cụ cao cấp với chỉ 50.000đ cho 1 tháng sử dụng. Hết đúng 1 tháng
              hệ thống sẽ tự động trở về gói miễn phí, không tự trừ tiền.
            </p>

            {isPremium ? (
              <div className={styles.activeBanner} role="status">
                <div className={styles.activeInfo}>
                  <ShieldCheck size={20} strokeWidth={2} aria-hidden />
                  <div>
                    <strong>Tài khoản của bạn đang dùng gói Premium</strong>
                    <span>
                      {me?.premiumUntil
                        ? `Hiệu lực đến ${formatDateTime(me.premiumUntil)} · Tự động tắt khi hết hạn 1 tháng`
                        : 'Đang hoạt động'}
                    </span>
                  </div>
                </div>
                <div className={styles.activeActions}>
                  <Button variant="primary" size="sm" onClick={() => navigate('/exam')}>
                    Vào Thi thử
                  </Button>
                  <Button size="sm" onClick={() => navigate('/analytics')}>
                    Xem Phân tích
                  </Button>
                  <Button variant="ghost" size="sm" onClick={scrollToCheckout}>
                    Gia hạn +1 tháng (50k)
                  </Button>
                </div>
              </div>
            ) : (
              <div className={styles.heroCtas}>
                <Button
                  variant="primary"
                  className={styles.goldButton}
                  icon={<QrCode size={16} strokeWidth={1.85} aria-hidden />}
                  onClick={scrollToCheckout}
                >
                  Mua gói Premium — 50.000đ / 1 tháng
                </Button>
                <span className={styles.demoHint}>
                  Chuyển khoản qua mã QR · Tự động kết thúc sau đúng 1 tháng.
                </span>
              </div>
            )}
          </div>
          <img
            className={styles.heroArt}
            src={premiumHeroArt}
            alt=""
            aria-hidden
            width={547}
            height={505}
            decoding="async"
          />
        </div>
      </section>

      <div className={styles.container}>
        <section
          id="checkout"
          ref={checkoutRef}
          aria-labelledby="premium-checkout-heading"
          className={styles.section}
        >
          <div className={styles.sectionHeader}>
            <h2 id="premium-checkout-heading">
              {isPremium
                ? 'Gia hạn gói Premium thêm 1 tháng'
                : 'Mua gói Premium — 50.000đ / 1 tháng'}
            </h2>
            <p>
              Quét mã QR chuyển khoản 50.000đ và bấm xác nhận. Ngay khi Admin xác nhận, gói Premium
              sẽ tự động bật và dùng trong đúng 1 tháng.
            </p>
          </div>

          <div className={styles.checkoutGrid}>
            <Card className={`${styles.planCard} ${styles.planPopular} ${styles.singlePlanCard}`}>
              <div className={styles.planTop}>
                <h3>Gói Premium 1 tháng</h3>
                <Badge variant="warn">50.000đ / tháng</Badge>
              </div>
              <div className={styles.planPriceRow}>
                <span className={styles.planPrice}>50.000đ</span>
                <span className={styles.planPeriod}>/ 1 tháng</span>
              </div>
              <p className={styles.planDesc}>
                Mở khóa toàn bộ tính năng cao cấp trong đúng 1 tháng kể từ thời điểm kích hoạt.
              </p>

              <ul className={styles.pillarList}>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>Trọn bộ 140 bài tập MATLAB (+20 bài nâng cao)</span>
                </li>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>AI Tutor giải thích, gợi ý, sửa lỗi &amp; tối ưu code 24/7</span>
                </li>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>Phòng Thi thử mô phỏng không giới hạn lượt thi</span>
                </li>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>Phân tích điểm mạnh/yếu &amp; lộ trình ôn thi cá nhân hóa</span>
                </li>
              </ul>

              <div className={styles.expiryNote}>
                <CalendarClock size={16} strokeWidth={1.9} aria-hidden />
                <span>
                  Hết <strong>đúng 1 tháng</strong> hệ thống sẽ tự động tắt Premium và chuyển về gói
                  Miễn phí.
                </span>
              </div>
            </Card>

            <Card className={styles.qrCheckoutCard}>
              <div className={styles.qrCheckoutHeader}>
                <QrCode size={18} strokeWidth={2} aria-hidden />
                <div>
                  <h3>Thanh toán chuyển khoản VietQR</h3>
                  <p>Napas 247 · Số tiền: 50.000đ</p>
                </div>
              </div>

              {pendingOrder ? (
                <div className={styles.pendingBox} role="status">
                  <div className={styles.pendingHeader}>
                    <Clock size={18} strokeWidth={2} aria-hidden />
                    <div>
                      <strong>Đã xác nhận chuyển 50.000đ · Đang chờ Admin duyệt</strong>
                      <p>
                        Trang này sẽ tự động cập nhật và mở khóa Premium ngay khi Admin xác nhận
                        giao dịch của bạn.
                      </p>
                    </div>
                  </div>
                  <dl className={styles.orderMeta}>
                    <div>
                      <dt>Mã yêu cầu</dt>
                      <dd className="font-mono">{pendingOrder.referenceCode}</dd>
                    </div>
                    <div>
                      <dt>Số tiền</dt>
                      <dd>50.000đ (1 tháng)</dd>
                    </div>
                    <div>
                      <dt>Nội dung CK</dt>
                      <dd className="font-mono">{transferMemo}</dd>
                    </div>
                    <div>
                      <dt>Thời gian xác nhận</dt>
                      <dd className="font-mono">
                        {formatDateTime(pendingOrder.paymentConfirmedAt)}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    type="button"
                    size="sm"
                    className={styles.checkoutButton}
                    loading={ordersQuery.isFetching}
                    icon={<RefreshCw size={14} strokeWidth={2} aria-hidden />}
                    onClick={() => void ordersQuery.refetch()}
                  >
                    Kiểm tra trạng thái ngay
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleConfirmPayment} className={styles.qrForm}>
                  {latestOrder?.status === 'rejected' && (
                    <div className="ui-alert" data-variant="bad" role="alert">
                      <XCircle size={16} strokeWidth={1.75} aria-hidden />
                      <span>
                        Yêu cầu gần nhất ({latestOrder.referenceCode}) bị từ chối:{' '}
                        {latestOrder.rejectReason || 'Chưa xác nhận được giao dịch 50.000đ.'}
                      </span>
                    </div>
                  )}

                  {error && (
                    <div className="ui-alert" data-variant="bad" role="alert">
                      <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className={styles.qrPanelRow}>
                    <div className={styles.qrImageFrame}>
                      <img
                        src={vietQrPremiumImg}
                        alt="Mã QR chuyển khoản Premium 50.000đ - NGUYEN TAN TRIEN"
                        className={styles.qrImage}
                      />
                    </div>
                    <div className={styles.qrInfoCol}>
                      <div className={styles.amountPill}>
                        <span>Số tiền cần chuyển</span>
                        <strong>50.000đ</strong>
                      </div>
                      <div className={styles.memoCard}>
                        <span className={styles.memoLabel}>Nội dung chuyển khoản</span>
                        <div className={styles.memoRow}>
                          <code className="font-mono">{transferMemo}</code>
                          <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => void handleCopyMemo()}
                          >
                            {copiedMemo ? (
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
                      <p className={styles.qrInstruction}>
                        Quét mã bằng ứng dụng ngân hàng, nhập đúng số tiền <strong>50.000đ</strong>{' '}
                        và nội dung chuyển khoản để Admin duyệt nhanh nhất.
                      </p>
                    </div>
                  </div>

                  <Field
                    htmlFor="premium-transfer-note"
                    label="Ghi chú chuyển khoản / SĐT liên hệ (tùy chọn)"
                  >
                    <Input
                      id="premium-transfer-note"
                      type="text"
                      surface="card"
                      placeholder="VD: Đã CK từ Techcombank hoặc SĐT/Zalo"
                      value={transferNote}
                      onChange={(e) => setTransferNote(e.target.value)}
                      maxLength={200}
                    />
                  </Field>

                  <label className={styles.confirmCheckbox}>
                    <input
                      type="checkbox"
                      checked={paymentConfirmed}
                      onChange={(e) => setPaymentConfirmed(e.target.checked)}
                    />
                    <span>
                      Tôi xác nhận <strong>đã chuyển 50.000đ</strong> qua mã QR trên và chờ Admin
                      duyệt kích hoạt gói Premium 1 tháng.
                    </span>
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    className={`${styles.goldButton} ${styles.checkoutButton}`}
                    loading={submitting}
                    disabled={!paymentConfirmed}
                    icon={<CheckCircle2 size={16} strokeWidth={1.9} aria-hidden />}
                  >
                    {isPremium
                      ? 'Xác nhận đã chuyển 50.000đ — Gia hạn +1 tháng'
                      : 'Xác nhận đã chuyển 50.000đ — Gửi duyệt Premium'}
                  </Button>
                </form>
              )}
            </Card>
          </div>

          {orders.length > 0 && (
            <Card padding="none" className={styles.compareCard}>
              <table className={styles.compareTable}>
                <thead>
                  <tr>
                    <th scope="col">Mã yêu cầu</th>
                    <th scope="col">Gói</th>
                    <th scope="col">Thời gian gửi</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    return (
                      <tr key={order.id}>
                        <td className="font-mono">{order.referenceCode}</td>
                        <td>50.000đ / {order.durationMonths} tháng</td>
                        <td className="font-mono">{formatDateTime(order.createdAt)}</td>
                        <td>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td>
                          {order.status === 'approved' && order.activatedUntil
                            ? `Hiệu lực đến ${formatDateTime(order.activatedUntil)}`
                            : order.status === 'rejected'
                              ? order.rejectReason || 'Đã từ chối'
                              : 'Đang chờ Admin kiểm tra chuyển khoản'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </section>

        <section aria-labelledby="premium-pillars-heading" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 id="premium-pillars-heading">3 tính năng đặc quyền của gói Premium</h2>
            <p>Thiết kế riêng cho quy trình học, sửa lỗi và ôn thi thực hành MATLAB.</p>
          </div>
          <div className={styles.pillarGrid}>
            {PILLARS.map(({ icon: Icon, title, subtitle, points, ctaLabel, ctaTo }) => (
              <Card key={title} className={styles.pillarCard}>
                <div className={styles.pillarIcon}>
                  <Icon size={22} strokeWidth={1.75} aria-hidden />
                </div>
                <h3>{title}</h3>
                <p className={styles.pillarSubtitle}>{subtitle}</p>
                <ul className={styles.pillarList}>
                  {points.map((pt) => (
                    <li key={pt}>
                      <Check size={14} strokeWidth={2.4} aria-hidden />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                {isPremium && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className={styles.pillarCta}
                    onClick={() => navigate(ctaTo)}
                  >
                    {ctaLabel}
                    <ArrowRight size={14} strokeWidth={1.8} aria-hidden />
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="premium-compare-heading" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 id="premium-compare-heading">So sánh Miễn phí vs Premium</h2>
          </div>
          <Card padding="none" className={styles.compareCard}>
            <table className={styles.compareTable}>
              <thead>
                <tr>
                  <th scope="col">Tính năng</th>
                  <th scope="col">Miễn phí</th>
                  <th scope="col" className={styles.proCol}>
                    Premium (50k/tháng)
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>
                      {row.free === true ? (
                        <Check size={16} className={styles.iconOk} aria-label="Có" />
                      ) : row.free === false ? (
                        <X size={16} className={styles.iconNo} aria-label="Không" />
                      ) : (
                        row.free
                      )}
                    </td>
                    <td className={styles.proCol}>
                      {row.premium === true ? (
                        <Check size={16} className={styles.iconOk} aria-label="Có" />
                      ) : (
                        <span className={styles.proValue}>{row.premium}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
