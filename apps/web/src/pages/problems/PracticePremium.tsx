import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  ChevronRight,
  Crown,
  LockKeyhole,
  Route,
  Sparkles,
  Trophy,
} from 'lucide-react';
import crownArt from '../../assets/illustrations/premium-crown.svg';
import { focusDialogContent } from '../../features/workspace/dialogFocus';
import { Button, Dialog } from '../../ui';
import styles from './ProblemsPage.module.css';

const FEATURES = [
  {
    title: 'AI Tutor',
    detail: 'Hỏi đáp, nhận gợi ý và phân tích mã MATLAB từng bước.',
    Icon: Sparkles,
    color: 'violet',
  },
  {
    title: 'Bài tập nâng cao',
    detail: 'Mở thêm bài MATLAB chuyên sâu để luyện các dạng đề khó.',
    Icon: BookOpen,
    color: 'blue',
  },
  {
    title: 'Thi thử mô phỏng',
    detail: 'Làm đề có giới hạn thời gian và nhận điểm chấm tự động.',
    Icon: Trophy,
    color: 'gold',
  },
  {
    title: 'Phân tích học tập nâng cao',
    detail: 'Xem điểm yếu, tiến độ theo chương và bài luyện được đề xuất.',
    Icon: BarChart3,
    color: 'violet',
  },
] as const;

export interface UpgradeRequest {
  to: string;
  problemTitle?: string;
}

type OpenUpgrade = (request: UpgradeRequest, invoker: HTMLElement) => void;

export function PracticeTeaser({
  isPremium,
  onUpgrade,
  returnTo,
}: {
  isPremium: boolean;
  onUpgrade: OpenUpgrade;
  returnTo: string;
}) {
  const content = (
    <>
      <span className={styles.teaserCopy}>
        <strong>
          <Crown size={21} aria-hidden /> {isPremium ? 'Quyền lợi của bạn' : 'Premium'}
        </strong>
        <span>
          {isPremium
            ? 'Xem lại các tính năng đã mở khóa và quản lý gói của bạn.'
            : 'Luyện bài nâng cao cùng AI Tutor, Thi thử và Phân tích học tập.'}
        </span>
      </span>
      <img src={crownArt} width={134} height={108} alt="" />
      <span className={styles.teaserArrow}>
        <ArrowRight size={17} aria-hidden />
      </span>
    </>
  );
  return isPremium ? (
    <Link to="/premium" className={styles.teaser}>
      {content}
    </Link>
  ) : (
    <button
      type="button"
      className={styles.teaser}
      onClick={(event) => onUpgrade({ to: returnTo }, event.currentTarget)}
    >
      {content}
    </button>
  );
}

export function PracticeBenefits({
  isPremium,
  onUpgrade,
  returnTo,
}: {
  isPremium: boolean;
  onUpgrade: OpenUpgrade;
  returnTo: string;
}) {
  return (
    <section className={styles.premiumCard} aria-labelledby="practice-benefits-title">
      <header>
        <h2 id="practice-benefits-title">
          <Crown size={24} aria-hidden /> {isPremium ? 'Quyền lợi của bạn' : 'Đặc quyền Premium'}
        </h2>
        <p>
          {isPremium
            ? 'Các tính năng Premium đã sẵn sàng cho tài khoản của bạn.'
            : 'Bổ sung công cụ ôn thi và hỗ trợ giải bài MATLAB.'}
        </p>
      </header>
      <div className={styles.premiumBody}>
        <ul>
          {FEATURES.map(({ title, detail, Icon, color }) => (
            <li key={title}>
              <span className={styles.featureIcon} data-tone={color}>
                <Icon size={23} aria-hidden />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ul>
        {isPremium ? (
          <Link to="/premium" className={styles.premiumButton}>
            <Crown size={18} aria-hidden /> Quản lý gói Premium <ArrowRight size={17} aria-hidden />
          </Link>
        ) : (
          <button
            type="button"
            className={styles.premiumButton}
            onClick={(event) => onUpgrade({ to: returnTo }, event.currentTarget)}
          >
            <Crown size={18} aria-hidden /> Nâng cấp Premium ngay{' '}
            <ArrowRight size={17} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}

export function PracticeShortcuts({
  isPremium,
  onUpgrade,
  tutorPath,
}: {
  isPremium: boolean;
  onUpgrade: OpenUpgrade;
  tutorPath?: string;
}) {
  const items = [
    {
      title: 'Phân tích điểm yếu',
      detail: 'Xác định chương cần ôn tập thêm',
      to: '/analytics#analytics-weaknesses',
      Icon: BarChart3,
    },
    {
      title: 'Lộ trình cá nhân hóa',
      detail: 'Xem các bài luyện được đề xuất',
      to: '/analytics#analytics-recommendations',
      Icon: Route,
    },
    ...(tutorPath
      ? [{ title: 'AI Tutor', detail: 'Hỏi đáp và nhận gợi ý theo bài', to: tutorPath, Icon: Bot }]
      : []),
  ];
  return (
    <nav className={styles.shortcuts} aria-label="Công cụ học tập Premium">
      {items.map(({ title, detail, Icon, to }) => {
        const content = (
          <>
            <span className={styles.featureIcon} data-tone="violet">
              <Icon size={21} aria-hidden />
            </span>
            <span className={styles.shortcutCopy}>
              <strong>{title}</strong>
              {!isPremium && (
                <span className={styles.premiumPill}>
                  <LockKeyhole size={10} aria-hidden /> Premium
                </span>
              )}
              <small>{detail}</small>
            </span>
            <ChevronRight size={16} aria-hidden />
          </>
        );
        return isPremium ? (
          <Link key={title} to={to} className={styles.shortcut}>
            {content}
          </Link>
        ) : (
          <button
            key={title}
            type="button"
            className={styles.shortcut}
            onClick={(event) => onUpgrade({ to }, event.currentTarget)}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}

export function PracticeUpgradeDialog({
  request,
  onClose,
  restoreFocus,
}: {
  request: UpgradeRequest | null;
  onClose: () => void;
  restoreFocus: () => boolean;
}) {
  const next = request ? `/premium?${new URLSearchParams({ next: request.to })}` : '/premium';
  return (
    <Dialog.Root
      open={Boolean(request)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content
        className={styles.upgradeDialog}
        title={request?.problemTitle ? 'Bài tập dành cho Premium' : 'Khám phá Premium'}
        description={
          request?.problemTitle
            ? `“${request.problemTitle}” sẽ mở sau khi tài khoản được kích hoạt Premium.`
            : 'Mở khóa công cụ luyện tập và ôn thi MATLAB cho tài khoản của bạn.'
        }
        onOpenAutoFocus={focusDialogContent}
        onCloseAutoFocus={(event) => {
          if (restoreFocus()) event.preventDefault();
        }}
      >
        <ul className={styles.upgradeFeatures}>
          {FEATURES.map(({ title, Icon }) => (
            <li key={title}>
              <Icon size={17} aria-hidden /> {title}
            </li>
          ))}
        </ul>
        <Dialog.Footer>
          <Dialog.Close asChild>
            <Button>Để sau</Button>
          </Dialog.Close>
          <Link to={next} className={styles.premiumButton}>
            Xem gói Premium <ArrowRight size={16} aria-hidden />
          </Link>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
