import { useRef } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import {
  CheckCircle2,
  ChevronDown,
  FileText,
  History,
  Lightbulb,
  ListChecks,
  Lock,
  Sparkles,
  Tag,
} from 'lucide-react';
import { TOPIC_LABELS, VERDICT_LABELS, type ProblemDetail, type Submission } from '@mlab/schemas';
import type { RunResult } from '@mlab/engine';
import { MarkdownView } from '../../components/MarkdownView';
import { verdictTone } from '../../components/workspace/GradingView';
import type { SubmissionListItemData } from '../../lib/api';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DifficultyBadge,
  EmptyState,
  StatusIcon,
  Tabs,
} from '../../ui';
import { AiTutorPanel } from './AiTutorPanel';
import { focusDialogContent } from './dialogFocus';
import type { ProblemTab } from './useWorkspaceSession';
import styles from './ProblemPane.module.css';
import layout from './Workspace.module.css';

interface ProblemPaneProps {
  problem: ProblemDetail;
  tab: ProblemTab;
  onTabChange: (tab: ProblemTab) => void;
  submissions?: SubmissionListItemData[];
  onSubmission: (id: string) => void;
  unlockingHint: number | null;
  onUnlockHint: (level: 1 | 2 | 3) => void;
  solutionConfirm: boolean;
  onSolutionConfirmChange: (open: boolean) => void;
  unlockingSolution: boolean;
  onUnlockSolution: () => void;
  isPremium: boolean;
  code: string;
  files: Record<string, string>;
  runResult: RunResult | null;
  latestSubmission: Submission | null;
}

function Statement({
  problem,
  unlockingHint,
  onUnlockHint,
  onJumpTab,
}: Pick<ProblemPaneProps, 'problem' | 'unlockingHint' | 'onUnlockHint'> & {
  onJumpTab: (tab: ProblemTab) => void;
}) {
  const hintsRef = useRef<HTMLDivElement>(null);

  const scrollToHints = () => {
    hintsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={styles.statementInner}>
      <header className={styles.statementHeader}>
        <div className={styles.titleRow}>
          <h1>
            {problem.number}. {problem.title}
          </h1>
          <span className={styles.solvedMark}>
            <StatusIcon status={problem.status} />
          </span>
        </div>

        <div className={styles.pillStrip}>
          <DifficultyBadge level={problem.level} />
          <span className={styles.metaPill}>
            <Tag size={12} strokeWidth={2} aria-hidden />
            {TOPIC_LABELS[problem.topic]}
          </span>
          {problem.hints.length > 0 && (
            <button type="button" className={styles.metaPillBtn} onClick={scrollToHints}>
              <Lightbulb size={12} strokeWidth={2} aria-hidden />
              Gợi ý
            </button>
          )}
          <button
            type="button"
            className={`${styles.metaPillBtn} ${styles.aiMetaPill}`}
            onClick={() => onJumpTab('ai')}
          >
            <Sparkles size={12} strokeWidth={2} aria-hidden />
            AI Tutor
          </button>
          {problem.bestScore !== null && (
            <Badge
              variant={
                problem.bestScore >= 10
                  ? 'ok'
                  : problem.bestScore > 0
                    ? 'warn'
                    : 'bad'
              }
            >
              {problem.bestScore >= 10 && (
                <CheckCircle2 size={11} strokeWidth={2.2} aria-hidden />
              )}
              <span className={layout.numeric}>{problem.bestScore}/10</span>
            </Badge>
          )}
        </div>
      </header>

      <div className={styles.prose}>
        <MarkdownView content={problem.statementMd} />
      </div>

      {problem.expectedMd && (
        <section className={styles.exampleBlock} aria-label="Kết quả mong đợi">
          <div className={styles.exampleTitle}>Kết quả mong đợi</div>
          <div className={styles.exampleBody}>
            <MarkdownView content={problem.expectedMd} />
          </div>
        </section>
      )}

      {problem.acceptanceRate !== null && (
        <div className={styles.statsStrip}>
          <span>
            Tỉ lệ đúng lần đầu{' '}
            <strong className={layout.numeric}>{problem.acceptanceRate}%</strong>
          </span>
        </div>
      )}

      <div ref={hintsRef} className={styles.accordionWrap}>
        <Accordion.Root type="multiple" defaultValue={['rubric']} className={styles.accordionList}>
          {problem.publicChecks.length > 0 && (
            <Accordion.Item value="rubric" className={styles.accordionItem}>
              <Accordion.Header className={styles.accordionHeader}>
                <Accordion.Trigger className={styles.accordionTrigger}>
                  <ListChecks size={15} strokeWidth={1.9} className={styles.accIcon} aria-hidden />
                  <span className={styles.accTitle}>
                    Tiêu chí chấm ({problem.publicChecks.length})
                  </span>
                  <ChevronDown className={styles.chevron} size={15} strokeWidth={2} aria-hidden />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className={styles.accordionContent}>
                <ul role="list" className={styles.ledger}>
                  {problem.publicChecks.map((criterion) => (
                    <li key={criterion.id}>
                      <span className={styles.criterion}>{criterion.label}</span>
                      <span className={styles.weight}>
                        <span className={layout.numeric}>{criterion.maxScore}</span> điểm
                      </span>
                    </li>
                  ))}
                </ul>
              </Accordion.Content>
            </Accordion.Item>
          )}

          {problem.hints.map((hint, index) => {
            const prevUnlocked = index === 0 || Boolean(problem.hints[index - 1]?.unlocked);
            const Icon = hint.unlocked ? Lightbulb : Lock;
            return (
              <Accordion.Item
                key={hint.level}
                value={`hint-${hint.level}`}
                className={styles.accordionItem}
              >
                <Accordion.Header className={styles.accordionHeader}>
                  <Accordion.Trigger className={styles.accordionTrigger}>
                    <Icon
                      size={15}
                      strokeWidth={1.9}
                      className={hint.unlocked ? styles.accIconHint : styles.accIcon}
                      aria-hidden
                    />
                    <span className={styles.accTitle}>
                      Gợi ý {hint.level} · {hint.title}
                    </span>
                    {!hint.unlocked && <span className={styles.penalty}>−20% XP</span>}
                    <ChevronDown
                      className={styles.chevron}
                      size={15}
                      strokeWidth={2}
                      aria-hidden
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className={styles.accordionContent}>
                  {hint.unlocked && hint.body ? (
                    <MarkdownView content={hint.body} />
                  ) : (
                    <div className={styles.unlockHint}>
                      <p>
                        {prevUnlocked
                          ? 'Mở gợi ý này sẽ giảm 20% XP khi giải đúng lần đầu. Bạn vẫn nhận được ít nhất 40% XP.'
                          : `Bạn cần mở Gợi ý ${hint.level - 1} trước.`}
                      </p>
                      <Button
                        size="sm"
                        disabled={!prevUnlocked}
                        loading={unlockingHint === hint.level}
                        onClick={() => onUnlockHint(hint.level)}
                      >
                        Mở Gợi ý {hint.level}
                      </Button>
                    </div>
                  )}
                </Accordion.Content>
              </Accordion.Item>
            );
          })}
        </Accordion.Root>
      </div>
    </div>
  );
}

