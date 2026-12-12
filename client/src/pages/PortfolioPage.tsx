import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [src, setSrc] = useState<string | null>(null);
  const [mime, setMime] = useState<string | null>(item.proofMime ?? null);

  useEffect(() => {
    let active = true;
    let revokeFn: (() => void) | undefined;
    if (!item.hasProof) return;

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
      .catch(() => {});

    return () => {
      active = false;
      revokeFn?.();
    };
  }, [item.id, item.hasProof]);

  if (!src || mime === 'application/pdf') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-secondary)] text-[var(--text-secondary)] gap-1.5">
        <FileText size={26} />
        <span className="text-[10px] font-mono uppercase">
          {mime === 'application/pdf' ? 'PDF Document' : 'Loading preview...'}
        </span>
      </div>
    );
  }

  return <img src={src} alt={item.title} className="w-full h-full object-cover" />;
}

export default function PortfolioPage() {
  const { showToast } = useToast();
  const { refreshUser } = useAuth();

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
    date: new Date().toISOString().slice(0, 10),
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

  const [lightbox, setLightbox] = useState<{
    item: ActivityItem;
    url: string;
    mime: string | null;
    revoke?: () => void;
  } | null>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPortfolio();
      setData(res);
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
      .then((res) => {
        if (!active) return;
        setData(res);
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

  const openLightbox = async (item: ActivityItem) => {
    try {
      const res = await fetchActivityProofPreview(item.id);
      setLightbox({ item, url: res.url, mime: res.mime, revoke: res.revoke });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const closeLightbox = () => {
    lightbox?.revoke?.();
    setLightbox(null);
  };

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
        date: new Date().toISOString().slice(0, 10),
        points: 10,
      });
      await Promise.all([loadPortfolio(), refreshUser()]);
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const verifiedPoints = data?.verifiedPoints ?? data?.totalPoints ?? 0;
  const pendingPoints = data?.pendingPoints ?? 0;
  const totalLogged = verifiedPoints + pendingPoints;
  const requiredPoints = data?.requiredPoints ?? 100;
  const remaining = Math.max(0, requiredPoints - totalLogged);
  const progressPct = Math.min(100, Math.round((totalLogged / requiredPoints) * 100));

  const activities = data?.activities ?? [];
  const visibleActivities = expanded ? activities : activities.slice(0, 3);
  const certificates = data?.certificates ?? activities.filter((a) => a.hasProof);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Activity Points &amp; Portfolio
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            AICTE activity verification and extracurricular certificate vault.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus size={14} /> Add Certificate
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 campus-card h-44 animate-pulse" />
          <div className="lg:col-span-8 campus-card h-44 animate-pulse" />
        </div>
      ) : error ? (
        <div className="campus-card p-8 text-center space-y-3">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void loadPortfolio()}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Top Dashboard Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Card: Activity Points Progress */}
            <div className="lg:col-span-4 campus-card p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                  <Award size={13} /> Activity Points
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                  Active
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold text-[var(--text-primary)]">
                    {totalLogged}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    / {requiredPoints} PTS
                  </span>
                </div>

                <div className="w-full h-2 bg-[var(--surface-secondary)] rounded-full overflow-hidden mt-3">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                {remaining} pts to 8th sem clearance
              </p>
            </div>

            {/* Right Card: Summary & Clearance Status */}
            <div className="lg:col-span-8 campus-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm text-[var(--text-primary)]">
                  Summary &amp; Clearance Status
                </h2>
                <span className="text-xs text-[var(--text-secondary)]">
                  Autonomous Rubric 2026
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
                <div className="p-4 rounded-[14px] bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <span className="block text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Verified
                  </span>
                  <span className="block font-display text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                    {verifiedPoints} pts
                  </span>
                </div>

                <div className="p-4 rounded-[14px] bg-amber-500/10 border border-amber-500/20 text-center">
                  <span className="block text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Pending Review
                  </span>
                  <span className="block font-display text-xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                    {pendingPoints} pts
                  </span>
                </div>

                <div className="p-4 rounded-[14px] bg-[var(--surface-secondary)] border border-[var(--border)] text-center">
                  <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                    Certificates
                  </span>
                  <span className="block font-display text-xl font-bold text-[var(--text-primary)] mt-1">
                    {certificates.length} Uploaded
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={13} />
                  {data?.domainHealth === 'healthy'
                    ? 'Domain distribution healthy'
                    : 'Add another category to diversify domain distribution'}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {data?.semesterPace || '~15 pts / semester pace'}
                </span>
              </div>
            </div>
          </div>

          {/* Participated Events Ledger */}
          <section className="campus-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[var(--text-primary)]">
                Participated Events
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">
                Showing {visibleActivities.length} of {activities.length}
              </span>
            </div>

            {activities.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                No participated events or certificates logged yet. Click &ldquo;+ Add Certificate&rdquo;
                to submit one.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)]">
                        <th className="py-3 px-5 w-16">Status</th>
                        <th className="py-3 px-4">Event Name</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-5 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]/70 text-xs">
                      {visibleActivities.map((act) => (
                        <tr
                          key={act.id}
                          className="hover:bg-[var(--surface-secondary)]/50 transition-colors"
                        >
                          <td className="py-3.5 px-5">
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
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[var(--text-primary)]">{act.title}</p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              {act.category}
                              {act.rejectionReason && (
                                <span className="text-rose-600 dark:text-rose-400 ml-2">
                                  • Reason: {act.rejectionReason}
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                            {new Date(`${act.date}T00:00:00`).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <span className="font-mono font-bold text-[var(--text-primary)]">
                                +{act.points}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  act.status === 'verified'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : act.status === 'rejected'
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {act.status === 'verified'
                                  ? 'Verified'
                                  : act.status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Proof'}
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
                {certificates.length} Uploaded
              </span>
            </div>

            {certificates.length === 0 ? (
              <div className="campus-card p-8 text-center text-xs text-[var(--text-secondary)]">
                Uploaded certificate PDFs and scans will appear here with instant preview.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {certificates.map((cert) => (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => void openLightbox(cert)}
                    className="campus-card overflow-hidden text-left group flex flex-col"
                  >
                    <div className="relative h-36 w-full bg-[var(--surface-secondary)] overflow-hidden">
                      <ProofThumbnail item={cert} />
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-semibold backdrop-blur-xs">
                        {cert.category}
                      </span>
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                          {cert.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">{cert.date}</p>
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
        <div
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsUploadOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Upload Activity Certificate</h2>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Event / Activity Name *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. SIH Regional Finalist"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Domain / Category *</label>
                  <select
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
                  <label className="block font-semibold mb-1">Claimed Points *</label>
                  <input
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
                  <label className="block font-semibold mb-1">Role</label>
                  <input
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Completion Date *</label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Certificate File (PDF, JPG, PNG • max 2 MB) *
                </label>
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
                    className="hidden"
                  />
                </label>
                {proofFile && (
                  <div className="mt-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] text-[11px]">
                    <span className="truncate">
                      {proofFile.name} ({formatFileSize(proofFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={clearCertFile}
                      aria-label="Remove selected file"
                      className="p-0.5 rounded-full hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-rose-600 shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
                {uploadError && (
                  <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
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
                  className="px-5 py-2 rounded-full bg-[var(--accent)] text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Uploading...' : 'Upload Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">
                  {lightbox.item.title}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {lightbox.item.category} • +{lightbox.item.points} Pts • {lightbox.item.status}
                </p>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 bg-[var(--surface-secondary)] p-4 flex items-center justify-center overflow-auto">
              {lightbox.mime === 'application/pdf' ? (
                <iframe
                  src={lightbox.url}
                  title={lightbox.item.title}
                  className="w-full h-[65vh] rounded-xl bg-white"
                />
              ) : (
                <img
                  src={lightbox.url}
                  alt={lightbox.item.title}
                  className="max-h-[70vh] max-w-full rounded-xl shadow-md object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
