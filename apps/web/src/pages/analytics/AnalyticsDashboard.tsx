import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Box,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Code2,
  Flame,
  FunctionSquare,
  Grid3X3,
  Info,
  Layers,
  Repeat2,
  ShieldAlert,
  Sigma,
  Sparkles,
  Star,
  Target,
  Timer,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import {
  TOPIC_LABELS,
  type AnalyticsSummary,
  type Topic,
  type TopicAnalyticsItem,
} from '@mlab/schemas';
import examEmpty from '../../assets/analytics/exam-empty.svg';
import { Badge, Card, DifficultyBadge } from '../../ui';
import styles from './AnalyticsPage.module.css';

const TOPIC_ICONS: Record<Topic, LucideIcon> = {
  basic: Sigma,
  matrix: Grid3X3,
  loop: Repeat2,
  func: FunctionSquare,
  plot2d: TrendingUp,
  plot3d: Box,
  symbolic: Sigma,
};

const STATUS: Record<TopicAnalyticsItem['status'], string> = {
  strong: 'Điểm mạnh',
  developing: 'Đang tiến bộ',
  weak: 'Cần củng cố',
  unstarted: 'Chưa luyện',
};

const PRIORITY = { high: 'Ưu tiên cao', medium: 'Củng cố', stretch: 'Thử thách' };
const dateLabel = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

function percent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function percentLabel(value: number | null): string {
  return value === null ? '—' : `${percent(value)}%`;
}

function Progress({ value, label }: { value: number; label: string }) {
  const safe = percent(value);
  return (
    <div
      className={styles.progress}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
    >
      <span style={{ width: `${safe}%` }} />
    </div>
  );
}

function PanelHeader({
  icon: Icon,
  title,
  subtitle,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  tone?: 'amber';
}) {
  return (
    <header className={styles.panelHeader} data-tone={tone}>
      <Icon size={22} strokeWidth={2} aria-hidden />
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </header>
  );
}

function Kpi({
  icon: Icon,
  title,
  value,
  note,
  help,
  tone,
  children,
}: {
  icon: LucideIcon;
  title: string;
  value: ReactNode;
  note: ReactNode;
  help: string;
  tone?: 'purple' | 'green';
  children?: ReactNode;
}) {
  const helpId = useId();
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <Card className={styles.kpi} as="article">
      <span className={styles.kpiIcon} data-tone={tone}>
        <Icon size={25} strokeWidth={2} aria-hidden />
      </span>
      <div className={styles.kpiBody}>
        <h2>{title}</h2>
        <div className={styles.kpiValue}>{value}</div>
        {children}
        <p className={styles.kpiNote}>{note}</p>
      </div>
      <button
        className={styles.info}
        type="button"
        aria-label={`Cách tính ${title.toLowerCase()}`}
        aria-describedby={helpOpen ? helpId : undefined}
        onFocus={() => setHelpOpen(true)}
        onBlur={() => setHelpOpen(false)}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') setHelpOpen(true);
        }}
        onPointerLeave={(event) => {
          if (!event.currentTarget.matches(':focus-visible')) setHelpOpen(false);
        }}
        onClick={() => setHelpOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setHelpOpen(false);
        }}
      >
        <Info size={16} aria-hidden />
      </button>
      {helpOpen && (
        <span id={helpId} className={styles.helpTip} role="tooltip">
          {help}
        </span>
      )}
    </Card>
  );
}

