import { useCallback, useEffect, useState } from 'react';
import { Bell, Clock, AlertTriangle, Calendar, CheckCircle2, Trash2 } from 'lucide-react';
import {
  deleteReminderApi,
  fetchReminders,
  getErrorMessage,
  markAllRemindersReadApi,
  toggleReminderReadApi,
} from '../services/api';
import type { ReminderItem } from '../types';
import { useToast } from '../context/ToastContext';
import { useDashboard } from '../context/DashboardContext';

export default function RemindersPage() {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { showToast } = useToast();
  const { refreshCounts } = useDashboard();

  const loadReminders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchReminders();
      setReminders(data.reminders);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchReminders()
      .then((data) => {
        if (!active) return;
        setReminders(data.reminders);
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

  const markAllAsRead = async () => {
    try {
      await markAllRemindersReadApi();
      setReminders((prev) => prev.map((r) => ({ ...r, isRead: true })));
      showToast('All reminders marked as read', 'success');
      refreshCounts().catch(() => {});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const deleteReminder = async (id: string) => {
    const backup = reminders;
    setReminders((prev) => prev.filter((r) => r.id !== id));
    try {
      await deleteReminderApi(id);
      refreshCounts().catch(() => {});
    } catch (err) {
      setReminders(backup);
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleReadStatus = async (id: string) => {
    try {
      const updated = await toggleReminderReadApi(id);
      setReminders((prev) => prev.map((r) => (r.id === id ? updated : r)));
      refreshCounts().catch(() => {});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const filteredReminders = reminders.filter((r) => {
    if (activeFilter === 'unread') return !r.isRead;
    return true;
  });

  const unreadCount = reminders.filter((r) => !r.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Reminders &amp; Alerts
            </h1>
            {unreadCount > 0 && (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 border border-amber-500/40 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] font-mono mt-1">
            Registration confirmations, saved event reminders, and schedule collision warnings.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="px-4 py-2 text-xs font-semibold campus-btn-secondary rounded-full flex items-center gap-1.5 self-start sm:self-auto"
          >
            <CheckCircle2 size={13} className="text-emerald-800 dark:text-emerald-300" /> Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 font-mono text-xs font-bold">
        <button
          type="button"
          aria-pressed={activeFilter === 'all'}
          onClick={() => setActiveFilter('all')}
          className={`px-4 py-1.5 rounded-full transition-all ${
            activeFilter === 'all' ? 'campus-chip-active shadow-sm' : 'campus-chip'
          }`}
        >
          All ({reminders.length})
        </button>
        <button
          type="button"
          aria-pressed={activeFilter === 'unread'}
          onClick={() => setActiveFilter('unread')}
          className={`px-4 py-1.5 rounded-full transition-all ${
            activeFilter === 'unread' ? 'campus-chip-active shadow-sm' : 'campus-chip'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 campus-card animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-[14px] text-xs font-mono text-rose-800 dark:text-rose-300 font-bold flex justify-between">
          <span>Could not load reminders: {error}</span>
          <button onClick={loadReminders} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {filteredReminders.length === 0 ? (
            <div className="campus-card p-8 text-center text-[var(--text-secondary)] font-mono text-sm">
              {activeFilter === 'unread'
                ? 'No unread reminders right now.'
                : 'No reminders yet. Register for an event to receive an in-app confirmation!'}
            </div>
          ) : (
            filteredReminders.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleReadStatus(item.id)}
                className={`p-4 campus-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer ${
                  item.isRead ? 'border-[var(--border)]' : 'border-[var(--accent)]/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-2 rounded-xl border border-[var(--border)] shrink-0 ${
                      item.category === 'urgent'
                        ? 'bg-amber-500/15 text-amber-900 dark:text-amber-300'
                        : item.category === 'portfolio'
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {item.category === 'urgent' ? (
                      <AlertTriangle size={16} />
                    ) : item.category === 'portfolio' ? (
                      <Calendar size={16} />
                    ) : (
                      <Bell size={16} />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm font-bold ${
                          item.isRead
                            ? 'text-[var(--text-secondary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        <button type="button" className="text-left" aria-pressed={item.isRead} onClick={(e) => { e.stopPropagation(); void toggleReadStatus(item.id); }}>{item.title}</button>
                      </h3>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-secondary)] mt-1">
                      <span className="flex items-center gap-1">
                        <Clock size={11} /> {item.eventDate}
                      </span>
                      <span>•</span>
                      <span>{item.venue}</span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0 self-end sm:self-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 border border-[var(--border)] rounded-full bg-[var(--surface-secondary)] text-[var(--text-primary)]">
                    {item.timeNotice}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteReminder(item.id)}
                    title="Dismiss notification"
                    className="p-1.5 border border-[var(--border)] rounded-lg text-[var(--text-secondary)] hover:border-rose-500 hover:bg-rose-500/10 hover:text-rose-800 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
