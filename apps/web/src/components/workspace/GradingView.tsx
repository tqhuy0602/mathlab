import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  VERDICT_LABELS,
  type CheckResult,
  type GradeResult,
  type Verdict,
} from '@mlab/schemas';

function verdictTone(verdict: Verdict): 'ok' | 'warn' | 'bad' {
  if (verdict === 'accepted') return 'ok';
  if (verdict === 'partial' || verdict === 'requirement') return 'warn';
  return 'bad';
}

export function VerdictBanner({
  result,
  xpAwarded,
}: {
  result: GradeResult;
  xpAwarded?: number;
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

  const colorVar =
    tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : 'var(--bad)';

  return (
    <div className={`verdict-banner verdict-banner-${tone}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Icon size={20} strokeWidth={1.75} style={{ color: colorVar, flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: colorVar }}>
            {VERDICT_LABELS[result.verdict]} ·{' '}
            <span className="tabular-nums">
              {result.score}/{result.maxScore} điểm
            </span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-1)', marginTop: 2 }}>
            {result.message}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {xpAwarded !== undefined && xpAwarded > 0 && (
          <span className="badge badge-brand tabular-nums">
            <Zap size={13} strokeWidth={2} />+{xpAwarded} XP
          </span>
        )}
        <span className="badge badge-neutral tabular-nums">
          {result.durationMs} ms
        </span>
      </div>
    </div>
  );
}

function CheckItemRow({ item }: { item: CheckResult }) {
  const hasDetails =
    !item.passed &&
    Boolean(item.expected || item.actual || item.explanation || item.hint);
  const [open, setOpen] = useState(!item.passed && hasDetails);

  return (
    <div className="check-item">
      <button
        type="button"
        className="check-item-header"
        onClick={() => {
          if (hasDetails) setOpen((v) => !v);
        }}
        aria-expanded={hasDetails ? open : undefined}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {item.passed ? (
            <CheckCircle2
              size={16}
              strokeWidth={1.75}
              style={{ color: 'var(--ok)', flexShrink: 0 }}
            />
          ) : (
            <XCircle
              size={16}
              strokeWidth={1.75}
              style={{ color: 'var(--bad)', flexShrink: 0 }}
            />
          )}
          <span style={{ fontWeight: 500 }}>{item.label}</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              color: item.passed ? 'var(--ok)' : 'var(--text-2)',
            }}
          >
            {item.score}/{item.maxScore}
          </span>
          {hasDetails &&
            (open ? (
              <ChevronDown size={15} strokeWidth={1.75} />
            ) : (
              <ChevronRight size={15} strokeWidth={1.75} />
            ))}
        </span>
      </button>

      {hasDetails && open && (
        <div className="check-item-details">
          {item.explanation && (
            <div style={{ color: 'var(--text-1)' }}>{item.explanation}</div>
          )}
          {(item.expected !== undefined || item.actual !== undefined) && (
            <div className="check-diff-grid">
              <div className="check-diff-box">
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-2)' }}>
                  Mong đợi
                </div>
                <pre>{item.expected ?? '—'}</pre>
              </div>
              <div className="check-diff-box">
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-2)' }}>
                  Của bạn
                </div>
                <pre>{item.actual ?? '—'}</pre>
              </div>
            </div>
          )}
          {item.hint && (
            <div className="alert alert-info" style={{ padding: '6px 10px' }}>
              <span>Gợi ý sửa: {item.hint}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CheckList({ checks }: { checks: CheckResult[] }) {
  return (
    <div>
      {checks.map((c) => (
        <CheckItemRow key={c.id} item={c} />
      ))}
    </div>
  );
}
