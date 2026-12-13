import { campusDate } from '../utils/campusDate';
import Dialog from '../components/Dialog';
import PageLoadError from '../components/PageLoadError';
import DocumentPreview from '../components/DocumentPreview';
import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Plus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  X,
  Upload,
  ExternalLink,
} from 'lucide-react';
import {
  fetchActivityProofPreview,
  fetchPortfolio,
  getErrorMessage,
  uploadCertificateApi,
} from '../services/api';
import type { ActivityItem, PortfolioData } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatFileSize, validateCertificateFile } from '../utils/fileValidation';

function ProofThumbnail({ item }: { item: ActivityItem }) {
  const [failed, setFailed] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [mime, setMime] = useState<string | null>(item.proofMime ?? null);

  useEffect(() => {
    let active = true;
    let revokeFn: (() => void) | undefined;
    if (!item.hasProof || item.proofMime === 'application/pdf') return;

    fetchActivityProofPreview(item.id)
      .then((res) => {
        if (!active) {
          res.revoke?.();
          return;
        }
        revokeFn = res.revoke;
        setSrc(res.url);
        setMime(res.mime);
      })
      .catch(() => { if (active) setFailed(true); });

    return () => {
      active = false;
      revokeFn?.();
    };
  }, [item.id, item.hasProof, item.proofMime]);

  if (!src || mime === 'application/pdf') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-secondary)] text-[var(--text-secondary)] gap-1.5">
        <FileText size={26} />
        <span className="text-xs font-mono uppercase">
          {mime === 'application/pdf' ? 'PDF Document' : failed ? 'Preview unavailable' : 'Loading preview...'}
        </span>
      </div>
    );
  }

  return <img src={src} alt={item.title} className="w-full h-full object-cover" />;
}

