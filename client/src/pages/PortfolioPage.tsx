import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  Trash2,
  X,
  UploadCloud,
  Eye,
} from 'lucide-react';
import {
  deleteActivityApi,
  fetchActivityProofPreview,
  fetchPortfolio,
  getErrorMessage,
  submitActivityApi,
} from '../services/api';
import type { ActivityItem, PortfolioData } from '../types';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';

export default function PortfolioPage() {
  const { showToast } = useToast();

  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Technical');
  const [role, setRole] = useState('Participant');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [points, setPoints] = useState(10);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ActivityItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [proofPreview, setProofPreview] = useState<{
    title: string;
    url: string;
    mime: string | null;
    revoke?: () => void;
  } | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPortfolio();
      setPortfolio(data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchPortfolio()
      .then((data) => {
        if (!active) return;
        setPortfolio(data);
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
  }, []);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setProofFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Proof file must be 5 MB or smaller', 'error');
      e.target.value = '';
      return;
    }
    setProofFile(file);
  };

  const handleSubmitActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitActivityApi({
        title: title.trim(),
        category,
        role: role.trim() || 'Participant',
        date,
        points: Number(points),
        proofFile,
      });
      showToast('Activity submitted for proctor verification', 'success');
      setShowSubmitModal(false);
      setTitle('');
      setRole('Participant');
      setPoints(10);
      setProofFile(null);
      await loadPortfolio();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewProof = async (act: ActivityItem) => {
    setLoadingProofId(act.id);
    try {
      const res = await fetchActivityProofPreview(act.id);
      setProofPreview({ title: act.title, ...res });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoadingProofId(null);
    }
  };

  const closeProofPreview = () => {
    proofPreview?.revoke?.();
    setProofPreview(null);
  };

  const handleDeleteActivity = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActivityApi(deleteTarget.id);
      showToast('Submission removed', 'info');
      setDeleteTarget(null);
      await loadPortfolio();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalPoints = portfolio?.totalPoints ?? 0;
  const requiredPoints = portfolio?.requiredPoints ?? 100;
  const pendingPoints = portfolio?.pendingPoints ?? 0;
  const pct = Math.min(100, Math.round((totalPoints / requiredPoints) * 100));
  const categoryEntries = Object.entries(portfolio?.byCategory ?? {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100">
            Activity Points &amp; Portfolio
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Autonomous college &amp; VTU AICTE activity points verification ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="bg-[#c2553a] hover:bg-[#a83f26] text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] px-3.5 py-2 font-mono text-xs font-bold flex items-center gap-1.5"
          >
            <Plus size={14} /> Submit Activity &amp; Proof
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-ink text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] px-4 py-2 font-mono text-xs font-bold flex items-center gap-2 hover:bg-zinc-800"
          >
            <FileText size={14} /> Export Audit Dossier
          </button>
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-36 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse" />
          <div className="h-36 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse md:col-span-2" />
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load portfolio: {error}</span>
          <button onClick={loadPortfolio} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && portfolio && (
        <>
          {/* Progress Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFDF5] dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-5">
              <span className="text-[10px] font-mono font-bold tracking-wider text-amber-800 dark:text-amber-300 uppercase flex items-center gap-1">
                <Award size={14} /> Degree Milestone
              </span>
              <div className="text-3xl font-black mt-2 text-ink dark:text-zinc-100">
                {totalPoints}{' '}
                <span className="text-sm font-bold text-zinc-500">/ {requiredPoints} PTS</span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-2.5 rounded-full border border-ink mt-3 overflow-hidden">
                <div className="bg-[#c2553a] h-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-2 font-semibold">
                {portfolio.pointsToGo} points needed before graduation
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-5 md:col-span-2 flex flex-col justify-between">
              <span className="text-xs font-mono font-bold text-ink dark:text-zinc-100">
                Verified Category Distribution
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3 text-center">
                {categoryEntries.length > 0 ? (
                  categoryEntries.map(([cat, pts]) => (
                    <div
                      key={cat}
                      className="p-2.5 border border-zinc-200 dark:border-zinc-700 rounded-[4px] bg-canvas dark:bg-zinc-800"
                    >
                      <span className="block text-base font-black text-ink dark:text-zinc-100">
                        {pts} pts
                      </span>
                      <span className="block text-[10px] font-mono text-zinc-500 truncate">
                        {cat}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 p-2.5 border border-dashed border-zinc-300 rounded-[4px] text-xs font-mono text-zinc-500">
                    No verified category points recorded yet.
                  </div>
                )}

                <div className="p-2.5 border border-amber-300 rounded-[4px] bg-amber-50/70">
                  <span className="block text-base font-black text-amber-950">
                    {pendingPoints} pts
                  </span>
                  <span className="block text-[10px] font-mono text-amber-800">Pending Review</span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                {totalPoints >= requiredPoints
                  ? '✓ Graduation activity requirement fulfilled!'
                  : `• ${categoryEntries.length} verified domain(s) logged on ledger`}
              </span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] overflow-hidden">
            <div className="px-6 py-4 border-b-[1.5px] border-ink bg-canvas dark:bg-zinc-800 flex justify-between items-center">
              <span className="font-mono text-xs font-bold">Activity Participation Ledger</span>
              <span className="text-[11px] font-mono text-zinc-500">
                {portfolio.activities.length} Records
              </span>
            </div>

            {portfolio.activities.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-zinc-500">
                No activity records yet. Participate in events or submit an off-platform certificate!
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {portfolio.activities.map((act) => (
                  <div
                    key={act.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                  >
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-ink dark:text-zinc-100">{act.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-mono">
                        <span>{act.category}</span>
                        <span>•</span>
                        <span>{act.date}</span>
                        <span>•</span>
                        <span className="font-semibold text-ink dark:text-zinc-200">
                          Role: {act.role ?? 'Participant'}
                        </span>
                      </div>
                      {act.status === 'rejected' && act.rejectionReason && (
                        <p className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded-[4px] mt-1">
                          Rejection reason: {act.rejectionReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <span className="font-mono font-bold text-xs px-2.5 py-1 border border-ink rounded-[4px] bg-[#EDF9F3] text-emerald-950">
                        +{act.points} Pts
                      </span>

                      {act.hasProof && (
                        <button
                          type="button"
                          disabled={loadingProofId === act.id}
                          onClick={() => handleViewProof(act)}
                          className="text-[11px] font-mono font-bold px-2.5 py-1 border border-ink rounded-[4px] bg-white dark:bg-zinc-800 hover:bg-zinc-100 flex items-center gap-1 no-print"
                        >
                          <Eye size={12} />
                          {loadingProofId === act.id ? 'Loading…' : 'View Proof'}
                        </button>
                      )}

                      {act.status === 'verified' ? (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 font-bold">
                          <CheckCircle2 size={14} /> Verified
                        </span>
                      ) : act.status === 'rejected' ? (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-rose-600 font-bold">
                          <XCircle size={14} /> Rejected
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-amber-700 font-bold">
                          <Clock size={14} /> Pending
                        </span>
                      )}

                      {act.status !== 'verified' && (
                        <button
                          type="button"
                          title="Delete submission"
                          onClick={() => setDeleteTarget(act)}
                          className="p-1.5 border border-zinc-300 rounded-[4px] hover:border-rose-500 hover:bg-rose-50 text-rose-600 no-print"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Submit Activity + Proof Modal */}
      {showSubmitModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowSubmitModal(false)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                Submit Off-Platform Activity
              </span>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="p-1 border border-ink rounded-[4px] bg-white dark:bg-zinc-700"
              >
                <X size={13} />
              </button>
            </div>

            <form onSubmit={handleSubmitActivity} className="p-5 space-y-4 text-xs font-mono">
              <div>
                <label className="block font-bold mb-1">Activity / Certificate Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g., Smart India Hackathon Finalist"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Social Service">Social Service</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Sports">Sports</option>
                    <option value="Club Activity">Club Activity</option>
                    <option value="Entrepreneurship">Entrepreneurship</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Role</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Completion Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Claimed Points (1–50) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">
                  Proof Certificate (PDF, JPG, PNG, WebP • Max 5 MB)
                </label>
                <label className="flex items-center justify-center gap-2 p-3 border-[1.5px] border-dashed border-ink rounded-[6px] bg-canvas dark:bg-zinc-800 cursor-pointer hover:bg-zinc-100">
                  <UploadCloud size={16} className="text-[#c2553a]" />
                  <span className="truncate">
                    {proofFile ? proofFile.name : 'Choose certificate file…'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-800 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#c2553a] text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] font-bold disabled:opacity-60"
                >
                  {submitting ? 'Uploading…' : 'Submit for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof Preview Modal */}
      {proofPreview && (
        <div
          className="fixed inset-0 z-[60] bg-ink/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeProofPreview}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink flex items-center justify-between">
              <span className="font-mono text-xs font-bold truncate">{proofPreview.title} — Proof</span>
              <button
                type="button"
                onClick={closeProofPreview}
                className="p-1 border border-ink rounded-[4px] bg-white dark:bg-zinc-700"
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

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Remove Activity Submission"
        description={`Delete "${deleteTarget?.title}" from your ledger?`}
        confirmLabel="Remove"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteActivity}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
