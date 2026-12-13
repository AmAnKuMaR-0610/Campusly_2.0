import { AlertCircle, RefreshCw } from 'lucide-react';

interface PageLoadErrorProps {
  section: string;
  message: string;
  onRetry: () => void;
}

export default function PageLoadError({ section, message, onRetry }: PageLoadErrorProps) {
  const explanation = message === 'Internal server error'
    ? 'The server couldn’t load this information. Try again, or contact your campus administrator if the problem continues.'
    : message;

  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:py-10 text-center">
      <div role="alert" className="mx-auto max-w-md space-y-2">
        <AlertCircle size={24} aria-hidden="true" className="mx-auto text-[var(--accent)]" />
        <h2 className="text-lg font-bold">{section} is unavailable</h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{explanation}</p>
      </div>
      <button type="button" onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--action)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
        <RefreshCw size={15} aria-hidden="true" /> Retry
      </button>
    </div>
  );
}