export default function PortfolioPage() {
  const { showToast } = useToast();
  const { user, refreshUser } = useAuth();

  const [data, setData] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Technical',
    role: 'Participant',
    date: campusDate(),
    points: 10,
  });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const proofInputRef = useRef<HTMLInputElement>(null);

  const handleCertPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateCertificateFile(file);
    if (err) {
      setUploadError(err);
      e.target.value = '';
      return;
    }
    setUploadError('');
    setProofFile(file);
  };

  const clearCertFile = () => {
    setProofFile(null);
    setUploadError('');
    if (proofInputRef.current) proofInputRef.current.value = '';
  };

  const [preview, setPreview] = useState<ActivityItem | null>(null);

  const [revision, setRevision] = useState(0);
  const reloadPortfolio = () => {
    setLoading(true);
    setRevision((value) => value + 1);
  };

  const userId = user?.id;
  useEffect(() => {
    let active = true;
    let busy = false;
    const sync = async (initial = false) => {
      if (busy || (!initial && document.hidden)) return;
      busy = true;
      try {
        const res = await fetchPortfolio();
        if (!active) return;
        setData(res);
        setError('');
        const latest = res.certificates.filter((c) => c.certificateId)
          .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))[0];
        const key = `campusly_certificate_${userId}`;
        if (latest?.certificateId && localStorage.getItem(key) !== latest.certificateId) {
          localStorage.setItem(key, latest.certificateId);
          showToast(`Your certificate for ${latest.title} is ready in Certificates & Scans.`, 'success');
          void refreshUser().catch(() => {});
        }
      } catch (err) {
        if (active && initial) setError(getErrorMessage(err));
      } finally {
        busy = false;
        if (active) setLoading(false);
      }
    };
    void sync(true);
    const onFocus = () => { void sync(); };
    const timer = window.setInterval(onFocus, 20000);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, showToast, refreshUser, revision]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (!proofFile) {
      setUploadError('Please attach a certificate PDF, JPG, or PNG file (max 2 MB)');
      return;
    }
    const err = validateCertificateFile(proofFile);
    if (err) {
      setUploadError(err);
      return;
    }
    setSubmitting(true);
    try {
      await uploadCertificateApi({ ...form, proofFile });
      showToast('Certificate uploaded and queued for Proctor verification', 'success');
      setIsUploadOpen(false);
      clearCertFile();
      setForm({
        title: '',
        category: 'Technical',
        role: 'Participant',
        date: campusDate(),
        points: 10,
      });
      reloadPortfolio();
      await refreshUser();
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const verifiedPoints = data?.verifiedPoints ?? data?.totalPoints ?? 0;
  const pendingPoints = data?.pendingPoints ?? 0;
  const requiredPoints = data?.requiredPoints ?? 100;
  const remaining = Math.max(0, requiredPoints - verifiedPoints);
  const progressPct = Math.min(100, Math.round((verifiedPoints / requiredPoints) * 100));

  const activities = data?.activities ?? [];
  const visibleActivities = expanded ? activities : activities.slice(0, 3);
  const certificates = data?.certificates ?? activities.filter((a) => a.hasProof);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-balance text-[var(--text-primary)]">
            Activity Points &amp; Portfolio
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Track your verified AICTE points and review your certificates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--action)] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus size={14} /> Add Certificate
        </button>
      </div>

      {loading ? (
        <div role="status" aria-label="Loading portfolio" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 campus-card h-44 animate-pulse" />
          <div className="lg:col-span-8 campus-card h-44 animate-pulse" />
        </div>
      ) : error ? (
        <PageLoadError section="Your portfolio" message={error} onRetry={reloadPortfolio} />
      ) : (
        <>
          {/* Top Dashboard Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Card: Activity Points Progress */}
            <div className="lg:col-span-4 campus-card p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                  <Award size={13} /> Activity Points
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                  {progressPct}% complete
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold text-[var(--text-primary)]">
                    {verifiedPoints}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    / {requiredPoints} PTS
                  </span>
                </div>

                <div role="progressbar" aria-label="Verified activity points" aria-valuenow={verifiedPoints} aria-valuemin={0} aria-valuemax={Math.max(requiredPoints, verifiedPoints)} aria-valuetext={`${verifiedPoints} of ${requiredPoints} points`}
                  className="w-full h-2 bg-[var(--surface-secondary)] rounded-full overflow-hidden mt-3">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                {remaining ? `${remaining} points to reach your target` : 'Activity points target reached'}
              </p>
            </div>

            {/* Right Card: Summary & Clearance Status */}
            <div className="lg:col-span-8 campus-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm text-[var(--text-primary)]">
                  Points and documents
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-3 my-4">
                <div className="px-1 py-3 sm:p-4 rounded-[14px] bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <span className="block text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Verified
                  </span>
                  <span className="block font-display text-lg sm:text-xl font-bold text-emerald-800 dark:text-emerald-300 mt-1">
                    {verifiedPoints} pts
                  </span>
                </div>

                <div className="px-1 py-3 sm:p-4 rounded-[14px] bg-amber-500/10 border border-amber-500/20 text-center">
                  <span className="block text-xs font-medium text-amber-900 dark:text-amber-300">
                    Pending
                  </span>
                  <span className="block font-display text-lg sm:text-xl font-bold text-amber-900 dark:text-amber-300 mt-1">
                    {pendingPoints} pts
                  </span>
                </div>

                <div className="px-1 py-3 sm:p-4 rounded-[14px] bg-[var(--surface-secondary)] border border-[var(--border)] text-center">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">
                    Documents
                  </span>
                  <span className="block font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-1">
                    {certificates.length}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {data?.domainHealth === 'healthy' ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 size={13} /> Verified across multiple categories
                  </span>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {verifiedPoints ? 'Add activities in another category to diversify your portfolio.' : 'Only verified points count toward your target.'}
                  </span>
                )}
                <span className="text-[var(--text-secondary)]">
                  {data?.semesterPace || 'Semester pace unavailable'}
                </span>
              </div>
            </div>
          </div>

          {/* Activity history Ledger */}
          <section className="campus-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[var(--text-primary)]">
                Activity history
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">
                Showing {visibleActivities.length} of {activities.length}
              </span>
            </div>

            {activities.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                Your event credits and certificate submissions will appear here.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table aria-label="Activity history" className="w-full text-left border-collapse max-sm:block">
                    <thead className="max-sm:sr-only">
                      <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--text-secondary)]">
                        <th className="py-3 px-5 w-16">Status</th>
                        <th className="py-3 px-4">Event Name</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-5 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="max-sm:block divide-y divide-[var(--border)]/70 text-xs">
                      {visibleActivities.map((act) => (
                        <tr
                          key={act.id}
                          className="max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-2 max-sm:px-4 max-sm:py-3 hover:bg-[var(--surface-secondary)]/50 transition-colors"
                        >
                          <td className="hidden sm:table-cell py-3.5 px-5">
                            <span
                              className={`inline-block w-2.5 h-2.5 rounded-full ${
                                act.status === 'verified'
                                  ? 'bg-emerald-500'
                                  : act.status === 'rejected'
                                  ? 'bg-rose-500'
                                  : 'bg-amber-400'
                              }`}
                            />
                          </td>
                          <td className="min-w-0 sm:py-3.5 sm:px-4">
                            <p className="font-semibold text-[var(--text-primary)] break-words">{act.title}</p>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                              {act.category}
                              {act.rejectionReason && (
                                <span className="text-rose-800 dark:text-rose-400 ml-2">
                                  • Reason: {act.rejectionReason}
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="max-sm:col-start-1 max-sm:mt-1 sm:py-3.5 sm:px-4 text-[var(--text-secondary)] whitespace-nowrap">
                            {new Date(`${act.date}T00:00:00`).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="max-sm:row-start-1 max-sm:col-start-2 max-sm:row-span-2 sm:py-3.5 sm:px-5 text-right whitespace-nowrap">
                            <div className="inline-flex max-sm:flex-col max-sm:items-end sm:items-center gap-2">
                              <span className="font-mono font-bold text-[var(--text-primary)]">
                                {act.status === 'verified' ? '+' : ''}{act.points} pts
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  act.status === 'verified'
                                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                    : act.status === 'rejected'
                                    ? 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
                                    : 'bg-amber-500/15 text-amber-900 dark:text-amber-300'
                                }`}
                              >
                                {act.status === 'verified'
                                  ? 'Verified'
                                  : act.status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Review'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {activities.length > 3 && (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((p) => !p)}
                    className="w-full py-3 border-t border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]/60 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {expanded ? (
                      <>
                        Collapse Detailed Ledger <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Expand Detailed Ledger ({activities.length - 3} more){' '}
                        <ChevronDown size={14} />
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </section>

          {/* Certificates & Scans Gallery */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[var(--text-primary)]">
                Certificates &amp; Scans
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">
                {certificates.length} {certificates.length === 1 ? 'document' : 'documents'}
              </span>
            </div>

            {certificates.length === 0 ? (
              <div className="campus-card p-8 text-center text-xs text-[var(--text-secondary)]">
                Certificates for completed events and your uploaded documents will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {certificates.map((cert) => (
                  <button
                    key={cert.id}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setPreview(cert)}
                    className="campus-card overflow-hidden text-left group flex flex-col"
                  >
                    <span className="sr-only">Preview</span>
                    <div className="relative h-36 w-full bg-[var(--surface-secondary)] overflow-hidden">
                      {cert.certificateId ? (
                        <div className="m-3 h-[calc(100%-1.5rem)] border border-[var(--accent)]/40 bg-[var(--surface)] flex flex-col gap-1 items-center justify-center text-[var(--accent)]">
                          <Award size={26} />
                          <span className="font-display font-bold text-sm">Certificate of Completion</span>
                          <span className="text-xs">Campusly · PDF</span>
                        </div>
                      ) : <ProofThumbnail item={cert} />}
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-xs font-semibold backdrop-blur-xs">
                        {cert.category}
                      </span>
                    </div>
                    <div className="p-3 w-full flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] break-words group-hover:text-[var(--accent)]">
                          {cert.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">{cert.date}</p>
                      </div>
                      <ExternalLink
                        size={13}
                        className="text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Upload Certificate Modal */}
      {isUploadOpen && (
        <Dialog label="Upload certificate"
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onDismiss={() => setIsUploadOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Upload Activity Certificate</h2>
              <button aria-label="Close"
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-3 text-xs">
              <div>
                <label htmlFor="portfoliopage-event-activity-name" className="block font-semibold mb-1">Event / Activity Name *</label>
                <input id="portfoliopage-event-activity-name"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. SIH Regional Finalist"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portfoliopage-domain-category" className="block font-semibold mb-1">Domain / Category *</label>
                  <select id="portfoliopage-domain-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Social Outreach">Social Outreach</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="portfoliopage-claimed-points" className="block font-semibold mb-1">Claimed Points *</label>
                  <input id="portfoliopage-claimed-points"
                    required
                    type="number"
                    min={1}
                    max={50}
                    value={form.points}
                    onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portfoliopage-role" className="block font-semibold mb-1">Role</label>
                  <input id="portfoliopage-role"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label htmlFor="portfoliopage-completion-date" className="block font-semibold mb-1">Completion Date *</label>
                  <input id="portfoliopage-completion-date"
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
              </div>

              <div>
                <span className="block font-semibold mb-1">Certificate File (PDF, JPG, PNG • max 2 MB) *
                </span>
                <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent)] transition-colors">
                  <Upload size={15} className="text-[var(--accent)] shrink-0" />
                  <span className="truncate">
                    {proofFile ? proofFile.name : 'Choose certificate file...'}
                  </span>
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    onChange={handleCertPick}
                    className="sr-only"
                  />
                </label>
                {proofFile && (
                  <div className="mt-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] text-xs">
                    <span className="truncate">
                      {proofFile.name} ({formatFileSize(proofFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={clearCertFile}
                      aria-label="Remove selected file"
                      className="p-0.5 rounded-full hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-rose-800 shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
                {uploadError && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-800 dark:text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-full bg-[var(--surface-secondary)] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[var(--action)] text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Uploading...' : 'Upload Certificate'}
                </button>
              </div>
            </form>
          </div>
        </Dialog>
      )}

      {preview && <DocumentPreview item={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
