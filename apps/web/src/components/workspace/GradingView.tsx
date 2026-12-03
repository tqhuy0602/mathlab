import { useEffect, useId, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Clock, XCircle, Zap } from 'lucide-react';
import { VERDICT_LABELS, type CheckResult, type GradeResult, type Verdict } from '@mlab/schemas';
import { Badge } from '../../ui';
import styles from './GradingView.module.css';

export function verdictTone(verdict: Verdict): 'ok' | 'warn' | 'bad' {
  if (verdict === 'accepted') return 'ok';
  if (verdict === 'partial' || verdict === 'requirement') return 'warn';
  return 'bad';
}

function AnimatedScore({ score }: { score: number }) {
  const [displayed, setDisplayed] = useState(score);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || score <= 0) return;
    const duration = 320;
    let frame = 0;
    let start: number | undefined;

    const advance = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / duration);
      const value = score * (1 - (1 - progress) ** 3);
      if (motion.matches || progress === 1) {
        setDisplayed(score);
      } else {
        setDisplayed(Math.floor(value * 10) / 10);
        frame = requestAnimationFrame(advance);
      }
    };

    setDisplayed(0);
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return <>{displayed}</>;
}

export function VerdictBanner({
  result,
  xpAwarded = 0,
  animate = false,
}: {
  result: GradeResult;
  xpAwarded?: number;
  animate?: boolean;
}) {
  const tone = verdictTone(result.verdict);
  const Icon =
    tone === 'ok'
      ? CheckCircle2
      : result.verdict === 'timeout'
        ? Clock
        : tone === 'warn'
          ? AlertTriangle
          : XCircle;
  const label = VERDICT_LABELS[result.verdict];

  return (
    <div className={styles.verdict} data-tone={tone}>
      <div className={styles.verdictMain}>
        <Icon size={20} strokeWidth={1.75} aria-hidden />
        <div>
          <span className="sr-only" role="status">
            {label} · {result.score}/{result.maxScore} điểm
          </span>
          <div className={styles.verdictTitle} aria-hidden>
            {label} ·{' '}
            <span className={styles.numbers}>
              {animate ? <AnimatedScore score={result.score} /> : result.score}/{result.maxScore}{' '}
              điểm
            </span>
          </div>
          {result.message && <p className={styles.verdictMessage}>{result.message}</p>}
        </div>
      </div>
      <div className={styles.verdictMeta}>
        {xpAwarded > 0 && (
          <Badge variant="brand" className={animate ? styles.xpReveal : undefined}>
            <Zap size={14} strokeWidth={2} aria-hidden />
            <span className={styles.numbers}>+{xpAwarded} XP</span>
          </Badge>
        )}
        <Badge className={styles.numbers}>{result.durationMs} ms</Badge>
      </div>
    </div>
  );
}

function CheckItemRow({ item }: { item: CheckResult }) {
  const hasDiff = item.expected !== undefined || item.actual !== undefined;
  const hasDetails = !item.passed && (hasDiff || Boolean(item.explanation || item.hint));
  const [open, setOpen] = useState(hasDetails);
  const detailId = useId();
  const Icon = item.passed ? CheckCircle2 : XCircle;

  const summary = (
    <>
      <span className={styles.checkLabel}>
        <Icon size={16} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">{item.passed ? 'Đạt' : 'Chưa đạt'} </span>
        <span>{item.label}</span>
      </span>
      <span className={styles.checkScore}>
        <span className={styles.numbers}>
          {item.score}/{item.maxScore}
        </span>
        {hasDetails && (
          <ChevronDown className={styles.checkChevron} size={14} strokeWidth={2} aria-hidden />
        )}
      </span>
    </>
  );

  return (
    <li className={styles.check} data-passed={item.passed}>
      {hasDetails ? (
        <button
          type="button"
          className={styles.checkSummary}
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen((value) => !value)}
        >
          {summary}
        </button>
      ) : (
        <div className={styles.checkSummary}>{summary}</div>
      )}
      {hasDetails && (
        <div className={styles.checkDetails} id={detailId} hidden={!open}>
          {item.explanation && <p>{item.explanation}</p>}
          {hasDiff && (
            <div className={styles.diffGrid}>
              <div className={styles.diffBox}>
                <h4>Mong đợi</h4>
                <pre tabIndex={0}>{item.expected ?? '—'}</pre>
              </div>
              <div className={styles.diffBox}>
                <h4>Của bạn</h4>
                <pre tabIndex={0}>{item.actual ?? '—'}</pre>
              </div>
            </div>
          )}
          {item.hint && <p className={styles.repairHint}>Gợi ý sửa: {item.hint}</p>}
        </div>
      )}
    </li>
  );
}

export function CheckList({
  checks,
  animate = false,
}: {
  checks: CheckResult[];
  animate?: boolean;
}) {
  if (!checks.length) return null;
  return (
    <ul role="list" aria-label="Tiêu chí chấm" className={styles.checkList} data-animate={animate}>
      {checks.map((check) => (
        <CheckItemRow key={check.id} item={check} />
      ))}
    </ul>
  );
}
