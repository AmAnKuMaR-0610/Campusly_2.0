import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ToastList } from '../context/ToastContext';

interface DialogProps {
  label: string;
  children: ReactNode;
  className: string;
  onDismiss: () => void;
}

export default function Dialog({ label, children, className, onDismiss }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onDismiss(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onDismiss(); }}
    >
      {children}
      <ToastList />
    </dialog>
  );
}
