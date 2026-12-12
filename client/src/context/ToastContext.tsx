import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toasts: ToastItem[];
  dismiss: (id: string) => void;
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ showToast, toasts, dismiss }), [showToast, toasts, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastList />
    </ToastContext.Provider>
  );
}

export function ToastList() {
  const { toasts, dismiss } = useToast();
  const styles: Record<ToastType, { bg: string; icon: typeof Info }> = {
    success: { bg: 'bg-emerald-50 text-emerald-950 border-emerald-600', icon: CheckCircle2 },
    error: { bg: 'bg-rose-50 text-rose-950 border-rose-600', icon: XCircle },
    warning: { bg: 'bg-amber-50 text-amber-950 border-amber-500', icon: AlertTriangle },
    info: { bg: 'bg-white text-[#2b2622] border-[#2b2622]', icon: Info },
  };

  return (
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none no-print"
      >
        {toasts.map((t) => {
          const { bg, icon: Icon } = styles[t.type];
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-[6px] border-[1.5px] shadow-[3px_3px_0px_#2b2622] text-xs font-mono font-bold ${bg}`}
            >
              <Icon size={15} className="shrink-0 mt-0.5" />
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="p-0.5 opacity-60 hover:opacity-100"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
