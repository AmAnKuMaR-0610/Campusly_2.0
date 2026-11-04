import { useState } from 'react';
import { Bell, Clock, AlertTriangle, Calendar, CheckCircle2, Trash2 } from 'lucide-react';

interface ReminderItem {
  id: string;
  title: string;
  category: 'urgent' | 'event' | 'portfolio';
  timeNotice: string;
  eventDate: string;
  venue: string;
  isRead: boolean;
}

const INITIAL_REMINDERS: ReminderItem[] = [
  {
    id: 'rem-1',
    title: 'HackBMSCE: 24h Build Sprint starts tomorrow',
    category: 'event',
    timeNotice: 'Starts in 18 hours',
    eventDate: 'Oct 24 • 09:00 AM',
    venue: 'BSN Hall, Platinum Block',
    isRead: false,
  },
  {
    id: 'rem-2',
    title: 'Utsav 2026: Music audition registrations closing',
    category: 'urgent',
    timeNotice: 'Closes in 2 days',
    eventDate: 'Oct 24 • 10:30 AM',
    venue: 'Quadrangle Stage',
    isRead: false,
  },
  {
    id: 'rem-3',
    title: 'Schedule Conflict Alert: Overlap between HackBMSCE & Utsav',
    category: 'urgent',
    timeNotice: 'Action required',
    eventDate: 'Oct 24 • 10:30 AM – 01:00 PM',
    venue: 'Overlapping sessions',
    isRead: false,
  },
  {
    id: 'rem-4',
    title: 'Submit participation certificate for IEEE Extreme Hackathon',
    category: 'portfolio',
    timeNotice: 'Pending verification',
    eventDate: 'AICTE Activity Points (+20 pts)',
    venue: 'Dean Academics Portal',
    isRead: true,
  },
];

export default function RemindersPage() {
  const [reminders, setReminders] = useState<ReminderItem[]>(INITIAL_REMINDERS);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');

  const markAllAsRead = () => {
    setReminders((prev) => prev.map((r) => ({ ...r, isRead: true })));
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const toggleReadStatus = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isRead: !r.isRead } : r))
    );
  };

  const filteredReminders = reminders.filter((r) => {
    if (activeFilter === 'unread') return !r.isRead;
    return true;
  });

  const unreadCount = reminders.filter((r) => !r.isRead).length;

  return (
    <div>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Reminders & Alerts</h1>
            {unreadCount > 0 && (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 border-brutal border-ink rounded-full bg-action-warningBg text-amber-950 shadow-brutal-sm">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Deadlines, upcoming event check-ins, and schedule collision warnings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="px-3 py-1.5 text-xs font-mono font-bold border-brutal border-ink rounded-brutal bg-white shadow-brutal hover:bg-zinc-50 transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 size={13} className="text-emerald-600" /> Mark All as Read
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-6 font-mono text-xs font-bold">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-3.5 py-1.5 rounded-full border-brutal border-ink transition-all ${
            activeFilter === 'all'
              ? 'bg-ink text-white shadow-brutal-sm'
              : 'bg-white text-ink hover:bg-zinc-100'
          }`}
        >
          All ({reminders.length})
        </button>
        <button
          onClick={() => setActiveFilter('unread')}
          className={`px-3.5 py-1.5 rounded-full border-brutal border-ink transition-all ${
            activeFilter === 'unread'
              ? 'bg-ink text-white shadow-brutal-sm'
              : 'bg-white text-ink hover:bg-zinc-100'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Reminders List */}
      <div className="space-y-3">
        {filteredReminders.length === 0 ? (
          <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal p-8 text-center text-zinc-500 font-mono text-sm">
            No reminders right now. You're completely up to date!
          </div>
        ) : (
          filteredReminders.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleReadStatus(item.id)}
              className={`p-4 border-brutal border-ink rounded-brutal shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all cursor-pointer ${
                item.isRead ? 'bg-white opacity-85' : 'bg-[#FFFDF5]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2 rounded-brutal-sm border border-ink shrink-0 ${
                    item.category === 'urgent'
                      ? 'bg-action-warningBg text-amber-900'
                      : item.category === 'portfolio'
                      ? 'bg-category-sportsBg text-emerald-950'
                      : 'bg-category-techBg text-indigo-950'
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
                    <h3 className={`text-sm font-bold ${item.isRead ? 'text-zinc-700' : 'text-ink'}`}>
                      {item.title}
                    </h3>
                    {!item.isRead && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 mt-1">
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
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 border border-ink rounded-brutal-sm bg-white shadow-brutal-sm">
                  {item.timeNotice}
                </span>
                <button
                  onClick={() => deleteReminder(item.id)}
                  title="Dismiss notification"
                  className="p-1.5 border border-zinc-300 rounded-brutal-sm hover:border-ink hover:bg-rose-50 hover:text-rose-600 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}