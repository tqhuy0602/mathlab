import { Link } from 'react-router-dom';
import { BarChart3, Play } from 'lucide-react';
import { LEVEL_LABELS, type ProblemListResponse } from '@mlab/schemas';
import { Button, Card, ProgressBar, ProgressRing, Skeleton } from '../../ui';
import styles from './ProblemsPage.module.css';

const levelVariants = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;
const levels = [1, 2, 3] as const;

function percentage(done: number, total: number) {
  return total > 0 ? (done / total) * 100 : 0;
}

export function ProblemProgress({
  progress,
  startPath,
  continuing,
  failed,
  onRetry,
}: {
  progress?: ProblemListResponse['progress'];
  startPath?: string;
  continuing?: boolean;
  failed?: boolean;
  onRetry: () => void;
}) {
  const percent = progress ? percentage(progress.solved, progress.total) : 0;

  return (
    <aside className={styles.rail} aria-label="Tiến độ luyện tập">
      <Card padding="none" className={styles.progressCard}>
        <h2>
          <BarChart3 size={21} aria-hidden /> Tiến độ học tập
        </h2>
        {progress ? (
          <div className={styles.progressBody}>
            <div className={styles.ringRow}>
              <ProgressRing
                value={percent}
                className={styles.ring}
                aria-label={`Đã giải ${progress.solved} trên ${progress.total} bài (${Math.round(percent)}%)`}
              />
              <div>
                <div className={styles.solvedCount}>
                  {progress.solved}/{progress.total}
                </div>
                <div className={styles.solvedLabel}>Bài đã giải</div>
              </div>
            </div>
            <div className={styles.levels}>
              {levels.map((level) => {
                const [done, total] = progress.byLevel[level];
                const variant = levelVariants[level];
                return (
                  <div key={level} className={styles.levelRow}>
                    <div className={styles.levelLabel}>
                      <span data-level={variant}>{LEVEL_LABELS[level]}</span>
                      <span className="tabular-nums">
                        {done}/{total}
                      </span>
                    </div>
                    <ProgressBar
                      value={percentage(done, total)}
                      variant={variant}
                      className={styles.progressBar}
                      aria-label={`${LEVEL_LABELS[level]} · Đã giải ${done} trên ${total} bài`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : failed ? (
          <div role="alert">
            <p>Chưa tải được tiến độ luyện tập.</p>
            <Button size="sm" onClick={onRetry}>
              Thử lại
            </Button>
          </div>
        ) : (
          <div className={styles.progressBody} role="status" aria-busy="true">
            <span className="sr-only">Đang tải tiến độ luyện tập...</span>
            <div className={styles.ringRow}>
              <Skeleton className={styles.ringSkeleton} />
              <div className={styles.solvedSkeleton}>
                <Skeleton width={68} height={26} />
                <Skeleton width={80} />
              </div>
            </div>
            <div className={styles.levels}>
              {levels.map((level) => (
                <div key={level} className={styles.levelRow}>
                  <div className={styles.levelLabel}>
                    <Skeleton width={32} />
                    <Skeleton width={40} />
                  </div>
                  <Skeleton height={6} />
                </div>
              ))}
            </div>
          </div>
        )}
        {startPath && (
          <Link to={startPath} className={styles.start}>
            <Play size={16} fill="currentColor" aria-hidden />{' '}
            {continuing ? 'Tiếp tục luyện tập' : 'Bắt đầu luyện tập'}
          </Link>
        )}
      </Card>
    </aside>
  );
}
