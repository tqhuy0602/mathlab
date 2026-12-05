import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Award, Crown, Play, RefreshCw } from 'lucide-react';
import type { AnalyticsSummary } from '@mlab/schemas';
import surfaceArt from '../assets/analytics/gaussian-surface.svg';
import heroArt from '../assets/analytics/hero-illustration.webp';
import { useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { PremiumGate } from '../components/PremiumGate';
import { Button, EmptyState, Skeleton } from '../ui';
import { AnalyticsDashboard } from './analytics/AnalyticsDashboard';
import styles from './analytics/AnalyticsPage.module.css';

function AnalyticsHero({
  overview,
  hasAccess,
}: {
  overview?: AnalyticsSummary['overview'];
  hasAccess: boolean;
}) {
  return (
    <header className={styles.hero}>
      <div className={`${styles.container} ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          <span className={styles.premiumBadge}>
            <Crown size={15} aria-hidden /> Premium · Advanced Learning Analytics
          </span>
          <h1>Báo cáo năng lực MATLAB cá nhân</h1>
          <p>
            {overview ? (
              <>
                Phân tích từ <strong>{overview.totalSubmissions}</strong> lượt nộp bài và{' '}
                <strong>{overview.totalExams}</strong> bài thi thử của bạn.
              </>
            ) : (
              'Theo dõi tiến độ từng chương và chọn bài luyện phù hợp.'
            )}
          </p>
        </div>
        <div className={styles.heroArt} aria-hidden>
          <img src={heroArt} alt="" width={860} height={383} fetchPriority="high" />
          <img className={styles.heroSurface} src={surfaceArt} alt="" width={268} height={162} />
        </div>
        {hasAccess && (
          <nav className={styles.heroActions} aria-label="Bắt đầu luyện tập">
            <Link className={styles.whiteButton} to="/exam">
              <Award size={18} aria-hidden /> Vào Thi thử
            </Link>
            <Link className={styles.primaryButton} to="/problems">
              <Play size={18} aria-hidden /> Luyện tập ngay
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

function LoadingDashboard() {
  return (
    <div role="status">
      <span className="sr-only">Đang tải dữ liệu phân tích</span>
      <div className={styles.kpis}>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} height={138} />
        ))}
      </div>
      <div className={styles.mainGrid}>
        <div className={styles.stack}>
          <Skeleton height={180} />
          <Skeleton height={330} />
        </div>
        <div className={styles.stack}>
          <Skeleton height={160} />
          <Skeleton height={120} />
          <Skeleton height={185} />
        </div>
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const { data: me } = useMe();
  const { hash } = useLocation();
  const isPremium = Boolean(me?.isPremium);
  const { data, isLoading, error, isFetching, refetch } = useQuery({
    queryKey: ['analytics', me?.id],
    queryFn: api.getAnalytics,
    enabled: isPremium,
    retry: (count, failure) =>
      count < 2 && (!(failure instanceof ApiClientError) || failure.status >= 500),
  });
  const accessDenied = error instanceof ApiClientError && error.code === 'PREMIUM_REQUIRED';
  const hasAccess = isPremium && !accessDenied;
  const overview = hasAccess ? data?.overview : undefined;

  useEffect(() => {
    if (!hasAccess || !data || !hash.startsWith('#analytics-')) return;
    const section = document.getElementById(hash.slice(1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }, [hasAccess, data, hash]);

  return (
    <AppShell shellClassName={styles.shell} mainClassName={styles.page}>
      <AnalyticsHero overview={overview} hasAccess={hasAccess} />
      <div className={`${styles.container} ${styles.content}`} aria-busy={hasAccess && isLoading}>
        {!hasAccess ? (
          <div className={styles.standalone}>
            <PremiumGate
              featureName="Advanced Learning Analytics"
              headline={
                accessDenied
                  ? 'Cần quyền Premium để mở lại báo cáo'
                  : 'Hiểu rõ điểm mạnh và chương cần ôn tập'
              }
              description={
                accessDenied
                  ? 'Quyền Premium hiện chưa hoạt động. Kiểm tra gói của bạn để tiếp tục xem Phân tích học tập.'
                  : 'Xem báo cáo theo từng chương, kết quả thi thử và bài luyện được gợi ý dựa trên tiến độ của bạn.'
              }
              bullets={[
                'Theo dõi mức sẵn sàng thi cuối kỳ và mức thành thạo từng chương',
                'Xem lịch sử thi thử và các lỗi MATLAB thường gặp',
                'Tìm bài luyện phù hợp với những nội dung cần củng cố',
              ]}
            />
          </div>
        ) : data ? (
          <>
            {error && (
              <div className={styles.refreshNotice} role="status">
                <span>Chưa cập nhật được báo cáo. Đang hiển thị dữ liệu lần tải gần nhất.</span>
                <Button size="sm" loading={isFetching} onClick={() => void refetch()}>
                  Tải lại
                </Button>
              </div>
            )}
            <AnalyticsDashboard data={data} />
          </>
        ) : isLoading ? (
          <LoadingDashboard />
        ) : (
          <div className={styles.standalone}>
            <EmptyState
              icon={<AlertTriangle size={26} aria-hidden />}
              title="Không thể tải dữ liệu phân tích"
              description={
                error instanceof ApiClientError
                  ? error.message
                  : 'Vui lòng thử tải lại sau giây lát.'
              }
              action={
                <Button
                  icon={<RefreshCw size={16} aria-hidden />}
                  loading={isFetching}
                  onClick={() => void refetch()}
                >
                  Thử lại
                </Button>
              }
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
