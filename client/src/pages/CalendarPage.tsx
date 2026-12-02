import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Download,
  Clock,
  MapPin,
  AlertTriangle,
  Trash2,
  Compass,
} from 'lucide-react';
import {
  downloadCalendarIcs,
  fetchMyCalendar,
  getErrorMessage,
  unregisterFromEvent,
} from '../services/api';
import type { CalendarConflict, CampusEvent } from '../types';
import { useToast } from '../context/ToastContext';
import { useDashboard } from '../context/DashboardContext';
import ConfirmModal from '../components/ConfirmModal';

export default function CalendarPage() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [conflicts, setConflicts] = useState<CalendarConflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<CampusEvent | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { showToast } = useToast();
  const { refreshCounts } = useDashboard();

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMyCalendar();
      setEvents(data.events);
      setConflicts(data.conflicts);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMyCalendar()
      .then((data) => {
        if (!active) return;
        setEvents(data.events);
        setConflicts(data.conflicts);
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

  const groupedByDate = useMemo(() => {
    const map = new Map<string, CampusEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return Array.from(map.entries());
  }, [events]);

  const conflictMap = useMemo(() => {
    const map = new Map<string, Array<{ withTitle: string; overlapMinutes: number }>>();
    for (const c of conflicts) {
      const evA = events.find((e) => e.id === c.a);
      const evB = events.find((e) => e.id === c.b);
      if (evA && evB) {
        map.set(evA.id, [
          ...(map.get(evA.id) ?? []),
          { withTitle: evB.title, overlapMinutes: c.overlapMinutes },
        ]);
        map.set(evB.id, [
          ...(map.get(evB.id) ?? []),
          { withTitle: evA.title, overlapMinutes: c.overlapMinutes },
        ]);
      }
    }
    return map;
  }, [conflicts, events]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadCalendarIcs();
      showToast('Downloaded campusly-schedule.ics', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmUnregister = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await unregisterFromEvent(cancelTarget.id);
      showToast(`Removed "${cancelTarget.title}" from your schedule`, 'info');
      setCancelTarget(null);
      await loadCalendar();
      refreshCounts().catch(() => {});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const formatDateHeading = (isoDate: string) => {
    const d = new Date(`${isoDate}T00:00:00+05:30`);
    return d
      .toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
      .toUpperCase();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100">
            My Schedule & Calendar
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Personal timetable of registered events and automated clash detection.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || events.length === 0}
          className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] px-4 py-2 font-mono text-xs font-bold flex items-center gap-2 hover:bg-zinc-50 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50"
        >
          <Download size={14} /> {exporting ? 'Exporting…' : 'Export Calendar (.ics)'}
        </button>
      </div>

      {conflicts.length > 0 && (
        <div className="p-4 bg-amber-50 border-[1.5px] border-amber-500 rounded-[6px] shadow-[2px_2px_0px_#D97706] flex items-start gap-3 text-xs font-mono text-amber-950">
          <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">
              {conflicts.length} Schedule Conflict{conflicts.length > 1 ? 's' : ''} Detected
            </span>
            <span className="text-[11px] text-amber-800">
              You have overlapping registered sessions. Cancel one slot if you cannot attend both.
            </span>
          </div>
        </div>
      )}

      {loading && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-zinc-300 rounded-[6px] h-64 animate-pulse p-6" />
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load schedule: {error}</span>
          <button onClick={loadCalendar} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-10 text-center space-y-3">
          <CalendarIcon size={28} className="mx-auto text-zinc-400" />
          <h3 className="font-bold text-base text-ink dark:text-zinc-100">
            Your calendar is empty
          </h3>
          <p className="text-xs font-mono text-zinc-500 max-w-md mx-auto">
            Register for campus events from the feed to build your schedule and export it to Google
            Calendar or Apple Calendar.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#c2553a] text-white font-mono text-xs font-bold rounded-[6px] border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622]"
          >
            <Compass size={14} /> Browse Events
          </Link>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-6">
          <div className="flex items-center justify-between gap-2 font-mono text-xs font-bold mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <span className="flex items-center gap-2">
              <CalendarIcon size={16} />
              <span>REGISTERED SCHEDULE ({events.length} EVENTS)</span>
            </span>
            <span className="text-zinc-500">IST (Asia/Kolkata)</span>
          </div>

          <div className="space-y-6">
            {groupedByDate.map(([dateKey, dayEvents]) => (
              <div key={dateKey}>
                <div className="inline-block bg-ink text-white font-mono text-xs font-bold px-3 py-1 rounded-[4px] shadow-[2px_2px_0px_#2b2622] mb-3">
                  {formatDateHeading(dateKey)}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {dayEvents.map((ev) => {
                    const evConflicts = conflictMap.get(ev.id) ?? [];
                    const hasConflict = evConflicts.length > 0;
                    return (
                      <div
                        key={ev.id}
                        className={`p-4 border-[1.5px] rounded-[4px] shadow-[2px_2px_0px_#2b2622] ${
                          hasConflict
                            ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/20'
                            : 'border-ink bg-[#EFF2FE]/40 dark:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 mb-2">
                          {hasConflict ? (
                            <span className="font-mono text-[10px] font-bold uppercase bg-amber-300 text-ink border border-ink px-1.5 py-0.5 rounded flex items-center gap-1">
                              <AlertTriangle size={10} /> Conflict Detected
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold uppercase bg-white dark:bg-zinc-900 border border-ink px-1.5 py-0.5 rounded">
                              Confirmed Slot
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold flex items-center gap-1 shrink-0">
                            <Clock size={12} /> {ev.time}
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-ink dark:text-zinc-100">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-1 mt-1">
                          <MapPin size={12} /> {ev.venue} • {ev.club}
                        </p>

                        {hasConflict && (
                          <div className="mt-2 space-y-0.5">
                            {evConflicts.map((c, idx) => (
                              <span
                                key={idx}
                                className="block text-[11px] font-mono text-amber-800 dark:text-amber-300 font-medium"
                              >
                                ⚠ Overlaps by {c.overlapMinutes}m with {c.withTitle}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-zinc-200/80 dark:border-zinc-700 flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            +{ev.points} AICTE Pts
                          </span>
                          <button
                            type="button"
                            onClick={() => setCancelTarget(ev)}
                            className="text-rose-600 hover:underline font-bold flex items-center gap-1"
                          >
                            <Trash2 size={12} /> Unregister
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!cancelTarget}
        title="Cancel Registration"
        description={`Remove "${cancelTarget?.title}" from your registered schedule?`}
        confirmLabel="Cancel Slot"
        variant="danger"
        loading={cancelling}
        onConfirm={handleConfirmUnregister}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
