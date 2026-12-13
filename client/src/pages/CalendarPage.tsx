import Dialog from '../components/Dialog';
import { Link } from 'react-router-dom';
import PageLoadError from '../components/PageLoadError';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bell,
  BellRing,
  MapPin,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  fetchMyCalendar,
  getErrorMessage,
  resolveCalendarClashApi,
  toggleCalendarReminderApi,
} from '../services/api';
import type { CalendarData, CalendarTimelineItem } from '../types';
import { useToast } from '../context/ToastContext';
import { useDashboard } from '../context/DashboardContext';

function slotHeaderTint(item: CalendarTimelineItem) {
  if (item.slotStatus === 'overlap') {
    return {
      barBg: 'bg-orange-50/90 dark:bg-[#2a1d17]',
      clubText: 'text-orange-800 dark:text-orange-300',
      dotColor: 'bg-amber-500 ring-amber-500/20',
      pillClass: 'bg-amber-500/15 text-amber-900 dark:text-amber-300',
      pillLabel: '⚠ Overlap Detected',
    };
  }
  if (item.slotStatus === 'saved') {
    return {
      barBg: 'bg-lime-50/90 dark:bg-lime-950/30',
      clubText: 'text-lime-800 dark:text-lime-300',
      dotColor: 'bg-[var(--action)] ring-[var(--accent)]/20',
      pillClass:
        'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]',
      pillLabel: 'Saved Session',
    };
  }
  if (item.slotStatus === 'attended') {
    return {
      barBg: 'bg-emerald-50/90 dark:bg-emerald-950/30',
      clubText: 'text-emerald-800 dark:text-emerald-300',
      dotColor: 'bg-emerald-500 ring-emerald-500/20',
      pillClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
      pillLabel: '✓ Attended',
    };
  }
  return {
    barBg: 'bg-indigo-50/90 dark:bg-indigo-950/35',
    clubText: 'text-indigo-700 dark:text-indigo-300',
    dotColor: 'bg-indigo-600 ring-indigo-500/20',
    pillClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
    pillLabel: '✓ Confirmed Slot',
  };
}

