import Dialog from './Dialog';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const confirmStyle =
    variant === 'danger'
      ? 'bg-rose-800 hover:bg-rose-700 text-white'
      : variant === 'warning'
      ? 'bg-amber-500 hover:bg-amber-600 text-[#29252A]'
      : 'bg-[var(--action)] hover:opacity-95 text-white';

  return (
    <Dialog label={title}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onDismiss={() => { if (!loading) onCancel(); }}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[var(--surface-secondary)] border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            <AlertTriangle size={15} className="text-amber-500" />
            <span>{title}</span>
          </div>
          <button aria-label="Close"
            onClick={onCancel}
            disabled={loading}
            className="p-1.5 rounded-full campus-btn-secondary"
          >
            <X size={13} />
          </button>
        </div>

        <div className="p-5 text-xs font-mono text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
          {description}
        </div>

        <div className="px-5 py-3.5 bg-[var(--surface-secondary)]/60 border-t border-[var(--border)] flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-mono font-bold rounded-full campus-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-full disabled:opacity-60 ${confirmStyle}`}
          >
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
