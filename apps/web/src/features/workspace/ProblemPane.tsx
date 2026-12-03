import { focusDialogContent } from './dialogFocus';
import * as Accordion from '@radix-ui/react-accordion';
import { BookOpen, ChevronDown, History, Lightbulb, Lock } from 'lucide-react';
import { TOPIC_LABELS, VERDICT_LABELS, type ProblemDetail } from '@mlab/schemas';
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
}

function StatementDisclosures({
  problem,
  unlockingHint,
  onUnlockHint,
}: Pick<ProblemPaneProps, 'problem' | 'unlockingHint' | 'onUnlockHint'>) {
  return (
    <Accordion.Root type="multiple" defaultValue={['expected']} className={styles.disclosures}>
      {problem.expectedMd && (
        <Accordion.Item value="expected" className={styles.expected}>
          <Accordion.Header className={styles.disclosureHeading}>
            <Accordion.Trigger className={styles.disclosure}>
              Kết quả mong đợi
              <ChevronDown className={styles.chevron} size={14} strokeWidth={2} aria-hidden />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className={styles.disclosureBody}>
            <MarkdownView content={problem.expectedMd} />
          </Accordion.Content>
        </Accordion.Item>
      )}
      {problem.hints.length > 0 && (
        <section>
          <h2 className={styles.eyebrow}>Gợi ý</h2>
          <div className={styles.hints}>
            {problem.hints.map((hint, index) => {
              const prevUnlocked = index === 0 || Boolean(problem.hints[index - 1]?.unlocked);
              const Icon = hint.unlocked ? Lightbulb : Lock;
              return (
                <Accordion.Item
                  key={hint.level}
                  value={`hint-${hint.level}`}
                  className={styles.hint}
                >
                  <Accordion.Header className={styles.disclosureHeading} asChild>
                    <h3>
                      <Accordion.Trigger className={styles.disclosure}>
                        <Icon size={14} strokeWidth={1.75} aria-hidden />
                        <span className={styles.hintTitle}>
                          Gợi ý {hint.level} · {hint.title}
                        </span>
                        {!hint.unlocked && <span className={styles.penalty}>−20% XP</span>}
                        <ChevronDown
                          className={styles.chevron}
                          size={14}
                          strokeWidth={2}
                          aria-hidden
                        />
                      </Accordion.Trigger>
                    </h3>
                  </Accordion.Header>
                  <Accordion.Content className={styles.disclosureBody}>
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
          </div>
        </section>
      )}
    </Accordion.Root>
  );
}

function Statement({
  problem,
  unlockingHint,
  onUnlockHint,
}: Pick<ProblemPaneProps, 'problem' | 'unlockingHint' | 'onUnlockHint'>) {
  return (
    <>
      <header className={styles.statementHeader}>
        <div className={styles.titleRow}>
          <StatusIcon status={problem.status} />
          <h1>
            {problem.number}. {problem.title}
          </h1>
        </div>
        <div className={styles.metadata}>
          <DifficultyBadge level={problem.level} />
          <Badge>{TOPIC_LABELS[problem.topic]}</Badge>
          {problem.source && <span>{problem.source}</span>}
          {problem.bestScore !== null && (
            <Badge variant="ok">
              Điểm cao nhất <span className={layout.numeric}>{problem.bestScore}/10</span>
            </Badge>
          )}
        </div>
      </header>
      <MarkdownView content={problem.statementMd} />
      <StatementDisclosures
        problem={problem}
        unlockingHint={unlockingHint}
        onUnlockHint={onUnlockHint}
      />
      {problem.publicChecks.length > 0 && (
        <section className={styles.rubric}>
          <h2 className={styles.eyebrow}>Tiêu chí chấm ({problem.publicChecks.length})</h2>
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
        </section>
      )}
    </>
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
      <>
        {problem.solutionSeen && problem.status !== 'solved' && (
          <p className={styles.solutionWarning}>
            Bạn đã mở lời giải trước khi giải đúng nên bài này sẽ không được cộng XP.
          </p>
        )}
        <MarkdownView content={problem.solutionMd} />
      </>
    );
  }

  return (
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
      <EmptyState
        illustration="empty-submissions"
        className={styles.emptySubmissions}
        title="Chưa có lượt nộp nào"
        description="Nhấn Nộp bài để lưu lịch sử chấm của bạn tại đây."
      />
    );
  }

  return (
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
              <td className={layout.numeric}>{item.score !== null ? `${item.score}/10` : '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </DataTable>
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
}: ProblemPaneProps) {
  const SolutionIcon = problem.solutionMd ? Lightbulb : Lock;

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => onTabChange(value as ProblemTab)}
      className={layout.pane}
    >
      <Tabs.List aria-label="Nội dung bài tập">
        <Tabs.Trigger value="statement">
          <BookOpen size={14} strokeWidth={1.75} aria-hidden /> Đề bài
        </Tabs.Trigger>
        <Tabs.Trigger value="solution">
          <SolutionIcon size={14} strokeWidth={1.75} aria-hidden /> Lời giải
        </Tabs.Trigger>
        <Tabs.Trigger value="submissions">
          <History size={14} strokeWidth={1.75} aria-hidden /> Bài nộp
          {Boolean(submissions?.length) && <Tabs.Badge>{submissions?.length}</Tabs.Badge>}
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="statement" className={styles.scroll} key={problem.slug}>
        <Statement problem={problem} unlockingHint={unlockingHint} onUnlockHint={onUnlockHint} />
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
    </Tabs.Root>
  );
}
