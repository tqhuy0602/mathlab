import type { CSSProperties, ReactNode } from 'react';
import { Illustration, type IllustrationName } from './Illustration';

function percent(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

type ProgressVariant = 'easy' | 'medium' | 'hard' | 'brand' | 'ok';

export interface ProgressBarProps {
  value: number;
  'aria-label': string;
  variant?: ProgressVariant;
  size?: 'sm' | 'md';
  className?: string;
}

export function ProgressBar({
  value,
  'aria-label': label,
  variant = 'ok',
  size = 'sm',
  className,
}: ProgressBarProps) {
  const pct = percent(value);
  return (
    <div
      className={`ui-progress-bar ${className ?? ''}`}
      data-variant={variant}
      data-size={size}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className="ui-progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export interface ProgressRingProps {
  value: number;
  'aria-label'?: string;
  'aria-hidden'?: boolean;
  variant?: 'ok' | 'brand';
  className?: string;
}

const ringCircumference = 2 * Math.PI * 35;

export function ProgressRing({
  value,
  'aria-label': label,
  'aria-hidden': hidden,
  variant = 'ok',
  className,
}: ProgressRingProps) {
  const pct = percent(value);
  return (
    <svg
      className={`ui-progress-ring ${className ?? ''}`}
      data-variant={variant}
      width={76}
      height={76}
      viewBox="0 0 76 76"
      role="img"
      aria-hidden={hidden}
      aria-label={label ?? `Tiến độ ${Math.round(pct)}%`}
    >
      <g fill="none" strokeWidth={6}>
        <circle cx={38} cy={38} r={35} className="ui-progress-track" />
        <circle
          cx={38}
          cy={38}
          r={35}
          transform="rotate(-90 38 38)"
          strokeLinecap="round"
          strokeDasharray={ringCircumference}
          strokeDashoffset={ringCircumference * (1 - pct / 100)}
          className="ui-progress-arc"
          data-empty={pct === 0}
        />
      </g>
      <text x={38} y={38} textAnchor="middle" dominantBaseline="central">
        {Math.round(pct)}%
      </text>
    </svg>
  );
}

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  style?: CSSProperties;
  className?: string;
}

export function Skeleton({ width, height, style, className }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${className ?? ''}`}
      style={{ width, height, ...style }}
      aria-hidden
    />
  );
}

export interface EmptyStateProps {
  illustration?: IllustrationName;
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  illustration,
  icon,
  title,
  description,
  action,
  compact,
  className,
}: EmptyStateProps) {
  return (
    <div className={`ui-empty-state ${className ?? ''}`} data-compact={compact || undefined}>
      {illustration ? (
        <Illustration name={illustration} />
      ) : (
        icon && (
          <div className="ui-empty-icon" aria-hidden>
            {icon}
          </div>
        )
      )}
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-description">{description}</p>}
      {action}
    </div>
  );
}
