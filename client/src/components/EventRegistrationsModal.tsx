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

  const hasStarted = new Date(`${event.startTimeIso}+05:30`) <= new Date();

  const handleComplete = async () => {
    setCompleting(true);
    try {
      const res = await completeEventApi(event.id);
      showToast(
        `Event marked complete! Awarded +${res.points} pts to ${res.awarded} registered student(s).`,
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
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink px-5 py-3.5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink dark:text-zinc-100">
              <Users size={15} className="text-[#c2553a]" />
              <span>
                Event Roster ({rows.length} / {event.totalSeats})
              </span>
            </div>
            <p className="text-xs font-sans font-bold text-zinc-600 dark:text-zinc-300 mt-0.5">
              {event.title}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-[4px] border border-ink bg-white dark:bg-zinc-700 text-ink dark:text-zinc-100"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="text-xs font-mono text-zinc-500 py-8 text-center">
              Loading registrations…
            </div>
          ) : error ? (
            <div className="p-3 bg-rose-50 border border-rose-400 rounded-[6px] text-xs font-mono text-rose-900">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="text-xs font-mono text-zinc-500 py-8 text-center border border-dashed border-zinc-300 rounded-[6px]">
              No students have registered for this event yet.
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-700 border-[1.5px] border-ink rounded-[6px] overflow-hidden">
              {rows.map((r, idx) => (
                <div
                  key={r.id}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white dark:bg-zinc-900"
                >
                  <div>
                    <span className="font-bold text-ink dark:text-zinc-100">
                      {idx + 1}. {r.name}
                    </span>
                    <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-wrap gap-2 mt-0.5">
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
                  {r.teamName && (
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 border border-ink rounded-[4px] bg-canvas dark:bg-zinc-800 shrink-0 self-start sm:self-center">
                      Team: {r.teamName}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-zinc-50 dark:bg-zinc-800/60 border-t border-zinc-200 dark:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            {event.completed
              ? 'Activity points have been awarded for this event.'
              : hasStarted
              ? `Completing awards +${event.points} verified AICTE points to all registered students.`
              : 'Points can be awarded once the event start time has arrived.'}
          </div>

          {event.completed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-emerald-100 text-emerald-900 border border-emerald-500 text-xs font-mono font-bold shrink-0">
              <CheckCircle2 size={14} /> Completed
            </span>
          ) : (
            <button
              type="button"
              disabled={!hasStarted || completing}
              onClick={handleComplete}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] text-xs font-mono font-bold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Award size={14} />
              {completing ? 'Awarding…' : `Mark Complete (+${event.points} pts)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
