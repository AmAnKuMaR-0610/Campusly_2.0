import { useEffect, useState } from 'react';
import { Award, Eye, FileText, X } from 'lucide-react';
import { fetchStudentDocuments, getErrorMessage } from '../services/api';
import type { ActivityItem, ProctorStudent } from '../types';
import Dialog from './Dialog';
import DocumentPreview from './DocumentPreview';

const statusColors = {
  verified: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  pending: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  rejected: 'bg-rose-500/10 text-rose-800 dark:text-rose-300',
};

function documentDate(item: ActivityItem) {
  const label = item.certificateId ? 'Issued' : item.submittedAt ? 'Submitted' : 'Activity date';
  const date = new Date(item.submittedAt || item.date).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
  });
  return `${label} ${date}`;
}

export default function StudentDocuments({ student, onClose }: { student: ProctorStudent; onClose: () => void }) {
  const [documents, setDocuments] = useState<ActivityItem[] | null>(null);
  const [filter, setFilter] = useState('all');
  const [preview, setPreview] = useState<ActivityItem | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchStudentDocuments(student.id, controller.signal)
      .then((items) => { if (!controller.signal.aborted) setDocuments(items); })
      .catch((err) => { if (!controller.signal.aborted) setError(getErrorMessage(err)); });
    return () => controller.abort();
  }, [student.id, revision]);

  const rows = documents?.filter((item) => filter === 'all' || item.status === filter);
  return (
    <Dialog label={`Documents for ${student.name}`} onDismiss={onClose}
      className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-6">
      <section className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-[var(--surface)] shadow-2xl overflow-hidden">
        <header className="p-5 flex justify-between items-start gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-xl break-words">{student.name}</h2>
            <p className="text-sm text-[var(--text-secondary)] break-words">{student.usn || student.email} · {student.branch || 'Student'}</p>
          </div>
          <button aria-label="Close documents" onClick={onClose} className="p-2 rounded-full bg-[var(--surface-secondary)]">
            <X size={19} />
          </button>
        </header>
        <div className="flex flex-wrap gap-2 justify-between items-center px-5 pb-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-sm" aria-live="polite">Documents {rows && `(${rows.length})`}</h3>
          <select aria-label="Filter by verification status" className="campus-input rounded-lg text-sm py-2 px-3"
            value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div className="overflow-y-auto">
          {error ? (
            <p role="alert" className="p-6 text-sm">{error} <button className="underline" onClick={() => {
              setError('');
              setRevision((n) => n + 1);
            }}>Retry</button></p>
          ) : !rows ? <p role="status" className="p-6 text-sm">Loading documents…</p>
            : !rows.length ? (
              <p role="status" className="text-sm text-center p-8 text-[var(--text-secondary)]">
                {documents?.length ? 'No documents match this status.' : 'No documents have been shared yet.'}
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {rows.map((item) => (
                  <li key={item.id} className="px-5 py-4 flex items-start gap-3 sm:items-center">
                    <span className="hidden sm:block p-2.5 rounded-xl bg-[var(--surface-secondary)] text-[var(--accent)]">
                      {item.certificateId ? <Award size={21} /> : <FileText size={21} />}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <h4 className="text-sm font-bold break-words">{item.title}</h4>
                      <p className="text-xs text-[var(--text-secondary)]">{documentDate(item)} · {item.points} pts</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`capitalize rounded-full px-2 py-1 font-semibold ${statusColors[item.status]}`}>{item.status}</span>
                        {item.certificateId && <span>Event certificate</span>}
                      </div>
                      {item.rejectionReason && <p className="text-xs break-words">{item.rejectionReason}</p>}
                    </div>
                    <button type="button" onClick={() => setPreview(item)} aria-label={`Preview ${item.title}`}
                      className="flex items-center gap-1.5 px-3 py-2.5 rounded-full text-xs font-semibold text-[var(--accent)] border border-[var(--border)] hover:bg-[var(--surface-secondary)]">
                      <Eye size={15} /> Preview
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </section>
      {preview && <DocumentPreview item={preview} onClose={() => setPreview(null)} />}
    </Dialog>
  );
}
