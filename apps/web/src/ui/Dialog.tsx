import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { IconButton } from './Button';

export interface DialogContentProps extends Omit<
  ComponentPropsWithRef<typeof RadixDialog.Content>,
  'title'
> {
  title: ReactNode;
  description?: ReactNode;
  size?: 'md' | 'lg';
  placement?: 'center' | 'left';
  closeLabel?: string;
}

function DialogContent({
  title,
  description,
  size = 'md',
  placement = 'center',
  closeLabel = 'Đóng',
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="ui-dialog-overlay" />
      <RadixDialog.Content
        {...(description == null && { 'aria-describedby': undefined })}
        {...props}
        className={`ui-dialog ${className ?? ''}`}
        data-size={size}
        data-placement={placement}
      >
        <div className="ui-dialog-header">
          <RadixDialog.Title className="ui-dialog-title">{title}</RadixDialog.Title>
          <RadixDialog.Close asChild>
            <IconButton aria-label={closeLabel}>
              <X size={17} strokeWidth={1.75} aria-hidden />
            </IconButton>
          </RadixDialog.Close>
        </div>
        {description != null && (
          <RadixDialog.Description className="ui-dialog-description">
            {description}
          </RadixDialog.Description>
        )}
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

function DialogFooter({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={`ui-dialog-footer ${className ?? ''}`} />;
}

export const Dialog = {
  Root: RadixDialog.Root,
  Trigger: RadixDialog.Trigger,
  Content: DialogContent,
  Close: RadixDialog.Close,
  Footer: DialogFooter,
};
