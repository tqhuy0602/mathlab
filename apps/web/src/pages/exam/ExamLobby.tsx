import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Box,
  Check,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Crown,
  FunctionSquare,
  Grid3X3,
  Layers,
  LayoutGrid,
  Lightbulb,
  Play,
  Repeat2,
  Sigma,
  Target,
  TrendingUp,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  EXAM_MAX_SCORE,
  EXAM_MODE_CONFIG,
  TOPICS,
  TOPIC_LABELS,
  type ExamHistoryItem,
  type ExamMode,
  type ExamSessionDetail,
  type Topic,
} from '@mlab/schemas';
import heroArt from '../../assets/exam/hero-illustration.webp';
import studyArt from '../../assets/exam/study-tips.webp';
import emptyHistoryArt from '../../assets/exam/empty-history.svg';
import { AppShell } from '../../components/AppShell';
import { PremiumGate } from '../../components/PremiumGate';
import { focusDialogContent } from '../../features/workspace/dialogFocus';
import { api, ApiClientError } from '../../lib/api';
import { Badge, Button, Dialog, Skeleton } from '../../ui';
import styles from './ExamLobby.module.css';

const MODES = ['standard', 'quick', 'hard'] as const;

const MODE_PRESENTATION: Record<
  ExamMode,
  {
    title: string;
    tag: string;
    description: string;
    icon: LucideIcon;
  }
> = {
  standard: {
    title: 'Đề chuẩn cuối kỳ',
    tag: 'Phổ biến',
    description: 'Cấu trúc chuẩn 1 câu Dễ, 2 câu Vừa và 1 câu Khó trải đều nhiều chương.',
    icon: ClipboardList,
  },
  quick: {
    title: 'Thi thử nhanh',
    tag: '30 phút',
    description: 'Luyện phản xạ khi không có nhiều thời gian, phù hợp ôn mỗi ngày.',
    icon: Zap,
  },
  hard: {
    title: 'Thử thách nâng cao',
    tag: 'Khó',
    description: 'Tập trung 2 câu Vừa và 2 câu Khó dành cho mục tiêu 9–10 điểm cuối kỳ.',
    icon: BarChart3,
  },
};

const CHAPTER_ICONS: Record<Topic, LucideIcon> = {
  basic: Layers,
  matrix: Grid3X3,
  loop: Repeat2,
  func: FunctionSquare,
  plot2d: TrendingUp,
  plot3d: Box,
  symbolic: Sigma,
};

const BENEFITS = [
  { icon: Target, title: 'Đề thi theo chuẩn', description: 'Đa dạng mức độ, bám sát chương' },
  { icon: Zap, title: 'Chấm điểm tự động', description: 'Nhận kết quả sau khi nộp bài' },
  { icon: BarChart3, title: 'Phân tích chi tiết', description: 'Xem điểm mạnh và chương cần ôn' },
];

const STUDY_TIPS = [
  'Làm đề theo cấu trúc đề thi thật.',
  'Xem phân tích sau mỗi lần thi để bổ sung kiến thức còn yếu.',
  'Ôn lại các dạng bài có tỉ lệ sai cao.',
];

const historyDate = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

const resumeTime = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});

const HISTORY_PREVIEW = 3;

function goToSection(id: string) {
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  });
}

function Hero({ isPremium }: { isPremium: boolean }) {
  return (
    <header className={styles.hero}>
      <div className={styles.heroCopy}>
        <span className={styles.premium}>
          <Crown size={16} aria-hidden /> Premium · Exam Simulation
        </span>
        <h1>Phòng thi thử MATLAB</h1>
        <p>
          Mô phỏng đề thi thực hành, chấm điểm tự động và phân tích chi tiết để nâng cao kỹ năng
          MATLAB.
        </p>
        <div className={styles.heroActions}>
          <button
            type="button"
            className={styles.heroPrimary}
            onClick={() => goToSection(isPremium ? 'exam-modes-title' : 'exam-premium-title')}
          >
            {isPremium ? <Play size={18} aria-hidden /> : <Crown size={18} aria-hidden />}
            {isPremium ? 'Bắt đầu thi ngay' : 'Mở khóa Thi thử'}
          </button>
          {isPremium && (
            <button
              type="button"
              className={styles.heroSecondary}
              onClick={() => goToSection('exam-history-title')}
            >
              <Clock size={18} aria-hidden /> Xem lịch sử thi
            </button>
          )}
        </div>
      </div>
      <img
        className={styles.heroArt}
        src={heroArt}
        alt=""
        width={840}
        height={517}
        fetchPriority="high"
      />
      <ul className={styles.benefits}>
        {BENEFITS.map(({ icon: Icon, title, description }) => (
          <li key={title}>
            <span className={styles.benefitIcon}>
              <Icon size={27} strokeWidth={2.25} aria-hidden />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
          </li>
        ))}
      </ul>
    </header>
  );
}

