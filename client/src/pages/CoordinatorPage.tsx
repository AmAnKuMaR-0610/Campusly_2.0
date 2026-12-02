import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  Plus,
  Send,
  Pencil,
  Trash2,
  Users,
  Calendar,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  deleteEventApi,
  fetchClubs,
  fetchMyClubEvents,
  getErrorMessage,
  resolveAssetUrl,
  submitEventForApprovalApi,
} from '../services/api';
import type { CampusEvent, Club, EventStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getClubTheme } from '../utils/clubThemes';
import EventFormModal from '../components/EventFormModal';
import EventRegistrationsModal from '../components/EventRegistrationsModal';
import ConfirmModal from '../components/ConfirmModal';

export default function CoordinatorPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EventStatus>('ALL');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [rosterEvent, setRosterEvent] = useState<CampusEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CampusEvent | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [evts, clubRows] = await Promise.all([fetchMyClubEvents(), fetchClubs()]);
      setEvents(evts);
      setClubs(clubRows);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMyClubEvents(), fetchClubs()])
      .then(([evts, clubRows]) => {
        if (!active) return;
        setEvents(evts);
        setClubs(clubRows);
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

  const filtered = useMemo(
    () => events.filter((e) => statusFilter === 'ALL' || e.status === statusFilter),
    [events, statusFilter]
  );

  const handleSubmitForApproval = async (evt: CampusEvent) => {
    setSubmittingId(evt.id);
    try {
      const updated = await submitEventForApprovalApi(evt.id);
      setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      showToast(`Submitted "${evt.title}" to Proctor for review`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEventApi(deleteTarget.id);
      setEvents((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const clubTheme = getClubTheme(user?.coordinatorClub?.themeKey);

  const statusBadge = (status: EventStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-emerald-100 text-emerald-900 border-emerald-500';
      case 'PENDING':
        return 'bg-amber-100 text-amber-900 border-amber-500';
      case 'REJECTED':
        return 'bg-rose-100 text-rose-900 border-rose-500';
      case 'DRAFT':
      default:
        return 'bg-zinc-100 text-zinc-700 border-zinc-400';
    }
  };

  const missingClubLink = user?.role === 'COORDINATOR' && !user.coordinatorClubId;

  return (
    <div className="space-y-6">
      {/* Club-Themed Header */}
      <div
        className={`relative overflow-hidden rounded-[6px] border-[1.5px] border-ink shadow-[4px_4px_0px_#2b2622] p-6 text-white bg-gradient-to-br ${clubTheme.gradientClass}`}
      >
        <div className="absolute inset-0 pointer-events-none" style={clubTheme.patternStyle} />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="p-1.5 rounded-[4px] border border-white/30 text-white"
                style={{ backgroundColor: clubTheme.accentHex }}
              >
                <Megaphone size={16} />
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                Manage Club Events
              </h1>
              {user?.coordinatorClub && (
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-[4px] bg-white text-ink border border-ink">
                  {user.coordinatorClub.name} ({user.coordinatorClub.code})
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-white/80">
              Create drafts, upload posters, submit events for Proctor approval, manage rosters &amp; award points.
            </p>
          </div>

          <button
            type="button"
            disabled={missingClubLink}
            onClick={() => {
              setEditingEvent(null);
              setIsFormOpen(true);
            }}
            className="px-4 py-2.5 bg-[#c2553a] hover:bg-[#a83f26] text-white font-mono text-xs font-bold rounded-[6px] border-[1.5px] border-white/40 shadow-[2px_2px_0px_#000] flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
          >
            <Plus size={14} /> Create Event
          </button>
        </div>
      </div>

      {missingClubLink && (
        <div className="p-4 bg-amber-50 border-[1.5px] border-amber-500 rounded-[6px] text-xs font-mono text-amber-950 flex items-center gap-2">
          <AlertCircle size={16} />
          <span>
            Your coordinator account is not linked to a club yet. Ask a Proctor to link your account in Manage Coordinators.
          </span>
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs font-bold">
        {(['ALL', 'DRAFT', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full border-[1.5px] border-ink shrink-0 ${
              statusFilter === st
                ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
                : 'bg-white text-ink hover:bg-zinc-100'
            }`}
          >
            {st} (
            {st === 'ALL' ? events.length : events.filter((e) => e.status === st).length})
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load your club events: {error}</span>
          <button onClick={loadData} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-xs font-mono text-zinc-500">
          No events found in this status. Click &ldquo;Create Event&rdquo; to draft a new campus session.
        </div>
      )}

      <div className="space-y-4">
        {filtered.map((evt) => {
          const posterSrc = resolveAssetUrl(evt.posterUrl);
          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                {posterSrc ? (
                  <img
                    src={posterSrc}
                    alt={evt.title}
                    className="w-20 h-20 object-cover rounded-[4px] border border-ink shrink-0"
                  />
                ) : (
                  <div
                    className={`w-20 h-20 rounded-[4px] border border-ink bg-gradient-to-br ${evt.posterBg} text-white font-mono text-center flex flex-col items-center justify-center shrink-0`}
                  >
                    <span className="text-[10px] font-bold">{evt.displayDate.month}</span>
                    <span className="text-lg font-black">{evt.displayDate.day}</span>
                  </div>
                )}

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[4px] border ${statusBadge(
                        evt.status
                      )}`}
                    >
                      {evt.status}
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[4px] bg-canvas dark:bg-zinc-800 border border-zinc-300">
                      {evt.category}
                    </span>
                    {evt.completed && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[4px] bg-emerald-600 text-white flex items-center gap-1">
                        <CheckCircle2 size={10} /> Points Awarded
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-ink dark:text-zinc-100">{evt.title}</h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} /> {evt.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} /> {evt.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={12} /> {evt.venue}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      Proposed: {evt.proposedPoints ?? evt.points} pts
                      {evt.approvedPoints != null && evt.approvedPoints !== evt.proposedPoints
                        ? ` → Approved: ${evt.approvedPoints} pts`
                        : ''}
                    </span>
                  </div>

                  {evt.status === 'REJECTED' && evt.rejectionReason && (
                    <div className="p-2 bg-rose-50 border border-rose-300 rounded-[4px] text-[11px] font-mono text-rose-800">
                      <strong>Proctor feedback:</strong> {evt.rejectionReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(evt.status === 'DRAFT' || evt.status === 'REJECTED') && (
                  <button
                    type="button"
                    disabled={submittingId === evt.id}
                    onClick={() => handleSubmitForApproval(evt)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-mono text-xs font-bold rounded-[4px] border border-ink flex items-center gap-1 disabled:opacity-60"
                  >
                    <Send size={12} />
                    {submittingId === evt.id ? 'Submitting…' : 'Submit for Approval'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setRosterEvent(evt)}
                  className="px-3 py-1.5 bg-white dark:bg-zinc-800 border-[1.5px] border-ink rounded-[4px] font-mono text-xs font-bold flex items-center gap-1 hover:bg-zinc-50"
                >
                  <Users size={12} /> Roster ({evt.registeredCount ?? evt.totalSeats - evt.seatsLeft}/
                  {evt.totalSeats})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(evt);
                    setIsFormOpen(true);
                  }}
                  className="px-3 py-1.5 bg-white dark:bg-zinc-800 border-[1.5px] border-ink rounded-[4px] font-mono text-xs font-bold flex items-center gap-1 hover:bg-zinc-50"
                >
                  <Pencil size={12} /> Edit
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(evt)}
                  className="px-2.5 py-1.5 bg-rose-50 border-[1.5px] border-rose-600 text-rose-700 rounded-[4px] font-mono text-xs font-bold flex items-center gap-1 hover:bg-rose-100"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <EventFormModal
        isOpen={isFormOpen}
        initialEvent={editingEvent}
        clubs={clubs}
        onClose={() => {
          setIsFormOpen(false);
          setEditingEvent(null);
        }}
        onSaved={(saved, isEdit) => {
          if (isEdit) {
            setEvents((prev) => prev.map((e) => (e.id === saved.id ? saved : e)));
          } else {
            setEvents((prev) => [saved, ...prev]);
          }
        }}
      />

      <EventRegistrationsModal
        event={rosterEvent}
        onClose={() => setRosterEvent(null)}
        onCompleted={(eventId) => {
          setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, completed: true } : e)));
          setRosterEvent((prev) => (prev ? { ...prev, completed: true } : null));
        }}
      />

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Club Event"
        description={`Delete "${deleteTarget?.title}"? Existing registrations will also be removed.`}
        confirmLabel="Delete Event"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