function AnalyticsKpis({ overview }: { overview: AnalyticsSummary['overview'] }) {
  return (
    <section className={styles.kpis} aria-label="Chỉ số tổng quan">
      <Kpi
        icon={Target}
        title="Mức sẵn sàng thi cuối kỳ"
        value={percentLabel(overview.readinessScore)}
        help="Tổng hợp độ phủ các chương (50%), điểm luyện tập (25%) và thành phần thi thử (25%)."
        note={
          overview.avgExamScore === null
            ? 'Hoàn thành một đề để bổ sung điểm thi thử.'
            : 'Tổng hợp từ luyện tập và thi thử.'
        }
      >
        <Progress label="Mức sẵn sàng thi cuối kỳ" value={overview.readinessScore} />
      </Kpi>
      <Kpi
        icon={Layers}
        tone="purple"
        title="Tiến độ ngân hàng bài"
        value={
          <>
            {overview.solvedProblems}
            <small>/{overview.totalProblems}</small>
          </>
        }
        note={
          <>
            Đang làm dở <strong>{overview.attemptedProblems}</strong> bài · TB điểm tốt nhất{' '}
            <strong>{overview.avgScore === null ? '—' : `${overview.avgScore}/10`}</strong>
          </>
        }
        help="Số bài đã giải trên tổng số bài. Điểm trung bình lấy từ điểm tốt nhất của từng bài đã được chấm."
      />
      <Kpi
        icon={CircleCheck}
        tone="green"
        title="Độ chính xác và lần đầu đúng"
        value={percentLabel(overview.accuracyRate)}
        note={
          <>
            Đúng lần đầu <strong>{percentLabel(overview.firstTryRate)}</strong> · Chuỗi{' '}
            <Flame className={styles.flame} size={14} aria-hidden />{' '}
            <strong>{overview.streak}</strong> ngày
          </>
        }
        help="Độ chính xác là số lượt nộp đúng trên tổng lượt chấm hợp lệ. Đúng lần đầu xét các bài có ghi nhận kết quả lần nộp đầu."
      />
      <Kpi
        icon={ClipboardList}
        tone="purple"
        title="Kết quả thi thử"
        value={
          overview.avgExamScore === null ? (
            '—'
          ) : (
            <>
              {overview.avgExamScore}
              <small>/10</small>
            </>
          )
        }
        note={
          <>
            Đã hoàn thành <strong>{overview.totalExams}</strong> đề thi mô phỏng.
          </>
        }
        help="Điểm trung bình của các phiên thi có điểm, quy về thang 10."
      />
    </section>
  );
}

