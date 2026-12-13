import Dialog from '../components/Dialog';
import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  Minus,
  Plus,
  Calendar,
  MapPin,
  Clock,
  Store,
  History,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  decideProctorEventApi,
  decideProctorStallApi,
  fetchProctorAuditLogs,
  fetchProctorPendingEvents,
  fetchProctorPendingStalls,
  getErrorMessage,
  resolveAssetUrl,
} from '../services/api';
import type { AuditLogEntry, CampusEvent, CampusStall } from '../types';
import { useToast } from '../context/ToastContext';
import { useDashboard } from '../context/DashboardContext';

export default function ProctorPage() {
  const { showToast } = useToast();
  const { refreshCounts } = useDashboard();

  const [tab, setTab] = useState<'events' | 'stalls' | 'audit'>('events');
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [stalls, setStalls] = useState<CampusStall[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [pointsDraft, setPointsDraft] = useState<Record<string, number>>({});
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [rejectModal, setRejectModal] = useState<{
    type: 'event' | 'stall';
    id: string;
    title: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTab = useCallback(async (targetTab: 'events' | 'stalls' | 'audit', p: number) => {
    setLoading(true);
    try {
      if (targetTab === 'events') {
        const res = await fetchProctorPendingEvents(p, 15);
        setEvents(res.events);
        setTotalPages(res.totalPages);
        const draft: Record<string, number> = {};
        for (const e of res.events) {
          draft[e.id] = e.proposedPoints ?? e.points;
        }
        setPointsDraft(draft);
      } else if (targetTab === 'stalls') {
        const res = await fetchProctorPendingStalls(p, 15);
        setStalls(res.stalls);
        setTotalPages(res.totalPages);
      } else {
        const res = await fetchProctorAuditLogs(p, 25);
        setLogs(res.logs);
        setTotalPages(res.totalPages);
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        if (tab === 'events') {
          const res = await fetchProctorPendingEvents(page, 15);
          if (!active) return;
          setEvents(res.events);
          setTotalPages(res.totalPages);
          if (page > res.totalPages) setPage(res.totalPages);
          const draft: Record<string, number> = {};
          for (const e of res.events) draft[e.id] = e.proposedPoints ?? e.points;
          setPointsDraft(draft);
        } else if (tab === 'stalls') {
          const res = await fetchProctorPendingStalls(page, 15);
          if (!active) return;
          setStalls(res.stalls);
          setTotalPages(res.totalPages);
          if (page > res.totalPages) setPage(res.totalPages);
        } else {
          const res = await fetchProctorAuditLogs(page, 25);
          if (!active) return;
          setLogs(res.logs);
          setTotalPages(res.totalPages);
          if (page > res.totalPages) setPage(res.totalPages);
        }
        if (active) setError('');
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [tab, page, revision]);

  const setEventPoints = (id: string, val: number) => {
    const clamped = Math.max(0, Math.min(50, Math.floor(Number.isNaN(val) ? 0 : val)));
    setPointsDraft((prev) => ({ ...prev, [id]: clamped }));
  };

  const handleApproveEvent = async (ev: CampusEvent) => {
    setBusyId(ev.id);
    const finalPts = pointsDraft[ev.id] ?? ev.proposedPoints ?? ev.points;
    try {
      await decideProctorEventApi(ev.id, {
        decision: 'APPROVED',
        approvedPoints: finalPts,
      });
      showToast(`Approved "${ev.title}" with +${finalPts} AICTE pts`, 'success');
      setLoading(true);
      setRevision((n) => n + 1);
      refreshCounts().catch(() => {});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveStall = async (stall: CampusStall) => {
    setBusyId(stall.id);
    try {
      await decideProctorStallApi(stall.id, { decision: 'APPROVED' });
      showToast(`Approved stall "${stall.name}"`, 'success');
      setLoading(true);
      setRevision((n) => n + 1);
      void refreshCounts();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal || rejectReason.trim().length < 3) {
      showToast('Please enter a rejection reason (min 3 chars)', 'error');
      return;
    }
    setBusyId(rejectModal.id);
    try {
      if (rejectModal.type === 'event') {
        await decideProctorEventApi(rejectModal.id, {
          decision: 'REJECTED',
          reason: rejectReason.trim(),
        });
      } else {
        await decideProctorStallApi(rejectModal.id, {
          decision: 'REJECTED',
          reason: rejectReason.trim(),
        });
      }
      setLoading(true);
      setRevision((n) => n + 1);
      void refreshCounts();
      showToast(`Rejected "${rejectModal.title}"`, 'info');
      setRejectModal(null);
      setRejectReason('');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="campus-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
              <ShieldCheck size={16} />
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              Proctor Approvals Desk
            </h1>
          </div>
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            Review pending club events, adjust final AICTE activity points, approve fest stalls, and inspect the audit trail.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs font-bold">
          <button
            type="button"
            aria-pressed={tab === 'events'}
            onClick={() => {
              if (tab !== 'events') setLoading(true);
              setTab('events');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full ${
              tab === 'events' ? 'campus-chip-active shadow-sm' : 'campus-chip'
            }`}
          >
            Pending Events
          </button>
          <button
            type="button"
            aria-pressed={tab === 'stalls'}
            onClick={() => {
              if (tab !== 'stalls') setLoading(true);
              setTab('stalls');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full flex items-center gap-1.5 ${
              tab === 'stalls' ? 'campus-chip-active shadow-sm' : 'campus-chip'
            }`}
          >
            <Store size={13} /> Pending Stalls
          </button>
          <button
            type="button"
            aria-pressed={tab === 'audit'}
            onClick={() => {
              if (tab !== 'audit') setLoading(true);
              setTab('audit');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full flex items-center gap-1.5 ${
              tab === 'audit' ? 'campus-chip-active shadow-sm' : 'campus-chip'
            }`}
          >
            <History size={13} /> Audit Log
          </button>
        </div>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 campus-card animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-800 dark:text-rose-300 font-bold flex justify-between">
          <span>Error loading queue: {error}</span>
          <button onClick={() => loadTab(tab, page)} className="underline">
            Retry
          </button>
        </div>
      )}

      {/* Pending Events Tab */}
      {!loading && !error && tab === 'events' && (
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="campus-card p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
              No pending club events awaiting approval!
            </div>
          ) : (
            events.map((ev) => {
              const posterSrc = resolveAssetUrl(ev.posterUrl);
              const pts = pointsDraft[ev.id] ?? ev.proposedPoints ?? ev.points;
              const modified = pts !== (ev.proposedPoints ?? ev.points);

              return (
                <div
                  key={ev.id}
                  className="campus-card p-5 flex flex-col lg:flex-row gap-5 justify-between"
                >
                  <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                    {posterSrc ? (
                      <img
                        src={posterSrc}
                        alt={ev.title}
                        className="w-full sm:w-36 h-36 object-cover rounded-xl border border-[var(--border)] shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-full sm:w-36 h-36 rounded-xl border border-[var(--border)] bg-slate-900 bg-gradient-to-br bg-blend-multiply ${ev.posterBg} text-white font-mono flex flex-col items-center justify-center shrink-0 p-2 text-center`}
                      >
                        <span className="text-xs font-bold uppercase opacity-80">{ev.category}</span>
                        <span className="text-xl font-black mt-1">
                          {ev.displayDate.month} {ev.displayDate.day}
                        </span>
                      </div>
                    )}

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 font-bold">
                          {ev.club}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold">
                          Proposed: +{ev.proposedPoints ?? ev.points} pts
                        </span>
                        {ev.organizer && (
                          <span className="text-[var(--text-secondary)]">
                            Submitted by {ev.organizer.name} ({ev.organizer.email})
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{ev.title}</h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {ev.fullDesc}
                      </p>

                      <div className="flex flex-wrap gap-3 text-xs font-mono text-[var(--text-secondary)]">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} /> {ev.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {ev.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={12} /> {ev.venue}
                        </span>
                        <span>Seats: {ev.totalSeats}</span>
                        <span>Eligibility: {ev.eligibility}</span>
                      </div>
                    </div>
                  </div>

                  {/* Points Adjustment + Approve/Reject Controls */}
                  <div className="flex flex-col justify-between items-start lg:items-end gap-3 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--border)] pt-4 lg:pt-0 lg:pl-5">
                    <div className="space-y-1">
                      <span className="text-xs font-mono font-bold uppercase text-[var(--text-secondary)] block">
                        Final Approved Points
                      </span>
                      <div
                        className={`inline-flex items-center rounded-xl border border-[var(--border)] overflow-hidden ${
                          modified ? 'bg-amber-500/15' : 'bg-[var(--surface-secondary)]'
                        }`}
                      >
                        <button aria-label="Decrease points"
                          type="button"
                          onClick={() => setEventPoints(ev.id, pts - 1)}
                          className="px-2.5 py-1.5 hover:bg-[var(--surface)] border-r border-[var(--border)] text-[var(--text-primary)]"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          aria-label="Final points" type="number"
                          min={0}
                          max={50}
                          value={pts}
                          onChange={(e) => setEventPoints(ev.id, Number(e.target.value))}
                          className="w-12 text-center font-mono text-xs font-black bg-transparent py-1 text-[var(--text-primary)] focus:outline-none"
                        />
                        <button aria-label="Increase points"
                          type="button"
                          onClick={() => setEventPoints(ev.id, pts + 1)}
                          className="px-2.5 py-1.5 hover:bg-[var(--surface)] border-l border-[var(--border)] text-[var(--text-primary)]"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      {modified && (
                        <span className="block text-xs font-mono text-amber-900 dark:text-amber-300 font-bold">
                          Edited from {ev.proposedPoints ?? ev.points} pts
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() => {
                          setRejectReason('');
                          setRejectModal({ type: 'event', id: ev.id, title: ev.title });
                        }}
                        className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-500/40 rounded-full font-mono text-xs font-bold flex items-center gap-1"
                      >
                        <X size={13} /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() => handleApproveEvent(ev)}
                        className="px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full font-mono text-xs font-bold flex items-center gap-1"
                      >
                        <Check size={13} /> {busyId === ev.id ? 'Saving…' : 'Approve'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pending Stalls Tab */}
      {!loading && !error && tab === 'stalls' && (
        <div className="space-y-4">
          {stalls.length === 0 ? (
            <div className="campus-card p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
              No pending stall applications!
            </div>
          ) : (
            stalls.map((s) => {
              const imgSrc = resolveAssetUrl(s.imageUrl);
              return (
                <div
                  key={s.id}
                  className="campus-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={s.name}
                        className="w-20 h-20 object-cover rounded-xl border border-[var(--border)] shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold uppercase">
                          {s.category}
                        </span>
                        <span className="font-bold text-[var(--text-secondary)]">
                          {s.zone} • {s.exactSpot}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[var(--text-primary)]">{s.name}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">{s.description}</p>
                      <p className="text-xs font-mono text-[var(--text-secondary)]">
                        Applicant: {s.ownerName} ({s.ownerEmail}) • {s.priceRange} • {s.timings}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => {
                        setRejectReason('');
                        setRejectModal({ type: 'stall', id: s.id, title: s.name });
                      }}
                      className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-500/40 rounded-full font-mono text-xs font-bold flex items-center gap-1"
                    >
                      <X size={13} /> Reject
                    </button>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => handleApproveStall(s)}
                      className="px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full font-mono text-xs font-bold flex items-center gap-1"
                    >
                      <Check size={13} /> Approve
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Audit Log Tab */}
      {!loading && !error && tab === 'audit' && (
        <div className="campus-card overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">No audit entries yet.</div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {logs.map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border)] font-bold text-xs">
                        {log.action}
                      </span>
                      <span className="font-bold text-[var(--text-primary)]">
                        {log.actor.name}
                      </span>
                      <span className="text-[var(--text-secondary)]">({log.targetType})</span>
                      {log.oldPoints !== null && log.newPoints !== null && (
                        <span className="text-indigo-600 dark:text-indigo-300 font-bold">
                          Points: {log.oldPoints} → {log.newPoints}
                        </span>
                      )}
                    </div>
                    {log.reason && (
                      <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
                        Reason: {log.reason}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-mono text-[var(--text-secondary)] shrink-0">
                    {new Date(log.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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

      {/* Required Rejection Reason Modal */}
      {rejectModal && (
        <Dialog label="Reject submission"
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onDismiss={() => setRejectModal(null)}
        >
          <div
            className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
              Reject: {rejectModal.title}
            </h3>
            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs font-mono">
              <div>
                <label htmlFor="proctorpage-rejection-reason" className="block font-bold mb-1 text-[var(--text-secondary)]">Rejection Reason *</label>
                <textarea id="proctorpage-rejection-reason"
                  required
                  minLength={3}
                  rows={3}
                  placeholder="Explain clearly why this submission cannot be approved…"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="px-4 py-2 rounded-full campus-btn-secondary font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectModal.id}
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