interface HistoryProps {
  history?: ExamHistoryItem[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

function ExamHistory({ history, loading, failed, onRetry }: HistoryProps) {
  const [showAll, setShowAll] = useState(false);
  const entries = history ?? [];
  return (
    <section className={styles.historyPanel} aria-labelledby="exam-history-title">
      <div className={styles.panelHeader}>
        <h2 id="exam-history-title" tabIndex={-1}>
          <ClipboardList size={21} aria-hidden /> Lịch sử thi thử
        </h2>
        {entries.length > HISTORY_PREVIEW && !failed && (
          <button
            type="button"
            className={styles.textButton}
            aria-expanded={showAll}
            aria-controls="exam-history-table"
            onClick={() => setShowAll((open) => !open)}
          >
            {showAll ? 'Thu gọn' : 'Xem tất cả'} <ArrowRight size={15} aria-hidden />
          </button>
        )}
      </div>
      {loading ? (
        <div className={styles.historyPlaceholder} role="status" aria-label="Đang tải lịch sử thi">
          <Skeleton height={28} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </div>
      ) : failed ? (
        <div className={styles.historyPlaceholder} role="alert">
          <p>Không thể tải lịch sử thi thử.</p>
          <Button size="sm" onClick={onRetry}>
            Thử lại
          </Button>
        </div>
      ) : entries.length ? (
        <div
          id="exam-history-table"
          className={styles.historyScroll}
          role="region"
          aria-label="Bảng lịch sử thi"
          tabIndex={0}
        >
          <table className={styles.historyTable}>
            <thead>
              <tr>
                <th scope="col">Đề thi</th>
                <th scope="col">Ngày thi</th>
                <th scope="col">Điểm</th>
                <th scope="col">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {(showAll ? entries : entries.slice(0, HISTORY_PREVIEW)).map((exam) => {
                const mode = MODE_PRESENTATION[exam.mode];
                const Icon = mode.icon;
                const score = exam.totalScore;
                const rating = getExamRating(score === null ? 0 : (score / exam.maxScore) * 10);
                return (
                  <tr key={exam.id}>
                    <th scope="row">
                      <Link to={`/exam/${exam.id}`} className={styles.historyLink}>
                        <span className={styles.modeIcon} data-mode={exam.mode}>
                          <Icon size={17} aria-hidden />
                        </span>
                        {mode.title}
                        <span className="sr-only">
                          {' '}
                          ngày {historyDate.format(new Date(exam.startedAt))}
                        </span>
                      </Link>
                    </th>
                    <td>{historyDate.format(new Date(exam.startedAt))}</td>
                    <td>
                      {score === null ? (
                        '—'
                      ) : (
                        <>
                          <strong>{score}</strong> / {exam.maxScore}
                        </>
                      )}
                    </td>
                    <td>
                      {exam.status === 'in_progress' ? (
                        <Link className={styles.textButton} to={`/exam/${exam.id}`}>
                          Tiếp tục
                        </Link>
                      ) : (
                        <Badge variant={rating.variant}>{rating.label}</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.emptyHistory}>
          <img src={emptyHistoryArt} width={160} height={125} alt="" loading="lazy" />
          <div>
            <h3>Bạn chưa có lượt thi thử nào</h3>
            <p>Hoàn thành đề thi đầu tiên để theo dõi điểm số và sự tiến bộ của bạn.</p>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => goToSection('exam-modes-title')}
            >
              Chọn đề thi <ArrowRight size={15} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function getExamRating(score: number): {
  label: string;
  variant: 'ok' | 'brand' | 'warn' | 'bad';
} {
  if (score >= 8.5) return { label: 'Xuất sắc', variant: 'ok' };
  if (score >= 7) return { label: 'Khá giỏi', variant: 'brand' };
  if (score >= 5) return { label: 'Đạt yêu cầu', variant: 'warn' };
  return { label: 'Cần ôn thêm', variant: 'bad' };
}

function ExamSummary({ mode, className }: { mode: ExamMode; className?: string }) {
  const { durationMinutes, levelTargets } = EXAM_MODE_CONFIG[mode];
  const items = [
    { label: 'Thời gian', value: `${durationMinutes} phút` },
    { label: 'Tổng điểm', value: `${EXAM_MAX_SCORE} điểm` },
    { label: 'Số câu', value: levelTargets.length },
  ];
  return (
    <dl className={`${styles.summary} ${className ?? ''}`} aria-live="polite" aria-atomic="true">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface ExamLobbyProps extends HistoryProps {
  isPremium: boolean;
  onStart: (detail: ExamSessionDetail) => void;
}

export function ExamLobby({
  isPremium,
  history,
  loading,
  failed,
  onRetry,
  onStart,
}: ExamLobbyProps) {
  const [mode, setMode] = useState<ExamMode>('standard');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const startLock = useRef(false);
  const inProgress = history?.find(
    (exam) => exam.status === 'in_progress' && Date.parse(exam.endsAt) > Date.now(),
  );

  const toggleTopic = (topic: Topic) => {
    setTopics((current) => {
      const next = current.includes(topic)
        ? current.filter((value) => value !== topic)
        : [...current, topic];
      return next.length === TOPICS.length ? [] : next;
    });
  };

  const startExam = async () => {
    if (startLock.current || !isPremium) return;
    startLock.current = true;
    setStarting(true);
    setError('');
    try {
      const detail = await api.startExam({ mode, topics: topics.length ? topics : undefined });
      setConfirmOpen(false);
      onStart(detail);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Không thể bắt đầu bài thi. Hãy thử lại.',
      );
    } finally {
      startLock.current = false;
      setStarting(false);
    }
  };

  return (
    <AppShell shellClassName={styles.shell} mainClassName={styles.container}>
      <Hero isPremium={isPremium} />
      {!isPremium ? (
        <section id="exam-premium-title" className={styles.content} tabIndex={-1}>
          <PremiumGate
            featureName="Exam Simulation"
            headline="Luyện bản lĩnh phòng thi với Exam Simulation"
            description="Thi thử thực hành MATLAB với thời gian giới hạn, tự lưu bản nháp và chấm tự động."
            bullets={[
              'Ba cấu trúc đề cho các mục tiêu ôn tập khác nhau',
              'Chọn chương ôn tập và chạy thử mã MATLAB ngay trong phòng thi',
              'Xem điểm và tiêu chí chấm chi tiết sau khi nộp',
            ]}
          />
        </section>
      ) : (
        <div className={styles.content}>
          {inProgress && (
            <aside className={styles.resume}>
              <Clock size={20} aria-hidden />
              <div>
                <strong>{inProgress.title}</strong>
                <span>Hết giờ lúc {resumeTime.format(new Date(inProgress.endsAt))}</span>
              </div>
              <Link to={`/exam/${inProgress.id}`}>
                Tiếp tục làm bài <ArrowRight size={16} aria-hidden />
              </Link>
            </aside>
          )}
          <section className={styles.section} aria-labelledby="exam-modes-title">
            <fieldset className={styles.fieldset} disabled={starting}>
              <legend id="exam-modes-title" tabIndex={-1}>
                <span className={styles.step} aria-hidden>
                  1
                </span>{' '}
                Chọn cấu trúc đề thi
              </legend>
              <div className={styles.modeGrid}>
                {MODES.map((item) => {
                  const { title, description, tag, icon: Icon } = MODE_PRESENTATION[item];
                  const { durationMinutes, levelTargets } = EXAM_MODE_CONFIG[item];
                  return (
                    <label
                      key={item}
                      className={styles.modeCard}
                      data-selected={mode === item}
                      data-mode={item}
                    >
                      <input
                        type="radio"
                        name="exam-mode"
                        value={item}
                        checked={mode === item}
                        onChange={() => setMode(item)}
                        aria-labelledby={`exam-mode-${item}`}
                        aria-describedby={`exam-mode-${item}-description`}
                      />
                      <span className={styles.modeIcon} data-mode={item}>
                        <Icon size={29} strokeWidth={2} aria-hidden />
                      </span>
                      <span className={styles.modeText}>
                        <span className={styles.modeHeading}>
                          <strong id={`exam-mode-${item}`}>{title}</strong>
                          <span className={styles.modeTag}>{tag}</span>
                        </span>
                        <span className={styles.modeMeta}>
                          {levelTargets.length} câu · {EXAM_MAX_SCORE / levelTargets.length} điểm
                          mỗi câu · {durationMinutes} phút
                        </span>
                        <span
                          id={`exam-mode-${item}-description`}
                          className={styles.modeDescription}
                        >
                          {description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </section>

          <section className={styles.section} aria-labelledby="exam-topics-title">
            <h2 id="exam-topics-title">
              <span className={styles.step} aria-hidden>
                2
              </span>{' '}
              Phạm vi chương ôn tập <small>(tùy chọn)</small>
            </h2>
            <div className={styles.chapterList} role="group" aria-label="Chương ôn tập">
              <button
                type="button"
                className={styles.chapterChip}
                aria-pressed={!topics.length}
                disabled={starting}
                onClick={() => setTopics([])}
              >
                <LayoutGrid size={19} aria-hidden /> Tất cả chương{' '}
                {!topics.length && <Check size={15} aria-hidden />}
              </button>
              {TOPICS.map((topic) => {
                const Icon = CHAPTER_ICONS[topic];
                const selected = topics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    className={styles.chapterChip}
                    data-topic={topic}
                    aria-pressed={selected}
                    disabled={starting}
                    onClick={() => toggleTopic(topic)}
                  >
                    <Icon size={19} aria-hidden /> {TOPIC_LABELS[topic]}{' '}
                    {selected && <Check size={15} aria-hidden />}
                  </button>
                );
              })}
            </div>
            <Dialog.Root
              open={confirmOpen}
              onOpenChange={(open) => {
                if (startLock.current) return;
                setConfirmOpen(open);
                setError('');
              }}
            >
              <div className={styles.actionRow}>
                <Dialog.Trigger asChild>
                  <button type="button" className={styles.startButton} disabled={starting}>
                    <Play size={19} fill="currentColor" aria-hidden /> Bắt đầu thi ngay
                  </button>
                </Dialog.Trigger>
                <ExamSummary mode={mode} />
              </div>
              <Dialog.Content
                className={styles.confirmDialog}
                title={
                  <>
                    <ClipboardCheck className={styles.dialogIcon} size={28} aria-hidden /> Sẵn sàng
                    làm bài?
                  </>
                }
                description="Đồng hồ bắt đầu sau khi bạn xác nhận và máy chủ tạo đề."
                onOpenAutoFocus={focusDialogContent}
                onEscapeKeyDown={(event) => {
                  if (startLock.current) event.preventDefault();
                }}
                onPointerDownOutside={(event) => {
                  if (startLock.current) event.preventDefault();
                }}
              >
                <p className={styles.dialogMode}>
                  <strong>{MODE_PRESENTATION[mode].title}</strong>
                </p>
                <ExamSummary mode={mode} className={styles.dialogSummary} />
                <p className={styles.dialogTopics}>
                  <strong>Chương ôn tập</strong>{' '}
                  {topics.length
                    ? topics.map((topic) => TOPIC_LABELS[topic]).join(', ')
                    : 'Tất cả chương'}
                </p>
                {inProgress && (
                  <p className={styles.dialogError} role="status">
                    Bạn đang có bài thi <strong>{inProgress.title}</strong> chưa nộp (hết giờ lúc{' '}
                    {resumeTime.format(new Date(inProgress.endsAt))}). Tạo đề mới sẽ mở thêm một
                    phiên thi riêng.
                  </p>
                )}
                {error && (
                  <p className={styles.dialogError} role="alert">
                    {error}
                  </p>
                )}
                <Dialog.Footer>
                  <Dialog.Close asChild>
                    <Button disabled={starting}>Quay lại</Button>
                  </Dialog.Close>
                  <Button
                    className={styles.confirmButton}
                    variant="primary"
                    loading={starting}
                    onClick={() => void startExam()}
                  >
                    {error ? 'Thử lại' : 'Bắt đầu làm bài'}
                  </Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
          </section>

          <div className={styles.bottomGrid}>
            <ExamHistory history={history} loading={loading} failed={failed} onRetry={onRetry} />
            <aside className={styles.tips} aria-labelledby="exam-tips-title">
              <h2 id="exam-tips-title">
                <Lightbulb size={23} aria-hidden /> Mẹo ôn thi hiệu quả
              </h2>
              <ul>
                {STUDY_TIPS.map((tip) => (
                  <li key={tip}>
                    <CircleCheck size={18} aria-hidden />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <img src={studyArt} width={400} height={366} alt="" loading="lazy" />
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