function ExamScores({
  exams,
  completed,
}: {
  exams: AnalyticsSummary['examTrend'];
  completed: number;
}) {
  return (
    <Card className={styles.panel} as="section">
      <PanelHeader
        icon={BarChart3}
        title="Điểm thi thử gần đây"
        subtitle="Mở kết quả từng lần thi để xem các tiêu chí chấm."
      />
      {exams.length === 0 ? (
        <div className={styles.examEmpty}>
          <img src={examEmpty} alt="" width={220} height={160} loading="lazy" />
          <div>
            <h3>
              {completed ? 'Chưa có điểm thi thử chi tiết' : 'Chưa có điểm thi thử để hiển thị'}
            </h3>
            <p>
              {completed
                ? 'Mở lịch sử Thi thử để kiểm tra các lượt đã hoàn thành.'
                : 'Hãy làm đề đầu tiên để đánh giá năng lực và theo dõi sự tiến bộ của bạn.'}
            </p>
            <Link className={styles.outlineButton} to="/exam">
              <Award size={16} aria-hidden />{' '}
              {completed ? 'Mở lịch sử Thi thử' : 'Vào Thi thử ngay'}{' '}
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.examTableWrap}>
          <table className={styles.dataTable}>
            <caption className="sr-only">Kết quả các lượt thi thử gần đây</caption>
            <thead>
              <tr>
                <th scope="col">Đề thi</th>
                <th scope="col">Ngày nộp</th>
                <th scope="col">Điểm</th>
              </tr>
            </thead>
            <tbody>
              {[...exams].reverse().map((exam) => (
                <tr key={exam.id}>
                  <th scope="row">
                    <Link to={`/exam/${exam.id}`}>
                      {exam.title}
                      <ArrowRight size={14} aria-hidden />
                    </Link>
                  </th>
                  <td>
                    <time dateTime={exam.submittedAt}>
                      {dateLabel.format(new Date(exam.submittedAt))}
                    </time>
                  </td>
                  <td>
                    <strong>{exam.totalScore}</strong> / {exam.maxScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Mastery({ chapters }: { chapters: AnalyticsSummary['byTopic'] }) {
  return (
    <Card className={styles.panel} as="section">
      <PanelHeader
        icon={BookOpen}
        title="Tiến độ và mức thành thạo theo từng chương"
        subtitle="Tổng hợp từ độ phủ bài tập, điểm cao nhất và tỉ lệ giải đúng lần đầu."
      />
      <ul className={styles.masteryList}>
        {chapters.map((chapter) => (
          <li className={styles.masteryRow} key={chapter.topic}>
            <div className={styles.masteryName}>
              <strong>{chapter.label}</strong>
              <span className={styles.tag} data-status={chapter.status}>
                {STATUS[chapter.status]}
              </span>
            </div>
            <div className={styles.masteryBar}>
              <Progress label={`Thành thạo chương ${chapter.label}`} value={chapter.masteryScore} />
            </div>
            <div className={styles.masteryStats}>
              {chapter.solvedProblems}/{chapter.totalProblems} bài · Thành thạo{' '}
              <strong>{percentLabel(chapter.masteryScore)}</strong>
            </div>
            <Link
              className={styles.masteryLink}
              aria-label={`Luyện chương ${chapter.label}`}
              to={`/problems?topic=${chapter.topic}`}
            >
              Luyện chương này <ArrowRight size={14} aria-hidden />
            </Link>
            <div className={styles.masteryDetail}>
              <span>
                TB điểm cao nhất {chapter.avgScore === null ? '—' : `${chapter.avgScore}/10`}
              </span>
              <span>Đúng lần đầu {percentLabel(chapter.firstTryRate)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Insights({ strengths, weaknesses }: Pick<AnalyticsSummary, 'strengths' | 'weaknesses'>) {
  return (
    <Card className={styles.panel} as="section">
      <PanelHeader icon={Target} title="Điểm mạnh và điểm yếu" />
      <div className={styles.insightGrid}>
        <div>
          <h3 className={styles.strengthTitle}>
            <Star size={17} aria-hidden /> Điểm mạnh nổi bật
          </h3>
          {strengths.length ? (
            <ul className={styles.insightList}>
              {strengths.map((item) => (
                <li className={styles.strength} key={item.topic}>
                  <strong>{item.label}</strong>
                  <strong>{percentLabel(item.masteryScore)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Luyện thêm bài để hệ thống xác định điểm mạnh của bạn.</p>
          )}
        </div>
        <div className={styles.insightPriority} id="analytics-weaknesses" tabIndex={-1}>
          <h3>
            <ShieldAlert size={17} aria-hidden /> Chương cần ưu tiên ôn tập
          </h3>
          {weaknesses.length ? (
            <ul className={styles.insightList}>
              {weaknesses.map((item) => (
                <li key={item.topic}>
                  <span>
                    <strong>{item.label}</strong>{' '}
                    <small>
                      ({item.solvedProblems}/{item.totalProblems} bài)
                    </small>
                  </span>
                  {item.status === 'unstarted' ? (
                    <span className={styles.tag}>Chưa luyện</span>
                  ) : (
                    <strong>{percentLabel(item.masteryScore)}</strong>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Chưa có chương cần ưu tiên.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function Difficulty({ levels }: { levels: AnalyticsSummary['byLevel'] }) {
  return (
    <Card className={styles.panel} as="section">
      <PanelHeader icon={Layers} title="Phân bố theo độ khó" />
      <ul className={styles.difficultyGrid}>
        {levels.map((level) => (
          <li key={level.level} data-level={level.level}>
            <strong className={styles.difficultyLabel}>{level.label}</strong>
            <b>
              {level.solved}/{level.total}
            </b>
            <span>{level.avgScore === null ? 'Chưa nộp' : `TB ${level.avgScore}/10`}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Activity({ days }: { days: AnalyticsSummary['activity14d'] }) {
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const current = days.find((day) => day.date === (hovered ?? focused ?? selected));
  const max = Math.max(1, ...days.map((day) => Math.max(day.submissions, day.accepted)));
  const height = (count: number) => `${percent((count / max) * 100)}%`;
  const canOverlay = days.every((day) => day.accepted <= day.submissions);
  const describe = (day: AnalyticsSummary['activity14d'][number]) =>
    `Ngày ${day.date.split('-').reverse().join('/')}, ${day.submissions} lượt nộp, ${day.accepted} lượt giải đúng`;

  return (
    <Card className={styles.panel} as="section">
      <PanelHeader icon={CalendarDays} title="Tần suất luyện tập (14 ngày)" />
      <div className={styles.activityLegend}>
        <span>
          <i /> Lượt nộp
        </span>
        <span>
          <i /> Lượt giải đúng
        </span>
      </div>
      <div className={styles.activityWrap}>
        {current && (
          <div className={styles.activityTooltip} aria-hidden>
            {describe(current)}
          </div>
        )}
        <ul
          className={styles.activity}
          aria-label="Hoạt động luyện tập theo ngày"
          data-overlay={canOverlay}
        >
          {days.map((day) => (
            <li key={day.date}>
              <button
                type="button"
                aria-label={describe(day)}
                aria-pressed={selected === day.date}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') setHovered(day.date);
                }}
                onPointerLeave={() => setHovered(undefined)}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) setFocused(day.date);
                }}
                onBlur={() => setFocused(undefined)}
                onClick={() =>
                  setSelected((previous) => (previous === day.date ? undefined : day.date))
                }
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setHovered(undefined);
                    setFocused(undefined);
                    setSelected(undefined);
                  }
                }}
              >
                <span className={styles.activityTrack} aria-hidden>
                  <span
                    className={styles.submissions}
                    style={{ height: height(day.submissions) }}
                  />
                  <span className={styles.accepted} style={{ height: height(day.accepted) }} />
                </span>
                <time dateTime={day.date} aria-hidden>
                  {day.date.slice(-2)}
                </time>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <details className={styles.activityDetails}>
        <summary>Xem số liệu theo ngày</summary>
        <table className={styles.dataTable}>
          <caption className="sr-only">Lượt nộp bài và lượt giải đúng trong 14 ngày</caption>
          <thead>
            <tr>
              <th scope="col">Ngày</th>
              <th scope="col">Lượt nộp</th>
              <th scope="col">Giải đúng</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <th scope="row">
                  <time dateTime={day.date}>{day.date.split('-').reverse().join('/')}</time>
                </th>
                <td>{day.submissions}</td>
                <td>{day.accepted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}

function Recommendations({ items }: { items: AnalyticsSummary['recommendations'] }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const previewSize = 3;
  return (
    <Card className={styles.panel} as="section" id="analytics-recommendations" tabIndex={-1}>
      <div className={styles.recHeader}>
        <PanelHeader
          icon={Sparkles}
          title="Đề xuất bài tập cá nhân hóa"
          subtitle="Gợi ý từ câu thi cần ôn, bài đang làm dở và chương cần củng cố."
          tone="amber"
        />
        {items.length > 0 && (
          <span className={styles.contextPill}>Dựa trên tiến độ học của bạn</span>
        )}
      </div>
      {items.length ? (
        <>
          <ul className={styles.recommendations} id={id}>
            {(expanded ? items : items.slice(0, previewSize)).map((item) => {
              const Icon = TOPIC_ICONS[item.topic];
              return (
                <li key={item.slug}>
                  <span className={styles.topicIcon}>
                    <Icon size={22} aria-hidden />
                  </span>
                  <div>
                    <div className={styles.recTags}>
                      <span className={styles.tag} data-priority={item.priority}>
                        {PRIORITY[item.priority]}
                      </span>
                      <Badge>{TOPIC_LABELS[item.topic]}</Badge>
                      <DifficultyBadge level={item.level} />
                    </div>
                    <h3>
                      {item.number}. {item.title}
                    </h3>
                    <p>{item.reason}</p>
                  </div>
                  <Link
                    className={styles.primaryButton}
                    aria-label={`Làm bài ${item.title}`}
                    to={`/problems/${item.slug}`}
                  >
                    Làm bài <ArrowRight size={15} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
          {items.length > previewSize && (
            <button
              className={styles.textButton}
              type="button"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Thu gọn đề xuất' : `Xem tất cả ${items.length} đề xuất`}
            </button>
          )}
        </>
      ) : (
        <p className={styles.muted}>Chưa có bài tập phù hợp để đề xuất.</p>
      )}
    </Card>
  );
}

function CommonErrors({ items }: { items: AnalyticsSummary['topErrors'] }) {
  return (
    <Card className={styles.panel} as="section">
      <PanelHeader
        icon={TriangleAlert}
        title="Lỗi MATLAB bạn hay gặp nhất"
        subtitle="Tổng hợp từ bài luyện và các câu thi chưa đạt."
        tone="amber"
      />
      {items.length ? (
        <ul className={styles.errorList}>
          {items.map((item) => {
            const Icon = item.tag.includes('timeout') ? Timer : Code2;
            return (
              <li key={item.tag}>
                <span className={styles.errorIcon}>
                  <Icon size={22} aria-hidden />
                </span>
                <div>
                  <h3>{item.label}</h3>
                  <p>{item.tip}</p>
                </div>
                <span className={styles.errorCount}>{item.count} lần</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.muted}>Chưa ghi nhận lỗi trong dữ liệu hiện có.</p>
      )}
    </Card>
  );
}

export function AnalyticsDashboard({ data }: { data: AnalyticsSummary }) {
  return (
    <>
      <AnalyticsKpis overview={data.overview} />
      <div className={styles.mainGrid}>
        <div className={styles.stack}>
          <ExamScores exams={data.examTrend} completed={data.overview.totalExams} />
          <Mastery chapters={data.byTopic} />
        </div>
        <div className={styles.stack}>
          <Insights strengths={data.strengths} weaknesses={data.weaknesses} />
          <Difficulty levels={data.byLevel} />
          <Activity days={data.activity14d} />
        </div>
      </div>
      <div className={styles.bottomGrid}>
        <Recommendations items={data.recommendations} />
        <CommonErrors items={data.topErrors} />
      </div>
    </>
  );
}
