import { LEVEL_LABELS, type Level, type ProblemStatus } from '@mlab/schemas';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react';

export function DifficultyBadge({ level }: { level: Level }) {
  const cls = level === 1 ? 'badge-easy' : level === 2 ? 'badge-medium' : 'badge-hard';
  return <span className={`badge ${cls}`}>{LEVEL_LABELS[level]}</span>;
}

export function StatusIcon({ status }: { status: ProblemStatus }) {
  if (status === 'solved') {
    return (
      <span
        title="Đã giải"
        aria-label="Đã giải"
        style={{ color: 'var(--ok)', display: 'inline-flex', alignItems: 'center' }}
      >
        <CheckCircle2 size={17} strokeWidth={1.75} />
      </span>
    );
  }
  if (status === 'attempted') {
    return (
      <span
        title="Đang làm"
        aria-label="Đang làm"
        style={{ color: 'var(--warn)', display: 'inline-flex', alignItems: 'center' }}
      >
        <CircleDot size={17} strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <span
      title="Chưa làm"
      aria-label="Chưa làm"
      style={{ color: 'var(--text-3)', display: 'inline-flex', alignItems: 'center' }}
    >
      <Circle size={17} strokeWidth={1.5} />
    </span>
  );
}
