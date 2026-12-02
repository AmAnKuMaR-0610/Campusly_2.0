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
  }, [page]);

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
      setActivities((prev) => prev.filter((a) => a.id !== act.id));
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
      setActivities((prev) => prev.filter((a) => a.id !== rejectTarget.id));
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
      <div className="bg-[#FFFDF5] dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] p-5 shadow-[3px_3px_0px_#2b2622]">
        <div className="flex items-center gap-2 mb-1">
          <span className="p-1.5 rounded-[4px] bg-emerald-600 text-white">
            <FileCheck2 size={16} />
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-ink dark:text-white">
            Student Activity Verification
          </h1>
        </div>
        <p className="text-xs font-mono text-zinc-500">
          Inspect uploaded proof certificates (signed private access), adjust awarded points, or reject with feedback.
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold">
          {error}
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-xs font-mono text-zinc-500">
          All student activity proofs have been verified!
        </div>
      )}

      <div className="space-y-4">
        {activities.map((act) => {
          const pts = pointsDraft[act.id] ?? act.points;
          return (
            <div
              key={act.id}
              className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-300 font-bold">
                    {act.student.name} ({act.student.usn ?? act.student.email})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-canvas dark:bg-zinc-800 border border-zinc-300">
                    {act.category}
                  </span>
                  <span className="text-zinc-500">{act.date}</span>
                </div>
                <h3 className="font-bold text-base text-ink dark:text-zinc-100">{act.title}</h3>
                <p className="text-xs font-mono text-zinc-500">
                  Role: {act.role ?? 'Participant'} • Claimed: +{act.points} pts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {act.hasProof ? (
                  <button
                    type="button"
                    disabled={loadingProofId === act.id}
                    onClick={() => handlePreviewProof(act)}
                    className="px-3 py-2 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-800 font-mono text-xs font-bold flex items-center gap-1.5 hover:bg-zinc-50"
                  >
                    <Eye size={13} />
                    {loadingProofId === act.id ? 'Loading…' : 'Preview Proof'}
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-zinc-400 italic">No file attached</span>
                )}

                <div className="inline-flex items-center rounded-[6px] border-[1.5px] border-ink bg-[#FFFDF5] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActPoints(act.id, pts - 1)}
                    className="px-2 py-1.5 hover:bg-zinc-200 border-r border-ink/25 text-ink"
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={pts}
                    onChange={(e) => setActPoints(act.id, Number(e.target.value))}
                    className="w-11 text-center font-mono text-xs font-black bg-transparent py-1 text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setActPoints(act.id, pts + 1)}
                    className="px-2 py-1.5 hover:bg-zinc-200 border-l border-ink/25 text-ink"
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
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border-[1.5px] border-rose-600 rounded-[6px] font-mono text-xs font-bold flex items-center gap-1"
                >
                  <X size={13} /> Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === act.id}
                  onClick={() => handleVerify(act)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] font-mono text-xs font-bold flex items-center gap-1"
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
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white font-bold disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="font-bold">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white font-bold disabled:opacity-40 flex items-center gap-1"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Proof Preview Modal */}
      {proofPreview && (
        <div
          className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            proofPreview.revoke?.();
            setProofPreview(null);
          }}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink flex items-center justify-between">
              <span className="font-mono text-xs font-bold truncate">{proofPreview.title}</span>
              <button
                type="button"
                onClick={() => {
                  proofPreview.revoke?.();
                  setProofPreview(null);
                }}
                className="p-1 border border-ink rounded-[4px] bg-white"
              >
                <X size={13} />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto bg-zinc-100 dark:bg-zinc-950 flex items-center justify-center">
              {proofPreview.mime === 'application/pdf' ? (
                <iframe
                  src={proofPreview.url}
                  title={proofPreview.title}
                  className="w-full h-[65vh] border border-zinc-300 rounded"
                />
              ) : (
                <img
                  src={proofPreview.url}
                  alt={proofPreview.title}
                  className="max-h-[65vh] w-auto object-contain rounded border border-zinc-300"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
              Reject Activity: {rejectTarget.title}
            </h3>
            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs font-mono">
              <textarea
                required
                minLength={3}
                rows={3}
                placeholder="Reason (e.g., certificate blurry or missing student USN)…"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 border-[1.5px] border-ink rounded-[6px] bg-white font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget.id}
                  className="px-4 py-2 bg-rose-600 text-white border-[1.5px] border-ink rounded-[6px] font-bold"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