const solutionWarning =
  'Xem lời giải thì bài này không được cộng XP. Thử mở thêm một gợi ý trước nhé?';

function Solution({
  problem,
  solutionConfirm,
  onSolutionConfirmChange,
  unlockingSolution,
  onUnlockSolution,
}: Pick<
  ProblemPaneProps,
  | 'problem'
  | 'solutionConfirm'
  | 'onSolutionConfirmChange'
  | 'unlockingSolution'
  | 'onUnlockSolution'
>) {
  if (problem.solutionMd) {
    return (
      <div className={styles.tabFade}>
        {problem.solutionSeen && problem.status !== 'solved' && (
          <p className={styles.solutionWarning}>
            Bạn đã mở lời giải trước khi giải đúng nên bài này sẽ không được cộng XP.
          </p>
        )}
        <MarkdownView content={problem.solutionMd} />
      </div>
    );
  }

  return (
    <div className={styles.tabFade}>
      <Dialog.Root open={solutionConfirm} onOpenChange={onSolutionConfirmChange}>
        <EmptyState
          icon={<Lock size={28} strokeWidth={1.75} />}
          title="Lời giải đang khóa"
          description={solutionWarning}
          action={
            <Dialog.Trigger asChild>
              <Button>Xem lời giải</Button>
            </Dialog.Trigger>
          }
        />
        <Dialog.Content
          onOpenAutoFocus={focusDialogContent}
          title="Mở lời giải mẫu?"
          description={solutionWarning}
        >
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost">Quay lại làm tiếp</Button>
            </Dialog.Close>
            <Button variant="primary" loading={unlockingSolution} onClick={onUnlockSolution}>
              Vẫn xem lời giải
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function Submissions({
  submissions,
  onSubmission,
}: Pick<ProblemPaneProps, 'submissions' | 'onSubmission'>) {
  if (!submissions?.length) {
    return (
      <div className={styles.tabFade}>
        <EmptyState
          illustration="empty-submissions"
          className={styles.emptySubmissions}
          title="Chưa có lượt nộp nào"
          description="Nhấn Nộp bài để lưu lịch sử chấm của bạn tại đây."
        />
      </div>
    );
  }

  return (
    <div className={styles.tabFade}>
      <DataTable aria-label="Lịch sử nộp bài" className={styles.submissions}>
        <thead>
          <tr>
            <th scope="col">Thời gian</th>
            <th scope="col">Kết quả</th>
            <th scope="col">Điểm</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((item) => {
            const time = formatDateTime(item.createdAt);
            return (
              <tr key={item.id} onClick={() => onSubmission(item.id)}>
                <td>
                  <button
                    type="button"
                    className={styles.historyButton}
                    aria-label={`Xem lần nộp lúc ${time}`}
                  >
                    <time dateTime={item.createdAt}>{time}</time>
                  </button>
                </td>
                <td>
                  <Badge variant={item.verdict ? verdictTone(item.verdict) : 'neutral'}>
                    {item.verdict ? VERDICT_LABELS[item.verdict] : 'Đang chấm'}
                  </Badge>
                </td>
                <td className={layout.numeric}>
                  {item.score !== null ? `${item.score}/10` : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}

export function ProblemPane({
  problem,
  tab,
  onTabChange,
  submissions,
  onSubmission,
  unlockingHint,
  onUnlockHint,
  solutionConfirm,
  onSolutionConfirmChange,
  unlockingSolution,
  onUnlockSolution,
  isPremium,
  code,
  files,
  runResult,
  latestSubmission,
}: ProblemPaneProps) {
  const SolutionIcon = problem.solutionMd ? Lightbulb : Lock;

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => onTabChange(value as ProblemTab)}
      className={layout.pane}
    >
      <div className={styles.cardHeader}>
        <Tabs.List aria-label="Nội dung bài tập" className={styles.tabs}>
          <Tabs.Trigger value="statement" className={styles.tabBtn}>
            <FileText size={14} strokeWidth={2} className={styles.iconDesc} aria-hidden />
            <span>Đề bài</span>
          </Tabs.Trigger>
          <Tabs.Trigger value="solution" className={styles.tabBtn}>
            <SolutionIcon size={14} strokeWidth={2} className={styles.iconSol} aria-hidden />
            <span>Lời giải</span>
          </Tabs.Trigger>
          <Tabs.Trigger value="submissions" className={styles.tabBtn}>
            <History size={14} strokeWidth={2} className={styles.iconSub} aria-hidden />
            <span>Bài nộp</span>
            {Boolean(submissions?.length) && <Tabs.Badge>{submissions?.length}</Tabs.Badge>}
          </Tabs.Trigger>
          <Tabs.Trigger value="ai" className={styles.tabBtn}>
            <Sparkles size={14} strokeWidth={2} className={styles.iconAi} aria-hidden />
            <span>AI Tutor</span>
            {!isPremium && <span className={styles.proMini}>PRO</span>}
          </Tabs.Trigger>
        </Tabs.List>
      </div>

      <Tabs.Content value="statement" className={styles.scroll} key={problem.slug}>
        <Statement
          problem={problem}
          unlockingHint={unlockingHint}
          onUnlockHint={onUnlockHint}
          onJumpTab={onTabChange}
        />
      </Tabs.Content>
      <Tabs.Content value="solution" className={styles.scroll}>
        <Solution
          problem={problem}
          solutionConfirm={solutionConfirm}
          onSolutionConfirmChange={onSolutionConfirmChange}
          unlockingSolution={unlockingSolution}
          onUnlockSolution={onUnlockSolution}
        />
      </Tabs.Content>
      <Tabs.Content value="submissions" className={styles.scroll}>
        <Submissions submissions={submissions} onSubmission={onSubmission} />
      </Tabs.Content>
      <Tabs.Content value="ai" className={styles.aiScroll} forceMount hidden={tab !== 'ai'}>
        <AiTutorPanel
          problem={problem}
          isPremium={isPremium}
          code={code}
          files={files}
          runResult={runResult}
          latestSubmission={latestSubmission}
        />
      </Tabs.Content>

      <div className={styles.cardFooter}>
        <div className={styles.footerTabs}>
          <button
            type="button"
            className={styles.footerTab}
            data-active={tab === 'statement'}
            onClick={() => onTabChange('statement')}
          >
            <FileText size={13} strokeWidth={1.9} aria-hidden />
            Đề bài
          </button>
          <button
            type="button"
            className={styles.footerTab}
            data-active={tab === 'solution'}
            onClick={() => onTabChange('solution')}
          >
            <SolutionIcon size={13} strokeWidth={1.9} aria-hidden />
            Lời giải
          </button>
          <button
            type="button"
            className={styles.footerTab}
            data-active={tab === 'submissions'}
            onClick={() => onTabChange('submissions')}
          >
            <History size={13} strokeWidth={1.9} aria-hidden />
            Bài nộp
          </button>
        </div>
        <span className={styles.footerStatus} data-status={problem.status}>
          <span className={styles.statusDot} aria-hidden />
          {problem.status === 'solved'
            ? 'Đã giải'
            : problem.status === 'attempted'
              ? 'Đang làm'
              : 'Chưa làm'}
        </span>
      </div>
    </Tabs.Root>
  );
}
