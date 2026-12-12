import Dialog from './Dialog';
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
  onUnregister: (id: string) => Promise<void>;
}

export default function EventDetailModal({
  event,
  onClose,
  onConfirmRegistration,
  onUnregister,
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
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog label="Event details and registration"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onDismiss={onClose}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Club-Themed / Poster Header */}
        <div
          className={`relative bg-slate-900 bg-gradient-to-br bg-blend-multiply ${
            event.clubTheme?.themeKey && event.clubTheme.themeKey !== 'default'
              ? clubTheme.gradientClass
              : event.posterBg
          } p-6 text-white border-b border-[var(--border)] shrink-0 overflow-hidden`}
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
            className="relative z-10 float-right bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-full border border-white/25 transition-all"
          >
            <X size={16} />
          </button>

          <div className="relative z-10 flex flex-wrap items-center gap-2 mb-2 text-xs font-mono font-bold uppercase tracking-wider pr-10">
            <span
              className="bg-white/95 text-[#29252A] px-2.5 py-0.5 rounded-full"
              style={{ borderLeftWidth: '4px', borderLeftColor: clubTheme.accentHex }}
            >
              {event.club}
            </span>
            <span className="bg-black/50 text-white px-2.5 py-0.5 rounded-full border border-white/20">
              {event.category}
            </span>
            {event.completed && (
              <span className="bg-emerald-500 text-white px-2.5 py-0.5 rounded-full">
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
        <div className="flex border-b border-[var(--border)] bg-[var(--surface-secondary)]/50 shrink-0 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-3 text-center transition-colors border-r border-[var(--border)] ${
              activeTab === 'details'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] border-b-2 border-b-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] border-b-2 border-b-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                <div className="rounded-xl border border-[var(--border)] overflow-hidden bg-zinc-950 max-h-64">
                  <img
                    src={posterSrc}
                    alt={`${event.title} poster`}
                    className="w-full h-full max-h-64 object-contain mx-auto"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 border border-[var(--border)] rounded-xl bg-[var(--surface-secondary)]">
                  <span className="text-xs font-mono font-bold text-[var(--text-secondary)] uppercase block">
                    Availability
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-[var(--text-primary)] mt-0.5 block">
                    {event.seatsLeft} / {event.totalSeats} Left
                  </span>
                </div>
                <div className="p-3 border border-emerald-500/30 rounded-xl bg-emerald-500/12">
                  <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 uppercase block">
                    Activity Score
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-emerald-800 dark:text-emerald-300 mt-0.5 flex items-center gap-1">
                    <Sparkles size={14} /> +{event.points} Pts
                  </span>
                </div>
                <div className="p-3 border border-[var(--border)] rounded-xl bg-[var(--surface-secondary)]">
                  <span className="text-xs font-mono font-bold text-[var(--text-secondary)] uppercase block">
                    Entry
                  </span>
                  <span className="text-sm sm:text-base font-bold font-mono text-[var(--text-primary)] mt-0.5 block truncate">
                    {event.entryFee}
                  </span>
                </div>
              </div>

              {hasClash && (
                <div className="p-3 bg-amber-500/12 border border-amber-500/35 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    <AlertTriangle size={14} />
                    <span>TIMING OVERLAP DETECTED</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    This event clashes with your existing schedule on {event.displayDate.month}{' '}
                    {event.displayDate.day}. You will be asked to confirm if you proceed.
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-bold text-[var(--text-primary)] mb-1.5 text-xs font-mono uppercase tracking-wider">
                  Event Brief
                </h4>
                <p className="text-[var(--text-secondary)] leading-relaxed text-xs sm:text-sm">
                  {event.fullDesc}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[var(--text-primary)] mb-1.5 text-xs font-mono uppercase tracking-wider">
                  Eligibility &amp; Guidelines
                </h4>
                <p className="text-xs font-mono bg-[var(--surface-secondary)] p-2.5 rounded-xl border border-[var(--border)] text-[var(--text-primary)]">
                  📌 {event.eligibility}
                </p>
                {event.prerequisites && event.prerequisites.length > 0 && (
                  <ul className="list-disc list-inside text-xs text-[var(--text-secondary)] space-y-1 mt-2 pl-1">
                    {event.prerequisites.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                )}
              </div>

              {event.coordinators && event.coordinators.length > 0 && (
                <div>
                  <h4 className="font-bold text-[var(--text-primary)] mb-2 text-xs font-mono uppercase tracking-wider">
                    Organizers
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {event.coordinators.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 border border-[var(--border)] rounded-xl bg-[var(--surface-secondary)] flex flex-col justify-between text-xs"
                      >
                        <span className="font-bold text-[var(--text-primary)]">
                          {c.name} ({c.role})
                        </span>
                        <span className="font-mono text-[var(--text-secondary)] text-xs mt-0.5">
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
                  <p className="text-xs font-mono text-[var(--text-secondary)] max-w-sm mx-auto">
                    As a coordinator for {event.club}, you cannot register as a participant for your
                    own club&apos;s event. Manage this event in <strong>Coordinator Studio</strong>.
                  </p>
                </div>
              ) : event.isRegistered ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 mx-auto flex items-center justify-center border border-emerald-500/30">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="font-bold text-lg text-[var(--text-primary)]">
                    Registration Confirmed
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto font-mono">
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
                        await onUnregister(event.id);
                      } finally {
                        setIsSubmitting(false);
                      }
                    }}
                    className="text-xs font-mono text-rose-800 dark:text-rose-400 hover:underline font-bold mt-2 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Cancelling…' : 'Cancel Registration'}
                  </button>
                </div>
              ) : isSoldOut ? (
                <div className="text-center py-8 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)] mx-auto flex items-center justify-center border border-[var(--border)]">
                    <Ticket size={24} />
                  </div>
                  <h3 className="font-bold text-lg">Housefull / Registrations Closed</h3>
                  <p className="text-xs text-[var(--text-secondary)] font-mono">
                    All {event.totalSeats} seats have been reserved.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {hasClash && (
                    <div className="p-3 bg-amber-500/12 border border-amber-500/35 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                      <span>Note: You have another registered event overlapping this time slot.</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="eventdetailmodal-student-name" className="block text-xs font-mono font-bold mb-1">Student Name</label>
                      <input id="eventdetailmodal-student-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full text-xs font-mono campus-input rounded-xl p-2.5"
                      />
                    </div>
                    <div>
                      <label htmlFor="eventdetailmodal-usn" className="block text-xs font-mono font-bold mb-1">USN</label>
                      <input id="eventdetailmodal-usn"
                        type="text"
                        placeholder="1BM22CS142"
                        value={usn}
                        onChange={(e) => setUsn(e.target.value.toUpperCase())}
                        className="w-full text-xs font-mono campus-input rounded-xl p-2.5 uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="eventdetailmodal-college-email" className="block text-xs font-mono font-bold mb-1">College Email</label>
                    <input id="eventdetailmodal-college-email"
                      type="email"
                      disabled
                      value={user?.email ?? ''}
                      className="w-full text-xs font-mono border border-[var(--border)] rounded-xl p-2.5 bg-[var(--surface-secondary)] text-[var(--text-secondary)] opacity-75 cursor-not-allowed"
                    />
                  </div>

                  {event.eligibility.toLowerCase().includes('team') && (
                    <div>
                      <label htmlFor="eventdetailmodal-team-name-optional" className="block text-xs font-mono font-bold mb-1">
                        Team Name (Optional)
                      </label>
                      <input id="eventdetailmodal-team-name-optional"
                        type="text"
                        placeholder="e.g. ByteForce"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full text-xs font-mono campus-input rounded-xl p-2.5"
                      />
                    </div>
                  )}

                  <div className="p-3 bg-[var(--surface-secondary)] border border-[var(--border)] rounded-xl text-xs font-mono text-[var(--text-secondary)] flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-800 dark:text-emerald-300 shrink-0" />
                    <span>Instant seat reservation &amp; reminder synced to your Campusly calendar.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[var(--action)] hover:opacity-95 text-white font-mono text-xs font-bold py-3 px-4 rounded-full transition-all disabled:opacity-60"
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
          <div className="p-4 border-t border-[var(--border)] bg-[var(--surface-secondary)]/60 flex items-center justify-between shrink-0">
            <span className="text-xs font-mono text-[var(--text-secondary)]">
              {isSoldOut ? '0 Seats Left' : `${event.seatsLeft} slots remaining`}
            </span>
            <button
              type="button"
              disabled={isOwnClubEvent}
              onClick={() => setActiveTab('register')}
              className={`font-mono text-xs font-bold py-2.5 px-5 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                event.isRegistered
                  ? 'bg-emerald-800 text-white hover:bg-emerald-700'
                  : isSoldOut
                  ? 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
                  : 'bg-[var(--action)] text-white hover:opacity-95'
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
    </Dialog>
  );
}
