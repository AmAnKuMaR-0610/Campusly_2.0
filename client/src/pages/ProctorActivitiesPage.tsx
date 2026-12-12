import Dialog from '../components/Dialog';
import { useEffect, useState } from 'react';
import {
  FileCheck2,
  Eye,
  Check,
  X,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  decideProctorActivityApi,
  fetchActivityProofPreview,
  fetchProctorPendingActivities,
  getErrorMessage,
} from '../services/api';
import type { PendingActivityItem } from '../types';
import { useToast } from '../context/ToastContext';

export default function ProctorActivitiesPage() {
  const { showToast } = useToast();

  const [activities, setActivities] = useState<PendingActivityItem[]>([]);
  const [pointsDraft, setPointsDraft] = useState<Record<string, number>>({});
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [proofPreview, setProofPreview] = useState<{
    title: string;
    url: string;
    mime: string | null;
    revoke?: () => void;
  } | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingActivityItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchProctorPendingActivities(page, 15)
      .then((res) => {
        if (!active) return;
        setActivities(res.activities);
        setTotalPages(res.totalPages);
        if (page > res.totalPages) setPage(res.totalPages);
        const draft: Record<string, number> = {};
        for (const a of res.activities) draft[a.id] = a.points;
        setPointsDraft(draft);
        setError('');
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, revision]);

  const setActPoints = (id: string, val: number) => {
    const clamped = Math.max(0, Math.min(50, Math.floor(Number.isNaN(val) ? 0 : val)));
    setPointsDraft((prev) => ({ ...prev, [id]: clamped }));
  };

  const handlePreviewProof = async (act: PendingActivityItem) => {
    setLoadingProofId(act.id);
    try {
      const res = await fetchActivityProofPreview(act.id);
      setProofPreview({ title: `${act.student.name} — ${act.title}`, ...res });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoadingProofId(null);
    }
  };

  const handleVerify = async (act: PendingActivityItem) => {
    setBusyId(act.id);
    const pts = pointsDraft[act.id] ?? act.points;
    try {
      await decideProctorActivityApi(act.id, { status: 'verified', points: pts });
      showToast(`Verified "${act.title}" (+${pts} pts)`, 'success');
      setLoading(true);
      setRevision((n) => n + 1);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || rejectReason.trim().length < 3) {
      showToast('Please enter a short rejection reason', 'error');
      return;
    }
    setBusyId(rejectTarget.id);
    try {
      await decideProctorActivityApi(rejectTarget.id, {
        status: 'rejected',
        reason: rejectReason.trim(),
      });
      showToast(`Rejected "${rejectTarget.title}"`, 'info');
      setLoading(true);
      setRevision((n) => n + 1);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="campus-card p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="p-1.5 rounded-lg bg-emerald-800 text-white">
            <FileCheck2 size={16} />
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
            Student Activity Verification
          </h1>
        </div>
        <p className="text-xs font-mono text-[var(--text-secondary)]">
          Inspect uploaded proof certificates (signed private access), adjust awarded points, or reject with feedback.
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 campus-card animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-800 dark:text-rose-300 font-bold">
          {error}
          <button className="ml-3 underline" onClick={() => { setLoading(true); setRevision((n) => n + 1); }}>Retry</button>
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div className="campus-card p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
          No activity proofs awaiting review.
        </div>
      )}

      <div className="space-y-4">
        {!loading && !error && activities.map((act) => {
          const pts = pointsDraft[act.id] ?? act.points;
          return (
            <div
              key={act.id}
              className="campus-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 font-bold">
                    {act.student.name} ({act.student.usn ?? act.student.email})
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border)]">
                    {act.category}
                  </span>
                  <span className="text-[var(--text-secondary)]">{act.date}</span>
                </div>
                <h3 className="font-display font-bold text-base text-[var(--text-primary)]">{act.title}</h3>
                <p className="text-xs font-mono text-[var(--text-secondary)]">
                  Role: {act.role ?? 'Participant'} • Claimed: +{act.points} pts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {act.hasProof ? (
                  <button
                    type="button"
                    disabled={loadingProofId === act.id}
                    onClick={() => handlePreviewProof(act)}
                    className="px-3.5 py-2 rounded-full campus-btn-secondary font-mono text-xs font-bold flex items-center gap-1.5"
                  >
                    <Eye size={13} />
                    {loadingProofId === act.id ? 'Loading…' : 'Preview Proof'}
                  </button>
                ) : (
                  <span className="text-xs font-mono text-[var(--text-secondary)] italic">No file attached</span>
                )}

                <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] overflow-hidden">
                  <button aria-label="Decrease points"
                    type="button"
                    onClick={() => setActPoints(act.id, pts - 1)}
                    className="px-2.5 py-1.5 hover:bg-[var(--surface)] border-r border-[var(--border)] text-[var(--text-primary)]"
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    aria-label="Final points" type="number"
                    min={0}
                    max={50}
                    value={pts}
                    onChange={(e) => setActPoints(act.id, Number(e.target.value))}
                    className="w-11 text-center font-mono text-xs font-black bg-transparent py-1 text-[var(--text-primary)] focus:outline-none"
                  />
                  <button aria-label="Increase points"
                    type="button"
                    onClick={() => setActPoints(act.id, pts + 1)}
                    className="px-2.5 py-1.5 hover:bg-[var(--surface)] border-l border-[var(--border)] text-[var(--text-primary)]"
                  >
                    <Plus size={12} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === act.id}
                  onClick={() => {
                    setRejectReason('');
                    setRejectTarget(act);
                  }}
                  className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-500/40 rounded-full font-mono text-xs font-bold flex items-center gap-1"
                >
                  <X size={13} /> Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === act.id}
                  onClick={() => handleVerify(act)}
                  className="px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full font-mono text-xs font-bold flex items-center gap-1"
                >
                  <Check size={13} /> Verify
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 font-mono text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3.5 py-1.5 rounded-full campus-btn-secondary font-bold disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="font-bold text-[var(--text-primary)]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3.5 py-1.5 rounded-full campus-btn-secondary font-bold disabled:opacity-40 flex items-center gap-1"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Proof Preview Modal */}
      {proofPreview && (
        <Dialog label="Review proof"
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onDismiss={() => {
            proofPreview.revoke?.();
            setProofPreview(null);
          }}
        >
          <div
            className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[var(--surface-secondary)] border-b border-[var(--border)] flex items-center justify-between">
              <span className="font-mono text-xs font-bold truncate">{proofPreview.title}</span>
              <button aria-label="Close"
                type="button"
                onClick={() => {
                  proofPreview.revoke?.();
                  setProofPreview(null);
                }}
                className="p-1.5 rounded-full campus-btn-secondary"
              >
                <X size={13} />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto bg-[var(--surface-secondary)] flex items-center justify-center">
              {proofPreview.mime === 'application/pdf' ? (
                <iframe
                  src={proofPreview.url}
                  title={proofPreview.title}
                  className="w-full h-[65vh] border border-[var(--border)] rounded-xl bg-white"
                />
              ) : (
                <img
                  src={proofPreview.url}
                  alt={proofPreview.title}
                  className="max-h-[65vh] w-auto object-contain rounded-xl border border-[var(--border)]"
                />
              )}
            </div>
          </div>
        </Dialog>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <Dialog label="Reject activity"
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onDismiss={() => setRejectTarget(null)}
        >
          <div
            className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
              Reject Activity: {rejectTarget.title}
            </h3>
            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs font-mono">
              <textarea aria-label="Rejection reason"
                required
                minLength={3}
                rows={3}
                placeholder="Reason (e.g., certificate blurry or missing student USN)…"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-full campus-btn-secondary font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget.id}
                  className="px-4 py-2 bg-rose-800 hover:bg-rose-700 text-white rounded-full font-bold"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </div>
  );
}
