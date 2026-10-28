import { Calendar as CalendarIcon, Download, Clock, MapPin, AlertTriangle } from 'lucide-react';
import { MOCK_EVENTS } from '../data/mockData';

export default function CalendarPage() {
  const registeredEvents = MOCK_EVENTS.filter((e) => e.isRegistered || e.id === 'evt-2');

  return (
    <div>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Schedule & Calendar</h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Visual timetable of registered events and conflict resolution.
          </p>
        </div>

        <button className="bg-white border-brutal border-ink rounded-brutal shadow-brutal px-4 py-2 font-mono text-xs font-bold flex items-center gap-2 hover:bg-zinc-50 active:translate-x-0.5 active:translate-y-0.5">
          <Download size={14} /> Export to Google Calendar (.ics)
        </button>
      </div>

      {/* Week Timeline Schedule View */}
      <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal p-6 mb-8">
        <div className="flex items-center gap-2 font-mono text-xs font-bold mb-6 pb-4 border-b border-zinc-200">
          <CalendarIcon size={16} />
          <span>WEEK 43 • OCTOBER 24 - OCTOBER 30, 2026</span>
        </div>

        {/* Schedule Day Blocks */}
        <div className="space-y-6">
          {/* Day: Saturday Oct 24 */}
          <div>
            <div className="inline-block bg-ink text-white font-mono text-xs font-bold px-3 py-1 rounded-brutal-sm shadow-brutal-sm mb-3">
              SATURDAY, OCT 24
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Event 1 */}
              <div className="p-4 border-brutal border-ink rounded-brutal-sm bg-category-techBg/40 shadow-brutal-sm">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-mono text-[10px] font-bold uppercase bg-white border border-ink px-1.5 py-0.5 rounded">
                    Confirmed Slot
                  </span>
                  <span className="font-mono text-xs font-bold flex items-center gap-1">
                    <Clock size={12} /> 09:00 AM – 01:00 PM
                  </span>
                </div>
                <h3 className="font-bold text-base">HackBMSCE: 24h Build Sprint</h3>
                <p className="text-xs text-zinc-600 flex items-center gap-1 mt-1">
                  <MapPin size={12} /> BSN Hall, Platinum Block
                </p>
              </div>

              {/* Event 2 (Overlapping slot) */}
              <div className="p-4 border-brutal border-amber-500 rounded-brutal-sm bg-action-warningBg/60 shadow-brutal-sm relative">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-mono text-[10px] font-bold uppercase bg-action-warning text-ink border border-ink px-1.5 py-0.5 rounded flex items-center gap-1">
                    <AlertTriangle size={10} /> Conflict Detected
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-900 flex items-center gap-1">
                    <Clock size={12} /> 10:30 AM – 01:30 PM
                  </span>
                </div>
                <h3 className="font-bold text-base text-amber-950">Utsav 2026: Music Auditions</h3>
                <p className="text-xs text-amber-800 flex items-center gap-1 mt-1">
                  <MapPin size={12} /> Quadrangle Stage
                </p>
                <span className="block text-[11px] font-mono text-amber-700 mt-2 font-medium">
                  ⚠️ Overlaps by 2h 30m with HackBMSCE
                </span>
              </div>
            </div>
          </div>

          {/* Day: Monday Oct 26 */}
          <div>
            <div className="inline-block bg-canvas text-ink border border-ink font-mono text-xs font-bold px-3 py-1 rounded-brutal-sm mb-3">
              MONDAY, OCT 26
            </div>
            <div className="p-4 border-brutal border-ink rounded-brutal-sm bg-category-fsaeBg/40 shadow-brutal-sm max-w-md">
              <div className="flex justify-between items-start mb-2">
                <span className="font-mono text-[10px] font-bold uppercase bg-white border border-ink px-1.5 py-0.5 rounded">
                  Bookmarked
                </span>
                <span className="font-mono text-xs font-bold flex items-center gap-1">
                  <Clock size={12} /> 03:30 PM – 06:00 PM
                </span>
              </div>
              <h3 className="font-bold text-base">Chassis & Powertrain Induction</h3>
              <p className="text-xs text-zinc-600 flex items-center gap-1 mt-1">
                <MapPin size={12} /> Workshop Bay B
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}