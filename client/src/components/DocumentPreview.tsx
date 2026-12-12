import { lazy, Suspense, useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { fetchActivityProofPreview, getErrorMessage } from '../services/api';
import type { ActivityItem } from '../types';
import Dialog from './Dialog';

const PdfPreview = lazy(() => import('./PdfPreview'));
type Preview = Awaited<ReturnType<typeof fetchActivityProofPreview>>;

export default function DocumentPreview({ item, onClose }: { item: ActivityItem; onClose: () => void }) {
  const [file, setFile] = useState<Preview | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let revoke: Preview['revoke'];
    fetchActivityProofPreview(item.id, true).then((result) => {
      if (!active) return result.revoke?.();
      revoke = result.revoke;
      setFile(result);
    }).catch((err) => { if (active) setError(getErrorMessage(err)); });
    return () => {
      active = false;
      revoke?.();
    };
  }, [item.id, retry]);

  const pdf = file?.mime === 'application/pdf';
  const extension = pdf ? 'pdf' : file?.mime?.split('/')[1]?.split('+')[0] || 'jpg';

  return (
    <Dialog label="Document preview" onDismiss={onClose}
      className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[var(--surface)] rounded-2xl overflow-hidden shadow-xl">
        <header className="flex items-center justify-between gap-3 p-4 border-b border-[var(--border)]">
          <div className="min-w-0">
            <h2 className="font-bold text-base break-words">{item.title}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{item.category} · {item.points} pts · <span className="capitalize">{item.status}</span></p>
          </div>
          <button type="button" aria-label="Close preview" onClick={onClose} className="p-2 rounded-full bg-[var(--surface-secondary)]">
            <X size={19} />
          </button>
        </header>
        <div className="bg-[var(--surface-secondary)] p-3 sm:p-5 overflow-y-auto text-sm text-center">
          {error ? (
            <p role="alert">{error} <button className="underline" onClick={() => { setError(''); setRetry((n) => n + 1); }}>Retry</button></p>
          ) : !file ? <p role="status">Loading document…</p> : pdf ? (
            <Suspense fallback={<p role="status">Opening PDF…</p>}>
              <PdfPreview url={file.url} title={item.title} />
            </Suspense>
          ) : (
            <img src={file.url} alt={item.title} className="mx-auto max-h-[64dvh] max-w-full rounded-lg object-contain" />
          )}
        </div>
        {file && (
          <footer className="p-4 flex flex-wrap items-center gap-3">
            {item.certificateId && <p className="text-xs text-[var(--text-secondary)] break-all">Certificate ID · {item.certificateId}</p>}
            <a href={file.url} download={`Campusly-${item.id}.${extension}`}
              className="ml-auto inline-flex items-center gap-2 text-sm font-semibold text-white bg-[var(--action)] rounded-full px-4 py-2.5">
              <Download size={16} /> Download{pdf ? ' PDF' : ''}
            </a>
          </footer>
        )}
      </div>
    </Dialog>
  );
}
