import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Tooltip } from './Tooltip';

type NativeButtonProps = ComponentPropsWithRef<'button'>;

export interface ButtonProps extends NativeButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ui-button ${className ?? ''}`}
      data-variant={variant}
      data-size={size}
      data-loading-slot={(!icon && loading !== undefined) || undefined}
    >
      {(icon || loading !== undefined) && (
        <span className="ui-button-icon" aria-hidden>
          {loading && <Loader2 size={14} strokeWidth={1.75} className="spin ui-button-spinner" />}
          {icon && <span data-loading={loading}>{icon}</span>}
        </span>
      )}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<NativeButtonProps, 'aria-label'> {
  'aria-label': string;
  tooltip?: ReactNode;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'outline';
  loading?: boolean;
  children: ReactNode;
}

export function IconButton({
  'aria-label': ariaLabel,
  tooltip,
  size = 'md',
  variant = 'ghost',
  loading = false,
  disabled,
  className,
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip content={tooltip ?? ariaLabel}>
      <button
        {...props}
        type={type}
        disabled={disabled || loading}
        aria-label={ariaLabel}
        aria-busy={loading || undefined}
        className={`ui-icon-button ${className ?? ''}`}
        data-variant={variant}
        data-size={size}
      >
        {loading ? <Loader2 size={14} strokeWidth={1.75} className="spin" aria-hidden /> : children}
      </button>
    </Tooltip>
  );
}
