import { focusDialogContent } from './dialogFocus';
import { Link } from 'react-router-dom';
import type { ProblemSummary, Submission } from '@mlab/schemas';
import { CheckList, VerdictBanner } from '../../components/workspace/GradingView';
import { Button, Dialog, DifficultyBadge, Kbd, Skeleton, StatusIcon } from '../../ui';
import styles from './Workspace.module.css';

const shortcuts = [
  ['Ctrl/⌘ Enter', 'Chạy mã trong trình duyệt'],
  ['Ctrl/⌘ Shift Enter', 'Nộp bài chấm trên máy chủ'],
  ['Esc', 'Dừng chạy hoặc đóng hộp thoại'],
  ['Ctrl/⌘ /', 'Bật hoặc tắt chú thích (%)'],
  ['Ctrl/⌘ Shift F', 'Định dạng mã'],
  ['Alt ← / Alt →', 'Bài trước hoặc bài sau'],
  ['F11', 'Chế độ tập trung'],
  ['Ctrl/⌘ J', 'Thu gọn hoặc mở bảng kết quả'],
];

export function ProblemDrawer({
  items,
  currentSlug,
  onNavigate,
  onCloseAutoFocus,
}: {
  items?: ProblemSummary[];
  currentSlug: string;
  onNavigate: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Dialog.Content
      onOpenAutoFocus={focusDialogContent}
      title="Danh sách bài tập"
      placement="left"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <ul role="list" className={styles.drawerList}>
        {items?.map((item) => (
          <li key={item.slug}>
            <Link
              to={`/problems/${item.slug}`}
              onClick={onNavigate}
              className={styles.drawerLink}
              aria-current={item.slug === currentSlug ? 'page' : undefined}
            >
              <StatusIcon status={item.status} />
              <span className={styles.drawerTitle}>
                <span className={styles.numeric}>{item.number}.</span> {item.title}
              </span>
              <DifficultyBadge level={item.level} />
            </Link>
          </li>
        ))}
      </ul>
    </Dialog.Content>
  );
}

export function ShortcutsDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content
        onOpenAutoFocus={focusDialogContent}
        title="Phím tắt"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <dl className={styles.shortcutList}>
          {shortcuts.map(([keys, label]) => (
            <div key={keys}>
              <dt>{label}</dt>
              <dd>
                <Kbd>{keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function SubmissionDialog({
  open,
  submission,
  loading,
  onClose,
  onLoad,
  onCloseAutoFocus,
}: {
  open: boolean;
  submission: Submission | null;
  loading: boolean;
  onClose: () => void;
  onLoad: (submission: Submission) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const submittedFiles = submission
    ? [
        ['main.m', submission.code] as const,
        ...Object.entries(submission.files).sort(([a], [b]) => a.localeCompare(b)),
      ]
    : [];

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Content
        onOpenAutoFocus={focusDialogContent}
        title="Chi tiết lần nộp"
        size="lg"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {loading ? (
          <div role="status" aria-busy="true">
            <span className="sr-only">Đang tải lần nộp...</span>
            <Skeleton height={120} />
          </div>
        ) : (
          submission && (
            <div className={styles.submissionDetail}>
              {submission.result && (
                <>
                  <VerdictBanner result={submission.result} xpAwarded={submission.xpAwarded} />
                  <CheckList checks={submission.result.checks} />
                </>
              )}
              <section>
                <div className={styles.submissionHeader}>
                  <h3>Mã đã nộp</h3>
                  <Button size="sm" onClick={() => onLoad(submission)}>
                    Mở trong trình soạn thảo
                  </Button>
                </div>
                {submittedFiles.map(([filename, content]) => (
                  <div key={filename} className={styles.submittedFileBlock}>
                    {submittedFiles.length > 1 && (
                      <div className={styles.submittedFileName}>{filename}</div>
                    )}
                    <pre className={styles.submittedCode} tabIndex={0}>
                      {content || '(Trống)'}
                    </pre>
                  </div>
                ))}
              </section>
            </div>
          )
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
