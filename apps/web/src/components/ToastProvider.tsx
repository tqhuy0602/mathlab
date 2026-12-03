import type { ReactNode } from 'react';
import { create } from 'zustand';
import * as Toast from '@radix-ui/react-toast';
import { X } from 'lucide-react';

export type ToastVariant = 'default' | 'ok' | 'warn' | 'bad';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastState {
  toasts: ToastItem[];
  push: (item: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (item) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-4), { ...item, id }] }));
  },
  dismiss: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));

export function toast(item: Omit<ToastItem, 'id'>): void {
  useToastStore.getState().push(item);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <Toast.Provider swipeDirection="right" duration={4000}>
      {children}
      {toasts.map((item) => (
        <Toast.Root
          key={item.id}
          open
          onOpenChange={(open) => {
            if (!open) dismiss(item.id);
          }}
          className="toast-root"
          data-variant={item.variant ?? 'default'}
        >
          <div>
            <Toast.Title className="toast-title">{item.title}</Toast.Title>
            {item.description && (
              <Toast.Description className="toast-desc">
                {item.description}
              </Toast.Description>
            )}
          </div>
          <Toast.Close asChild>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="Đóng thông báo"
            >
              <X size={15} strokeWidth={1.75} />
            </button>
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="toast-viewport" />
    </Toast.Provider>
  );
}
