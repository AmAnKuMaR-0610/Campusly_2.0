import Dialog from './Dialog';
import { useEffect, useState } from 'react';
import { X, Users, Award, CheckCircle2 } from 'lucide-react';
import type { CampusEvent, EventRegistrationRecord } from '../types';
import { completeEventApi, fetchEventRegistrationsApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

interface EventRegistrationsModalProps {
  event: CampusEvent | null;
  onClose: () => void;
  onCompleted: (eventId: string) => void;
}

export default function EventRegistrationsModal({
  event,
  onClose,
  onCompleted,
}: EventRegistrationsModalProps) {
  if (!event) return null;
  return (
    <EventRegistrationsDialog
      key={event.id}
      event={event}
      onClose={onClose}
      onCompleted={onCompleted}
    />
  );
}

function EventRegistrationsDialog({
  event,
  onClose,
  onCompleted,
}: {
  event: CampusEvent;
  onClose: () => void;
  onCompleted: (eventId: string) => void;
}) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<EventRegistrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchEventRegistrationsApi(event.id)
      .then((data) => {
        if (active) setRows(data);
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
  }, [event.id]);

  const [attendeeIds, setAttendeeIds] = useState<string[]>([]);
  const canComplete = event.status === 'APPROVED' && new Date(event.endTimeIso) <= new Date();

  const handleComplete = async () => {
    setCompleting(true);
    try {
      const res = await completeEventApi(event.id, attendeeIds);
      showToast(
        `Issued ${res.awarded} certificate${res.awarded === 1 ? '' : 's'} and awarded ${res.points} points per attendee.`,
        'success'
      );
      onCompleted(event.id);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <Dialog label="Event roster"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onDismiss={onClose}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--surface-secondary)] border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              <Users size={15} className="text-[var(--accent)]" />
              <span>
                Event Roster ({rows.length} / {event.totalSeats})
              </span>
            </div>
            <p className="text-xs font-sans font-bold text-[var(--text-secondary)] mt-0.5">
              {event.title}
            </p>
          </div>
          <button aria-label="Close"
            onClick={onClose}
            className="p-1.5 rounded-full campus-btn-secondary"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="text-xs font-mono text-[var(--text-secondary)] py-8 text-center">
              Loading registrations…
            </div>
          ) : error ? (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-800 dark:text-rose-300">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="text-xs font-mono text-[var(--text-secondary)] py-8 text-center border border-dashed border-[var(--border)] rounded-xl">
              No students have registered for this event yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
              {rows.map((r, idx) => (
                <div
                  key={r.id}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-[var(--surface)]"
                >
                  <div>
                    <span className="font-bold text-[var(--text-primary)]">
                      {idx + 1}. {r.name}
                    </span>
                    <div className="font-mono text-xs text-[var(--text-secondary)] flex flex-wrap gap-2 mt-0.5">
                      <span>{r.usn ?? 'No USN'}</span>
                      <span>•</span>
                      <span>{r.email}</span>
                      {r.branch && (
                        <>
                          <span>•</span>
                          <span>
                            {r.branch}
                            {r.semester ? ` Sem ${r.semester}` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {canComplete && !event.completed && (
                    <label className="flex items-center gap-2 font-semibold">
                      <input type="checkbox" disabled={completing} checked={attendeeIds.includes(r.id)}
                        aria-label={`Confirm attendance for ${r.name}`}
                        onChange={() => setAttendeeIds((ids) => ids.includes(r.id)
                          ? ids.filter((id) => id !== r.id) : [...ids, r.id])} />
                      Attended
                    </label>
                  )}
                  {r.teamName && (
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 border border-[var(--border)] rounded-full bg-[var(--surface-secondary)] text-[var(--text-primary)] shrink-0 self-start sm:self-center">
                      Team: {r.teamName}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-[var(--surface-secondary)]/60 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-mono text-[var(--text-secondary)]">
            {event.completed
              ? 'Attendance and activity points have been recorded.'
              : canComplete
              ? `Selected attendees receive a certificate and ${event.points} points each. Selected: ${attendeeIds.length}.`
              : 'Points can be awarded after an approved event ends.'}
          </div>

          {event.completed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold shrink-0">
              <CheckCircle2 size={14} /> Completed
            </span>
          ) : (
            <button
              type="button"
              disabled={!canComplete || completing || !attendeeIds.length}
              onClick={handleComplete}
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full text-xs font-mono font-bold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Award size={14} />
              {completing ? 'Awarding…' : `Mark Complete (+${event.points} pts)`}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
