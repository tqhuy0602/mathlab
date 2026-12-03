import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';

export interface FieldProps {
  htmlFor: string;
  label: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

export function Field({ htmlFor, label, children, hint, error }: FieldProps) {
  return (
    <div className="ui-field">
      <label className="ui-field-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <div id={`${htmlFor}-error`} className="ui-field-error" role="alert">
          {error}
        </div>
      ) : (
        hint && (
          <div id={`${htmlFor}-hint`} className="ui-field-hint">
            {hint}
          </div>
        )
      )}
    </div>
  );
}

interface ControlProps {
  size?: 'sm' | 'md';
  surface?: 'page' | 'card';
  success?: boolean;
}

export interface InputProps extends Omit<ComponentPropsWithRef<'input'>, 'size'>, ControlProps {
  leading?: ReactNode;
  trailing?: ReactNode;
  loading?: boolean;
}

export function Input({
  size = 'md',
  surface = 'page',
  success,
  loading,
  leading,
  trailing,
  className,
  ...props
}: InputProps) {
  const end = loading ? (
    <Loader2 size={14} strokeWidth={1.75} className="spin" aria-hidden />
  ) : (
    (trailing ?? (success && <Check size={14} strokeWidth={2} aria-hidden />))
  );

  return (
    <div className="ui-input-wrap">
      {leading && (
        <span className="ui-input-leading" aria-hidden>
          {leading}
        </span>
      )}
      <input
        {...props}
        className={`ui-input ${className ?? ''}`}
        aria-busy={loading || undefined}
        data-size={size}
        data-surface={surface}
        data-leading={!!leading}
        data-trailing={!!end}
        data-success={success}
      />
      {end && (
        <span className="ui-input-trailing" data-success={success}>
          {end}
        </span>
      )}
    </div>
  );
}

export interface TextareaProps extends ComponentPropsWithRef<'textarea'>, ControlProps {}

export function Textarea({
  className,
  size = 'md',
  surface = 'page',
  success,
  ...props
}: TextareaProps) {
  return (
    <textarea
      {...props}
      className={`ui-input ui-textarea ${className ?? ''}`}
      data-size={size}
      data-surface={surface}
      data-success={success}
    />
  );
}
