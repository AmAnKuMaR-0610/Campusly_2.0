import { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Ticket,
} from 'lucide-react';
import type { CampusEvent } from '../types';
import { useAuth } from '../context/AuthContext';
import { resolveAssetUrl } from '../services/api';
import { getClubTheme } from '../utils/clubThemes';

interface EventDetailModalProps {
  event: CampusEvent | null;
  onClose: () => void;
  onConfirmRegistration: (
    eventId: string,
    details: { usn: string; name: string; teamName?: string }
  ) => void | Promise<void>;
  hasClash: boolean;
}

export default function EventDetailModal({
  event,
  onClose,
  onConfirmRegistration,
  hasClash,
}: EventDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'register'>('details');
  const { user } = useAuth();
  const [usn, setUsn] = useState(user?.usn ?? '');
  const [name, setName] = useState(user?.name ?? '');
  const [teamName, setTeamName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!event) return null;

  const isSoldOut = event.seatsLeft === 0;
  const isProctor = user?.role === 'PROCTOR';
  const isOwnClubEvent =
    user?.role === 'COORDINATOR' &&
    ((user.coordinatorClubId && user.coordinatorClubId === event.clubId) ||
      event.organizerId === user.id);

  const posterSrc = resolveAssetUrl(event.posterUrl);
  const clubTheme = getClubTheme(event.clubTheme?.themeKey);
  const year = event.date?.slice(0, 4) || '2026';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onConfirmRegistration(event.id, {
        usn: usn.trim(),
        name: name.trim(),
        teamName: teamName.trim() || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Club-Themed / Poster Header */}
        <div
          className={`relative bg-gradient-to-br ${
            event.clubTheme?.themeKey && event.clubTheme.themeKey !== 'default'
              ? clubTheme.gradientClass
              : event.posterBg
          } p-6 text-white border-b-[1.5px] border-ink shrink-0 overflow-hidden`}
        >
          {posterSrc ? (
            <>
              <img
                src={posterSrc}
                alt={event.title}
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />
            </>
          ) : (
            <div className="absolute inset-0 pointer-events-none" style={clubTheme.patternStyle} />
          )}

          <button
            onClick={onClose}
            aria-label="Close modal"
            className="relative z-10 float-right bg-white/90 hover:bg-white text-ink p-1.5 rounded-[4px] border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622] transition-all"
          >
            <X size={16} />
          </button>

          <div className="relative z-10 flex flex-wrap items-center gap-2 mb-2 text-xs font-mono font-bold uppercase tracking-wider pr-10">
            <span
              className="bg-white text-ink px-2 py-0.5 rounded-[4px] border border-ink"
              style={{ borderLeftWidth: '4px', borderLeftColor: clubTheme.accentHex }}
            >
              {event.club}
            </span>
            <span className="bg-ink/70 px-2 py-0.5 rounded-[4px] border border-white/20">
              {event.category}
            </span>
            {event.completed && (
              <span className="bg-emerald-500 text-white px-2 py-0.5 rounded-[4px] border border-white/30">
                Completed
              </span>
            )}
          </div>

          <h2 className="relative z-10 text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
            {event.title}
          </h2>

          <div className="relative z-10 flex flex-wrap items-center gap-2 mt-4 text-xs font-mono text-white/95">
            <span className="flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-[4px] border border-white/20">
              <Calendar size={13} /> {event.displayDate.month} {event.displayDate.day}, {year}
            </span>
            <span className="flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-[4px] border border-white/20">
              <Clock size={13} /> {event.time}
            </span>
            <span className="flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-[4px] border border-white/20">
              <MapPin size={13} /> {event.venue}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 shrink-0 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-3 text-center transition-colors border-r border-zinc-200 dark:border-zinc-700 ${
              activeTab === 'details'
                ? 'bg-white dark:bg-zinc-900 text-ink dark:text-white border-b-2 border-b-ink'
                : 'text-zinc-500 hover:text-ink'
            }`}
          >
            Overview &amp; Rules
          </button>
          {!isProctor && (
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`flex-1 py-3 text-center transition-colors ${
                activeTab === 'register'
                  ? 'bg-white dark:bg-zinc-900 text-ink dark:text-white border-b-2 border-b-ink'
                  : 'text-zinc-500 hover:text-ink'
              }`}
            >
              {event.isRegistered ? 'Status: Registered ✓' : 'Registration Form'}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {activeTab === 'details' ? (
            <>
              {posterSrc && (
                <div className="rounded-[6px] border-[1.5px] border-ink overflow-hidden bg-zinc-950 max-h-64">
                  <img
                    src={posterSrc}
                    alt={`${event.title} poster`}
                    className="w-full h-full max-h-64 object-contain mx-auto"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 border-[1.5px] border-ink rounded-[4px] bg-canvas dark:bg-zinc-800">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase block">
                    Availability
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-ink dark:text-zinc-100 mt-0.5 block">
                    {event.seatsLeft} / {event.totalSeats} Left
                  </span>
                </div>
                <div className="p-3 border-[1.5px] border-ink rounded-[4px] bg-[#EDF9F3]">
                  <span className="text-[10px] font-mono font-bold text-emerald-800 uppercase block">
                    Activity Score
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-emerald-950 mt-0.5 flex items-center gap-1">
                    <Sparkles size={14} /> +{event.points} Pts
                  </span>
                </div>
                <div className="p-3 border-[1.5px] border-ink rounded-[4px] bg-canvas dark:bg-zinc-800">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase block">
                    Entry
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-ink dark:text-zinc-100 mt-0.5 block truncate">
                    {event.entryFee}
                  </span>
                </div>
              </div>

              {hasClash && (
                <div className="p-3 bg-amber-50 border-[1.5px] border-ink rounded-[4px] text-xs text-amber-950">
                  <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-900">
                    <AlertTriangle size={14} />
                    <span>TIMING OVERLAP DETECTED</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-800">
                    This event clashes with your existing schedule on {event.displayDate.month}{' '}
                    {event.displayDate.day}. You will be asked to confirm if you proceed.
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-bold text-ink dark:text-zinc-100 mb-1.5 text-xs font-mono uppercase tracking-wider">
                  Event Brief
                </h4>
                <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed text-xs sm:text-sm">
                  {event.fullDesc}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-ink dark:text-zinc-100 mb-1.5 text-xs font-mono uppercase tracking-wider">
                  Eligibility &amp; Guidelines
                </h4>
                <p className="text-xs font-mono bg-zinc-100 dark:bg-zinc-800 p-2.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200">
                  📌 {event.eligibility}
                </p>
                {event.prerequisites && event.prerequisites.length > 0 && (
                  <ul className="list-disc list-inside text-xs text-zinc-600 dark:text-zinc-300 space-y-1 mt-2 pl-1">
                    {event.prerequisites.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                )}
              </div>

              {event.coordinators && event.coordinators.length > 0 && (
                <div>
                  <h4 className="font-bold text-ink dark:text-zinc-100 mb-2 text-xs font-mono uppercase tracking-wider">
                    Organizers
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {event.coordinators.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 border border-zinc-200 dark:border-zinc-700 rounded-[4px] bg-zinc-50 dark:bg-zinc-800 flex flex-col justify-between text-xs"
                      >
                        <span className="font-bold text-ink dark:text-zinc-100">
                          {c.name} ({c.role})
                        </span>
                        <span className="font-mono text-zinc-500 dark:text-zinc-400 text-[11px] mt-0.5">
                          {c.contact}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div>
              {isOwnClubEvent ? (
                <div className="text-center py-8 space-y-2">
                  <h3 className="font-bold text-base">Coordinator Restriction</h3>
                  <p className="text-xs font-mono text-zinc-500 max-w-sm mx-auto">
                    As a coordinator for {event.club}, you cannot register as a participant for your
                    own club&apos;s event. Manage this event in <strong>Manage Events</strong>.
                  </p>
                </div>
              ) : event.isRegistered ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622]">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="font-bold text-lg text-ink dark:text-zinc-100">
                    Registration Confirmed
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto font-mono">
                    Linked to <strong>{user?.email}</strong>
                    {usn ? ` (USN: ${usn})` : ''}. Attendance awards +{event.points} AICTE Activity
                    Points.
                  </p>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={async () => {
                      setIsSubmitting(true);
                      try {
                        await onConfirmRegistration(event.id, { usn, name });
                        onClose();
                      } finally {
                        setIsSubmitting(false);
                      }
                    }}
                    className="text-xs font-mono text-rose-600 hover:underline font-bold mt-2 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Cancelling…' : 'Cancel Registration'}
                  </button>
                </div>
              ) : isSoldOut ? (
                <div className="text-center py-8 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-600 mx-auto flex items-center justify-center border-[1.5px] border-ink">
                    <Ticket size={24} />
                  </div>
                  <h3 className="font-bold text-lg">Housefull / Registrations Closed</h3>
                  <p className="text-xs text-zinc-500 font-mono">
                    All {event.totalSeats} seats have been reserved.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {hasClash && (
                    <div className="p-3 bg-amber-50 border-[1.5px] border-ink rounded-[4px] text-xs text-amber-950 flex items-start gap-2">
                      <AlertTriangle size={15} className="text-amber-800 shrink-0 mt-0.5" />
                      <span>Note: You have another registered event overlapping this time slot.</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono font-bold mb-1">Student Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full text-xs font-mono border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 focus:outline-none focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-bold mb-1">USN</label>
                      <input
                        type="text"
                        placeholder="1BM22CS142"
                        value={usn}
                        onChange={(e) => setUsn(e.target.value.toUpperCase())}
                        className="w-full text-xs font-mono border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 focus:outline-none focus:bg-white uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-bold mb-1">College Email</label>
                    <input
                      type="email"
                      disabled
                      value={user?.email ?? ''}
                      className="w-full text-xs font-mono border border-zinc-300 dark:border-zinc-700 rounded-[4px] p-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    />
                  </div>

                  {event.eligibility.toLowerCase().includes('team') && (
                    <div>
                      <label className="block text-xs font-mono font-bold mb-1">
                        Team Name (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. ByteForce"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full text-xs font-mono border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 focus:outline-none focus:bg-white"
                      />
                    </div>
                  )}

                  <div className="p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-[4px] text-[11px] font-mono text-zinc-600 dark:text-zinc-300 flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-700 shrink-0" />
                    <span>Instant seat reservation &amp; reminder synced to your Campusly calendar.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[#c2553a] hover:bg-[#a83f26] text-white font-mono text-xs font-bold py-3 px-4 rounded-[6px] border-[1.5px] border-ink shadow-[3px_3px_0px_#2b2622] transition-all active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Securing Slot…' : `Confirm Registration • ${event.entryFee}`}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {activeTab === 'details' && !isProctor && (
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 flex items-center justify-between shrink-0">
            <span className="text-xs font-mono text-zinc-600 dark:text-zinc-300">
              {isSoldOut ? '0 Seats Left' : `${event.seatsLeft} slots remaining`}
            </span>
            <button
              type="button"
              disabled={isOwnClubEvent}
              onClick={() => setActiveTab('register')}
              className={`font-mono text-xs font-bold py-2.5 px-5 rounded-[6px] border-[1.5px] border-ink shadow-[3px_3px_0px_#2b2622] transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                event.isRegistered
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : isSoldOut
                  ? 'bg-zinc-300 text-zinc-600 cursor-not-allowed'
                  : 'bg-[#c2553a] text-white hover:bg-[#a83f26]'
              }`}
            >
              {isOwnClubEvent
                ? 'Own Club Event'
                : event.isRegistered
                ? 'View Registration'
                : isSoldOut
                ? 'Sold Out'
                : 'Register Now →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
