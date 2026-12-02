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
            <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100">
              Reminders & Alerts
            </h1>
            {unreadCount > 0 && (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 border-[1.5px] border-ink rounded-full bg-amber-100 text-amber-950 shadow-[2px_2px_0px_#2b2622]">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Registration confirmations, upcoming event check-ins, and schedule collision warnings.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="px-3 py-1.5 text-xs font-mono font-bold border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-900 shadow-[2px_2px_0px_#2b2622] hover:bg-zinc-50 transition-all flex items-center gap-1.5 self-start sm:self-auto"
          >
            <CheckCircle2 size={13} className="text-emerald-600" /> Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 font-mono text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveFilter('all')}
          className={`px-3.5 py-1.5 rounded-full border-[1.5px] border-ink transition-all ${
            activeFilter === 'all'
              ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
              : 'bg-white text-ink hover:bg-zinc-100'
          }`}
        >
          All ({reminders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('unread')}
          className={`px-3.5 py-1.5 rounded-full border-[1.5px] border-ink transition-all ${
            activeFilter === 'unread'
              ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
              : 'bg-white text-ink hover:bg-zinc-100'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load reminders: {error}</span>
          <button onClick={loadReminders} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {filteredReminders.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-zinc-500 font-mono text-sm">
              {activeFilter === 'unread'
                ? 'No unread reminders right now.'
                : "No reminders yet. Register for an event to receive check-in alerts!"}
            </div>
          ) : (
            filteredReminders.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleReadStatus(item.id)}
                className={`p-4 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all cursor-pointer ${
                  item.isRead
                    ? 'bg-white dark:bg-zinc-900 opacity-80'
                    : 'bg-[#FFFDF5] dark:bg-zinc-800'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-2 rounded-[4px] border border-ink shrink-0 ${
                      item.category === 'urgent'
                        ? 'bg-amber-100 text-amber-900'
                        : item.category === 'portfolio'
                        ? 'bg-[#EDF9F3] text-emerald-950'
                        : 'bg-[#EFF2FE] text-indigo-950'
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
                          item.isRead ? 'text-zinc-700 dark:text-zinc-300' : 'text-ink dark:text-white'
                        }`}
                      >
                        {item.title}
                      </h3>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 mt-1">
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
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 border border-ink rounded-[4px] bg-white dark:bg-zinc-900 shadow-[1.5px_1.5px_0px_#2b2622]">
                    {item.timeNotice}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteReminder(item.id)}
                    title="Dismiss notification"
                    className="p-1.5 border border-zinc-300 rounded-[4px] hover:border-ink hover:bg-rose-50 hover:text-rose-600 transition-colors"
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
