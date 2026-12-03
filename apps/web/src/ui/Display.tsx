import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { LEVEL_LABELS, type Level, type ProblemStatus } from '@mlab/schemas';

type BadgeVariant = 'neutral' | 'ok' | 'warn' | 'bad' | 'brand' | 'easy' | 'medium' | 'hard';

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: ComponentPropsWithRef<'span'> & { variant?: BadgeVariant }) {
  return <span {...props} className={`ui-badge ${className ?? ''}`} data-variant={variant} />;
}

const difficultyVariants = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;

export function DifficultyBadge({ level }: { level: Level }) {
  return <Badge variant={difficultyVariants[level]}>{LEVEL_LABELS[level]}</Badge>;
}

const statuses = {
  solved: { icon: CheckCircle2, label: 'Đã giải', stroke: 2 },
  attempted: { icon: CircleDot, label: 'Đang làm', stroke: 1.75 },
  todo: { icon: Circle, label: 'Chưa làm', stroke: 1.5 },
} as const;

export function StatusIcon({ status }: { status: ProblemStatus }) {
  const { icon: Icon, label, stroke } = statuses[status];
  return (
    <span
      className="ui-status-icon"
      data-status={status}
      role="img"
      aria-label={label}
      title={label}
    >
      <Icon size={16} strokeWidth={stroke} aria-hidden />
    </span>
  );
}

export interface ChipProps extends ComponentPropsWithRef<'button'> {
  count?: number;
}

export function Chip({ className, type = 'button', count, children, ...props }: ChipProps) {
  return (
    <button {...props} className={`ui-chip ${className ?? ''}`} type={type}>
      {children}
      {count !== undefined && <span className="ui-chip-count">{count}</span>}
    </button>
  );
}

export function FilterChip({
  selected = false,
  ...props
}: Omit<ChipProps, 'aria-pressed'> & { selected?: boolean }) {
  return <Chip {...props} aria-pressed={selected} />;
}

interface CardOptions {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'ok' | 'bad';
  clickable?: boolean;
  className?: string;
}

export function Card<As extends ElementType = 'div'>({
  as,
  padding = 'md',
  variant = 'default',
  clickable,
  className,
  ...props
}: CardOptions & { as?: As } & Omit<ComponentPropsWithRef<As>, keyof CardOptions | 'as'>) {
  const Component = as ?? 'div';
  return (
    <Component
      {...props}
      className={`ui-card ${className ?? ''}`}
      data-padding={padding}
      data-variant={variant}
      data-clickable={clickable || undefined}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={`ui-card-header ${className ?? ''}`} />;
}

export interface DataTableProps extends ComponentPropsWithRef<'table'> {
  label?: string;
  mobileCards?: ReactNode;
}

export function DataTable({ label, mobileCards, className, ...props }: DataTableProps) {
  return (
    <>
      <div
        className="ui-card ui-data-table-wrap"
        data-stacked={mobileCards != null || undefined}
        role={label ? 'region' : undefined}
        aria-label={label}
        tabIndex={label ? 0 : undefined}
      >
        <table {...props} className={`ui-data-table ${className ?? ''}`} />
      </div>
      {mobileCards != null && <div className="ui-data-table-cards">{mobileCards}</div>}
    </>
  );
}

export function Kbd({ className, ...props }: ComponentPropsWithRef<'kbd'>) {
  return <kbd {...props} className={`ui-kbd ${className ?? ''}`} />;
}
