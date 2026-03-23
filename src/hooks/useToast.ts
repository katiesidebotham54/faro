import { create } from 'zustand';
import { ToastType } from '@/components/Toast';

interface ToastEntry {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastStore {
  toasts: ToastEntry[];
  show: (message: string, type?: ToastType, duration?: number) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastStore>(set => ({
  toasts: [],
  show: (message, type = 'error', duration) => {
    const id = Math.random().toString(36).slice(2);
    set(s => ({ toasts: [...s.toasts, { id, message, type, duration }] }));
  },
  dismiss: id => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}));

/** Convenience hook — returns only the `show` function */
export const useToast = () => useToastStore(s => s.show);
