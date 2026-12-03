import * as RadixToast from '@radix-ui/react-toast';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { IconButton } from './Button';

export type ToastVariant = 'default' | 'ok' | 'warn' | 'bad';

export interface ToastProps {
  title: string;
  description?: string;
  variant?: ToastVariant;
  onOpenChange: (open: boolean) => void;
}

const icons = { default: Info, ok: CheckCircle2, warn: AlertTriangle, bad: XCircle };

export function Toast({ title, description, variant = 'default', onOpenChange }: ToastProps) {
  const Icon = icons[variant];
  return (
    <RadixToast.Root
      open
      onOpenChange={onOpenChange}
      duration={variant === 'bad' ? 6000 : 4000}
      className="ui-toast"
      data-variant={variant}
    >
      <Icon size={16} strokeWidth={1.75} className="ui-toast-icon" aria-hidden />
      <div className="ui-toast-copy">
        <RadixToast.Title className="ui-toast-title">{title}</RadixToast.Title>
        {description && (
          <RadixToast.Description className="ui-toast-description">
            {description}
          </RadixToast.Description>
        )}
      </div>
      <RadixToast.Close asChild>
        <IconButton size="sm" aria-label="Đóng thông báo">
          <X size={15} strokeWidth={1.75} aria-hidden />
        </IconButton>
      </RadixToast.Close>
    </RadixToast.Root>
  );
}
