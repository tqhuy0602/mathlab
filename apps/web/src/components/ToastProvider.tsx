import type { ReactNode } from 'react';
import { create } from 'zustand';
import * as RadixToast from '@radix-ui/react-toast';
import { Toast, type ToastVariant } from '../ui/Toast';

export type { ToastVariant } from '../ui/Toast';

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
    <RadixToast.Provider swipeDirection="right" duration={4000} label="Thông báo">
      {children}
      {toasts.map((item) => (
        <Toast
          key={item.id}
          title={item.title}
          description={item.description}
          variant={item.variant}
          onOpenChange={(open) => {
            if (!open) dismiss(item.id);
          }}
        />
      ))}
      <RadixToast.Viewport className="ui-toast-viewport" label="Thông báo ({hotkey})" />
    </RadixToast.Provider>
  );
}
