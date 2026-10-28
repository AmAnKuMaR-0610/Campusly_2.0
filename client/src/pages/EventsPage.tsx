import { useState } from 'react';
import { ArrowRight, Bookmark, AlertTriangle, Users, MapPin, Clock, Check } from 'lucide-react';
import { MOCK_EVENTS } from '../data/mockData';
import type { CampusEvent } from '../types';

export default function EventsPage() {
  const [events, setEvents] = useState<CampusEvent[]>(MOCK_EVENTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeSquadModal, setActiveSquadModal] = useState<CampusEvent | null>(null);

  // Toggle registration on client state
  const handleToggleRegister = (id: string) => {
    setEvents((prev) =>
      prev.map((evt) => (evt.id === id ? { ...evt, isRegistered: !evt.isRegistered } : evt))
    );
  };

  const filteredEvents = events.filter((evt) => {
    if (selectedCategory === 'all') return true;
    return evt.category === selectedCategory;
  });

  return (
    <div>
      {/* 1. Live Banner */}
      <div className="bg-action-liveBg border-brutal border-ink rounded-brutal p-3 shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
        <div className="flex items-center gap-2 text-xs font-mono font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
          <span>HAPPENING NOW: Robotics Open Lab @ Mech 102 (Closes in 45m)</span>
        </div>
        <span className="text-xs font-mono text-action-liveAccent font-bold hover:underline cursor-pointer">
          ★ UTSAV 2026: Audition Registrations close in 2 days →
        </span>
      </div>

      {/* 2. Header & Category Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Campus Events & Sessions</h1>
          <span className="text-xs font-mono font-bold px-2 py-0.5 border-brutal border-ink rounded-full bg-white shadow-brutal-sm">
            {filteredEvents.length} Active
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['all', 'technical', 'cultural', 'hardware'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border-brutal border-ink transition-all capitalize ${
                selectedCategory === cat ? 'bg-ink text-white shadow-brutal-sm' : 'bg-white text-ink hover:bg-zinc-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Enriched Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map((evt) => {
          // Check if this event clashes with an already registered event
          const hasClash =
            !evt.isRegistered &&
            evt.id === 'evt-2' &&
            events.find((e) => e.id === 'evt-1')?.isRegistered;

          return (
            <div
              key={evt.id}
              className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal overflow-hidden flex flex-col justify-between hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg transition-all"
            >
              <div>
                {/* Header Strip */}
                <div className="bg-category-techBg border-b-brutal border-ink px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold">
                  <span>{evt.club}</span>
                  <span className="bg-white border-brutal border-ink rounded-brutal-sm px-2 py-0.5 text-[10px] uppercase font-bold shadow-brutal-sm">
                    {evt.registrationStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="p-5">
                  {/* Date & Title */}
                  <div className="flex items-start gap-3">
                    <div className="border-brutal border-ink rounded-brutal-sm p-2 text-center font-mono leading-none bg-canvas shadow-brutal-sm w-12 shrink-0">
                      <span className="block text-[10px] font-bold text-zinc-500 uppercase">{evt.displayDate.month}</span>
                      <span className="block text-lg font-black mt-1">{evt.displayDate.day}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-base leading-snug">{evt.title}</h3>
                      <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{evt.shortDesc}</p>
                    </div>
                  </div>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap gap-1.5 mt-4 text-[11px] font-mono">
                    <span className="border-brutal border-ink rounded-brutal-sm px-2 py-0.5 bg-canvas flex items-center gap-1">
                      <Clock size={11} /> {evt.time}
                    </span>
                    <span className="border-brutal border-ink rounded-brutal-sm px-2 py-0.5 bg-canvas flex items-center gap-1">
                      <MapPin size={11} /> {evt.venue}
                    </span>
                    <span className="border-brutal border-ink rounded-brutal-sm px-2 py-0.5 bg-category-sportsBg text-emerald-900 font-bold">
                      ★ +{evt.points} AICTE Pts
                    </span>
                    <span className="border border-zinc-300 rounded-brutal-sm px-2 py-0.5 text-zinc-600">
                      {evt.eligibility}
                    </span>
                  </div>

                  {/* Teammate Matchmaker Pill */}
                  {evt.squadPosts && evt.squadPosts.length > 0 && (
                    <div className="mt-4 p-2 bg-indigo-50 border border-indigo-200 rounded-brutal-sm flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-indigo-900 font-medium">
                        <Users size={13} />
                        <span>{evt.squadPosts.length} looking for squad</span>
                      </div>
                      <button
                        onClick={() => setActiveSquadModal(evt)}
                        className="text-[11px] font-bold font-mono text-indigo-700 hover:underline"
                      >
                        View Posts &rarr;
                      </button>
                    </div>
                  )}

                  {/* Conflict Notice if Clash Detected */}
                  {hasClash && (
                    <div className="mt-4 bg-action-warningBg border-brutal border-ink rounded-brutal-sm p-3 shadow-brutal-sm text-xs font-sans">
                      <div className="flex items-center gap-1 font-bold text-amber-900 mb-1">
                        <AlertTriangle size={13} className="text-amber-800" />
                        <span>SCHEDULE OVERLAP DETECTED</span>
                      </div>
                      <p className="text-amber-800 text-[11px] leading-relaxed">
                        Clashes with registered <strong>'HackBMSCE'</strong> (09:00 AM – 01:00 PM).
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-5 pt-0 flex items-center gap-2">
                <button
                  onClick={() => handleToggleRegister(evt.id)}
                  className={`flex-1 font-mono text-xs font-bold py-2.5 px-3 rounded-brutal border-brutal border-ink shadow-brutal flex items-center justify-center gap-1.5 transition-all active:translate-x-0.5 active:translate-y-0.5 ${
                    evt.isRegistered
                      ? 'bg-category-sports text-white hover:bg-emerald-600'
                      : hasClash
                      ? 'bg-action-warning text-ink hover:bg-amber-400'
                      : 'bg-action-primary text-white hover:bg-action-primaryHover'
                  }`}
                >
                  {evt.isRegistered ? (
                    <>
                      <Check size={14} /> Registered / Attending
                    </>
                  ) : hasClash ? (
                    'Resolve Clash & Register'
                  ) : (
                    <>
                      Register Now <ArrowRight size={13} />
                    </>
                  )}
                </button>
                <button className="p-2.5 border-brutal border-ink rounded-brutal shadow-brutal bg-white hover:bg-canvas">
                  <Bookmark size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Squad Matchmaker Modal */}
      {activeSquadModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal-lg p-6 max-w-md w-full">
            <h2 className="text-lg font-bold mb-1">Looking for Squad: {activeSquadModal.title}</h2>
            <p className="text-xs text-zinc-500 font-mono mb-4">Connect directly with students seeking teammates.</p>

            <div className="space-y-2 mb-6">
              {activeSquadModal.squadPosts?.map((sq) => (
                <div key={sq.id} className="p-3 border-brutal border-ink rounded-brutal-sm bg-canvas flex justify-between items-center">
                  <div>
                    <span className="block text-xs font-bold">{sq.roleNeeded}</span>
                    <span className="block text-[11px] font-mono text-zinc-500">Posted by {sq.author}</span>
                  </div>
                  <span className="text-xs font-mono font-bold bg-white px-2 py-1 border border-ink rounded">
                    {sq.contact}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setActiveSquadModal(null)}
              className="w-full bg-ink text-white font-mono text-xs font-bold py-2 rounded-brutal border-brutal border-ink"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}