export default function CalendarPage() {
  const { showToast } = useToast();
  const { refreshCounts } = useDashboard();

  const [data, setData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'past' | 'clashes'>('all');

  const [clashModal, setClashModal] = useState<{
    keepEventId: string;
    keepTitle: string;
    dropEventId: string;
    dropTitle: string;
    overlapLabel: string;
  } | null>(null);
  const [resolving, setResolving] = useState(false);

  const fetchCalendarData = useCallback(async () => {
    const res = await fetchMyCalendar();
    return res;
  }, []);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCalendarData();
      setData(res);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchCalendarData]);

  useEffect(() => {
    let active = true;
    fetchCalendarData()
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
  }, [fetchCalendarData]);

  const timeline = useMemo(() => data?.timeline ?? [], [data]);
  const pastAttended = useMemo(() => data?.pastAttended ?? [], [data]);
  const clashesList = useMemo(
    () => timeline.filter((t) => t.slotStatus === 'overlap'),
    [timeline]
  );
  const upcomingRegisteredCount = data?.count ?? 0;

  const displayedItems = useMemo(() => {
    if (activeTab === 'upcoming') {
      return timeline.filter((t) => t.slotStatus === 'confirmed' || t.slotStatus === 'overlap');
    }
    if (activeTab === 'past') return pastAttended;
    if (activeTab === 'clashes') return clashesList;
    return timeline;
  }, [activeTab, timeline, pastAttended, clashesList]);

  const handleToggleReminder = async (item: CalendarTimelineItem) => {
    if (!item.eventId) return;
    try {
      const res = await toggleCalendarReminderApi(item.eventId);
      setData((prev) =>
        prev
          ? {
              ...prev,
              timeline: prev.timeline.map((t) =>
                t.eventId === item.eventId ? { ...t, reminderEnabled: res.reminderEnabled } : t
              ),
            }
          : prev
      );
      showToast(
        res.reminderEnabled ? 'Added to your in-app reminders' : 'Reminder turned off',
        'success'
      );
      await refreshCounts();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openClashResolverFor = (item?: CalendarTimelineItem) => {
    if (item && item.overlapWith && item.eventId) {
      setClashModal({
        keepEventId: item.overlapWith.eventId,
        keepTitle: item.overlapWith.title,
        dropEventId: item.eventId,
        dropTitle: item.title,
        overlapLabel: item.overlapWith.overlapLabel,
      });
      return;
    }
    const first = data?.kpi?.firstConflict;
    if (first) {
      setClashModal({
        keepEventId: first.a,
        keepTitle: first.aTitle || 'First event',
        dropEventId: first.b,
        dropTitle: first.bTitle || 'Conflicting event',
        overlapLabel: first.overlapLabel || `${first.overlapMinutes}m`,
      });
    }
  };

  const handleConfirmResolve = async (chosenKeepId: string, chosenDropId: string) => {
    setResolving(true);
    try {
      await resolveCalendarClashApi(chosenKeepId, chosenDropId);
      showToast('Schedule conflict resolved cleanly', 'success');
      setClashModal(null);
      await Promise.all([loadCalendar(), refreshCounts()]);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setResolving(false);
    }
  };

  const kpi = data?.kpi;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-balance text-[var(--text-primary)]">
          My Schedule &amp; Timeline
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Review your registrations, saved sessions and past activities.
        </p>
      </div>

      {loading ? (
        <div role="status" aria-label="Loading calendar" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="campus-card h-36 animate-pulse p-5" />
          ))}
        </div>
      ) : error ? (
        <PageLoadError section="Your calendar" message={error} onRetry={loadCalendar} />
      ) : (
        <>
          {/* 3 KPI Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Next Up On Campus */}
            <div className="campus-card p-5 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                  <Clock size={12} /> Next Up On Campus
                </span>
                {kpi?.nextEvent ? (
                  <>
                    <h2 className="font-display font-bold text-base text-[var(--text-primary)] mt-2 break-words">
                      {kpi.nextEvent.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {kpi.nextEvent.dayName}, {kpi.nextEvent.displayDate.month}{' '}
                      {kpi.nextEvent.displayDate.day} • {kpi.nextEvent.startTime} @{' '}
                      {kpi.nextEvent.venue.split(',')[0]}
                    </p>
                  </>
                ) : (
                  <h2 className="font-display font-bold text-base mt-2">{upcomingRegisteredCount ? 'Sessions in progress' : 'No upcoming registrations'}</h2>
                )}
              </div>
              {kpi?.nextEvent ? (
                <p className="mt-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  ● {kpi.nextEvent.seatLabel}
                </p>
              ) : (
                <Link to="/dashboard" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline self-start">
                  Browse events <ArrowRight size={14} />
                </Link>
              )}
            </div>

            {/* 2. Schedule Overlaps */}
            <div
              className={`campus-card p-5 flex flex-col justify-between ${
                (kpi?.conflictCount ?? 0) > 0
                  ? 'border-amber-500/45 bg-amber-50/30 dark:bg-amber-950/15'
                  : ''
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-amber-900 dark:text-amber-400">
                    <AlertTriangle size={12} className="shrink-0" /> Schedule Overlaps
                  </span>
                  {(kpi?.conflictCount ?? 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-800 dark:text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0">
                      Action Required
                    </span>
                  )}
                </div>

                {(kpi?.conflictCount ?? 0) > 0 && kpi?.firstConflict ? (
                  <>
                    <h2 className="font-display font-bold text-base text-amber-800 dark:text-amber-300 mt-2">
                      {kpi.conflictCount} Conflict{kpi.conflictCount > 1 ? 's' : ''} Detected
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                      {kpi.firstConflict.bTitle} overlaps with {kpi.firstConflict.aTitle} by{' '}
                      {kpi.firstConflict.overlapLabel}.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="font-display font-bold text-base text-emerald-800 dark:text-emerald-400 mt-2">
                      0 Conflicts Detected
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      All confirmed time slots are clash-free.
                    </p>
                  </>
                )}
              </div>

              {(kpi?.conflictCount ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => openClashResolverFor()}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline self-start"
                >
                  Resolve Conflict <ArrowRight size={13} />
                </button>
              )}
            </div>

            {/* 3. Completed Participation */}
            <div className="campus-card p-5 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  <CheckCircle2 size={12} /> Completed Participation
                </span>
                <h2 className="font-display font-bold text-base text-[var(--text-primary)] mt-2">
                  {kpi?.completedCount ?? 0} {kpi?.completedCount === 1 ? 'event' : 'events'} attended
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {kpi?.loggedPoints ?? 0} verified AICTE activity points
                </p>
              </div>
              <p className="mt-3 text-xs font-semibold">
                <Link className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline" to="/dashboard/portfolio">
                  {kpi?.allVerified ? 'View verified certificates' : 'View Portfolio'} <ArrowRight size={14} />
                </Link>
              </p>
            </div>
          </div>

          {/* Filter Tabs + Semester Tag */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Schedule filters" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {[
                { key: 'all', label: `Schedule (${timeline.length})` },
                { key: 'upcoming', label: `Upcoming (${upcomingRegisteredCount})` },
                { key: 'past', label: `Attended (${pastAttended.length})` },
                { key: 'clashes', label: `Clashes (${clashesList.length})` },
              ].map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveTab(t.key as typeof activeTab)}
                    className={`px-2 sm:px-4 py-3 sm:py-2 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#29252A] text-white dark:bg-[var(--action)] dark:text-white shadow-sm'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Campus time · IST
            </span>
          </div>

          {/* Vertical Timeline Feed */}
          {displayedItems.length === 0 ? (
            <div role="status" className="campus-card p-8 sm:p-12 text-center space-y-2">
              <h2 className="font-display font-bold text-base">
                {activeTab === 'clashes' ? 'No schedule conflicts' : activeTab === 'past'
                  ? 'No verified activities yet' : activeTab === 'upcoming' ? 'No upcoming registrations' : 'Your schedule is empty'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {activeTab === 'clashes' ? 'Any overlapping registrations will appear here.'
                  : activeTab === 'past' ? 'Verified activities will appear here after attendance or certificate approval.'
                  : activeTab === 'upcoming' ? 'Register for an event to see it here.'
                  : 'Register for an event or save one from the Events Feed to see it here.'}
              </p>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-[9px] sm:before:left-[11px] before:top-4 before:bottom-4 before:w-[2px] before:bg-[var(--border)]">
              {displayedItems.map((item) => {
                const tint = slotHeaderTint(item);
                const headerTitle = `${item.club.toUpperCase()}${item.department ? ' · ' + item.department.toUpperCase() : ''} · ${item.dayName}`;

                return (
                  <div key={`${item.slotStatus}-${item.id}`} className="relative">
                    {/* Timeline Rail Dot */}
                    <span
                      className={`absolute -left-[22px] sm:-left-[27px] top-4 w-3 h-3 rounded-full ring-4 ${tint.dotColor}`}
                    />

                    <article className="campus-card overflow-hidden">
                      {/* Header Strip */}
                      <div
                        className={`${tint.barBg} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]/60`}
                      >
                        <span
                          className={`text-xs font-mono font-bold tracking-wide break-words min-w-0 ${tint.clubText}`}
                        >
                          {headerTitle}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${tint.pillClass}`}
                        >
                          {tint.pillLabel}
                        </span>
                      </div>

                      {/* Card Content */}
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-12 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] flex flex-col items-center justify-center shrink-0 py-1.5">
                            <span className="text-xs font-mono font-semibold text-[var(--text-secondary)] uppercase leading-none">
                              {item.displayDate.month}
                            </span>
                            <span className="text-lg font-display font-bold text-[var(--text-primary)] leading-tight mt-0.5">
                              {item.displayDate.day}
                            </span>
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <h3 className="font-display font-bold text-base text-[var(--text-primary)] break-words">
                              {item.title}
                            </h3>

                            {item.overlapWith && (
                              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-medium">
                                <AlertTriangle size={13} className="shrink-0" />
                                <span>
                                  Overlaps by {item.overlapWith.overlapLabel} with{' '}
                                  {item.overlapWith.title}
                                </span>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={12} /> {item.time}
                                {item.endTimeIso.slice(0, 10) !== item.startTimeIso.slice(0, 10) && (
                                  <span>(ends {new Date(item.endTimeIso).toLocaleDateString('en-GB', {
                                    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short',
                                  })})</span>
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1 break-words min-w-0">
                                <MapPin className="shrink-0" size={12} /> {item.venue}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0 self-end sm:self-center">
                          <span className="text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                            +{item.points} Pts
                          </span>

                          {item.slotStatus === 'overlap' ? (
                            <button
                              type="button"
                              onClick={() => openClashResolverFor(item)}
                              className="px-4 py-2 rounded-full bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold shadow-xs transition-opacity"
                            >
                              Resolve Clash
                            </button>
                          ) : item.slotStatus === 'saved' ? (
                            <span className="text-xs text-[var(--text-secondary)]">Register to set a reminder</span>
                          ) : item.slotStatus !== 'attended' ? (
                            <button
                              type="button"
                              aria-pressed={item.reminderEnabled}
                              onClick={() => void handleToggleReminder(item)}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors ${
                                item.reminderEnabled
                                  ? 'bg-[var(--accent-light)] border-[var(--accent)]/40 text-[var(--accent)]'
                                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]'
                              }`}
                            >
                              {item.reminderEnabled ? (
                                <>
                                  <BellRing size={13} /> Reminder Set
                                </>
                              ) : (
                                <>
                                  <Bell size={13} /> Save Reminder
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Clash Resolution Modal */}
      {clashModal && (
        <Dialog label="Resolve schedule clash"
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onDismiss={() => setClashModal(null)}
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-mono font-bold uppercase text-amber-800 dark:text-amber-300">
                  Resolve Schedule Clash ({clashModal.overlapLabel})
                </span>
                <h2 className="font-display text-lg font-bold mt-0.5">
                  Choose Which Session to Keep
                </h2>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setClashModal(null)}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              Keeping one event automatically drops your conflicting seat in the other so your
              calendar stays clean.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={resolving}
                onClick={() =>
                  void handleConfirmResolve(clashModal.keepEventId, clashModal.dropEventId)
                }
                className="w-full text-left p-3.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--accent)] transition-colors"
              >
                <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 uppercase">
                  Option A — Keep
                </span>
                <p className="font-semibold text-sm text-[var(--text-primary)] mt-0.5">
                  {clashModal.keepTitle}
                </p>
              </button>

              <button
                type="button"
                disabled={resolving}
                onClick={() =>
                  void handleConfirmResolve(clashModal.dropEventId, clashModal.keepEventId)
                }
                className="w-full text-left p-3.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--accent)] transition-colors"
              >
                <span className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300 uppercase">
                  Option B — Keep Instead
                </span>
                <p className="font-semibold text-sm text-[var(--text-primary)] mt-0.5">
                  {clashModal.dropTitle}
                </p>
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
