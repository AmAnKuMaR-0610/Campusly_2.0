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
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : variant === 'warning'
      ? 'bg-amber-500 hover:bg-amber-600 text-[#2b2622]'
      : 'bg-[#c2553a] hover:bg-[#a83f26] text-white';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink dark:text-zinc-100">
            <AlertTriangle size={15} className="text-amber-600" />
            <span>{title}</span>
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="p-1 rounded-[4px] border border-ink bg-white dark:bg-zinc-700 text-ink dark:text-zinc-100 hover:bg-zinc-100"
          >
            <X size={13} />
          </button>
        </div>

        <div className="p-5 text-xs font-mono text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
          {description}
        </div>

        <div className="px-5 py-3 bg-zinc-50 dark:bg-zinc-800/60 border-t border-zinc-200 dark:border-zinc-700 flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-mono font-bold border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-800 text-ink dark:text-zinc-100 hover:bg-zinc-100"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-mono font-bold border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] disabled:opacity-60 ${confirmStyle}`}
          >
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
