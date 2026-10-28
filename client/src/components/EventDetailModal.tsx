import { useState } from 'react';
import { 
  X, Calendar, Clock, MapPin, Sparkles, Users, 
  AlertTriangle, ShieldCheck, CheckCircle2, Ticket 
} from 'lucide-react';
import type { CampusEvent } from '../types';

interface EventDetailModalProps {
  event: CampusEvent | null;
  onClose: () => void;
  onConfirmRegistration: (eventId: string, details: { usn: string; name: string }) => void;
  hasClash: boolean;
}

export default function EventDetailModal({ 
  event, 
  onClose, 
  onConfirmRegistration, 
  hasClash 
}: EventDetailModalProps) {
  if (!event) return null;

  const [activeTab, setActiveTab] = useState<'details' | 'register'>(
    event.isRegistered ? 'details' : 'register'
  );
  
  // Registration form inputs
  const [usn, setUsn] = useState('1BM22CS142');
  const [name, setName] = useState('Rahul S.');
  const [teamName, setTeamName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      onConfirmRegistration(event.id, { usn, name });
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  const isSoldOut = event.seatsLeft === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Poster Header */}
        <div className={`relative bg-gradient-to-br ${event.posterBg} p-6 text-white border-b-brutal border-ink shrink-0`}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/90 hover:bg-white text-ink p-1.5 rounded-brutal-sm border border-ink shadow-brutal-sm transition-all"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-2 mb-2 text-xs font-mono font-bold uppercase tracking-wider">
            <span className="bg-white text-ink px-2 py-0.5 rounded-brutal-sm border border-ink">
              {event.club}
            </span>
            <span className="bg-ink/60 backdrop-blur-md px-2 py-0.5 rounded-brutal-sm border border-white/20">
              {event.category}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white leading-tight">
            {event.title}
          </h2>

          <div className="flex flex-wrap items-center gap-3 mt-4 text-xs font-mono text-white/90">
            <span className="flex items-center gap-1 bg-black/30 px-2.5 py-1 rounded border border-white/20">
              <Calendar size={13} /> {event.displayDate.month} {event.displayDate.day}, 2026
            </span>
            <span className="flex items-center gap-1 bg-black/30 px-2.5 py-1 rounded border border-white/20">
              <Clock size={13} /> {event.time}
            </span>
            <span className="flex items-center gap-1 bg-black/30 px-2.5 py-1 rounded border border-white/20">
              <MapPin size={13} /> {event.venue}
            </span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-zinc-200 bg-zinc-50 shrink-0 font-mono text-xs font-bold">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-3 text-center transition-colors border-r border-zinc-200 ${
              activeTab === 'details' ? 'bg-white text-ink border-b-2 border-b-ink' : 'text-zinc-500 hover:text-ink'
            }`}
          >
            Overview & Rules
          </button>
          <button
            onClick={() => setActiveTab('register')}
            className={`flex-1 py-3 text-center transition-colors ${
              activeTab === 'register' ? 'bg-white text-ink border-b-2 border-b-ink' : 'text-zinc-500 hover:text-ink'
            }`}
          >
            {event.isRegistered ? 'Status: Registered ✓' : 'Registration Form'}
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {activeTab === 'details' ? (
            <>
              {/* Seat & Points Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 border-brutal border-ink rounded-brutal-sm bg-canvas">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 block uppercase">Capacity</span>
                  <span className="text-base font-bold font-mono text-ink mt-0.5 block">
                    {event.seatsLeft} / {event.totalSeats} Left
                  </span>
                </div>
                <div className="p-3 border-brutal border-ink rounded-brutal-sm bg-category-sportsBg">
                  <span className="text-[10px] font-mono font-bold text-emerald-800 block uppercase">AICTE Score</span>
                  <span className="text-base font-bold font-mono text-emerald-950 mt-0.5 flex items-center gap-1">
                    <Sparkles size={14} /> +{event.points} Points
                  </span>
                </div>
                <div className="p-3 border-brutal border-ink rounded-brutal-sm bg-canvas col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 block uppercase">Entry Fee</span>
                  <span className="text-base font-bold font-mono text-ink mt-0.5 block">
                    {event.entryFee}
                  </span>
                </div>
              </div>

              {/* Clash Notice in Details */}
              {hasClash && (
                <div className="p-3 bg-action-warningBg border-brutal border-ink rounded-brutal-sm text-xs text-amber-950">
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    <AlertTriangle size={14} className="text-amber-800" />
                    <span>TIMING OVERLAP DETECTED</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    This event clashes with your existing schedule on {event.displayDate.month} {event.displayDate.day}. 
                    Registering will create duplicate commitments on your calendar.
                  </p>
                </div>
              )}

              {/* Event Description */}
              <div>
                <h4 className="font-bold text-ink mb-1.5 text-xs font-mono uppercase tracking-wider">
                  About The Event
                </h4>
                <p className="text-zinc-600 leading-relaxed text-xs sm:text-sm">
                  {event.fullDesc}
                </p>
              </div>

              {/* Eligibility & Prerequisites */}
              <div className="space-y-2">
                <h4 className="font-bold text-ink text-xs font-mono uppercase tracking-wider">
                  Eligibility & Guidelines
                </h4>
                <p className="text-xs font-mono bg-zinc-100 p-2.5 rounded-brutal-sm border border-zinc-300 text-zinc-700">
                  📌 {event.eligibility}
                </p>
                {event.prerequisites && (
                  <ul className="list-disc list-inside text-xs text-zinc-600 space-y-1 pl-1">
                    {event.prerequisites.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Coordinators Contact */}
              <div>
                <h4 className="font-bold text-ink mb-2 text-xs font-mono uppercase tracking-wider">
                  Event Organizers
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {event.coordinators.map((c, idx) => (
                    <div key={idx} className="p-2.5 border border-zinc-200 rounded-brutal-sm bg-zinc-50 flex flex-col justify-between text-xs">
                      <span className="font-bold">{c.name} ({c.role})</span>
                      <span className="font-mono text-zinc-500 text-[11px] mt-0.5">{c.contact}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Registration Tab */
            <div>
              {event.isRegistered ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-brutal border-ink shadow-brutal-sm">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="font-bold text-lg">You are Registered!</h3>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto font-mono">
                    Your attendance badge is linked to USN <strong>{usn}</strong>. +{event.points} AICTE Activity Points will be credited post attendance scan.
                  </p>
                  <button
                    onClick={() => onConfirmRegistration(event.id, { usn, name })}
                    className="text-xs font-mono text-rose-600 hover:underline font-bold mt-2"
                  >
                    Cancel Registration
                  </button>
                </div>
              ) : isSoldOut ? (
                <div className="text-center py-8 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-600 mx-auto flex items-center justify-center border-brutal border-ink">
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
                    <div className="p-3 bg-action-warningBg border-brutal border-ink rounded-brutal-sm text-xs text-amber-950 flex items-start gap-2">
                      <AlertTriangle size={15} className="text-amber-800 shrink-0 mt-0.5" />
                      <span>
                        <strong>Note:</strong> You have a registered event at this time. Proceeding will confirm your registration despite the schedule conflict.
                      </span>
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
                        className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2.5 bg-canvas focus:outline-none focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-bold mb-1">College USN</label>
                      <input
                        type="text"
                        required
                        value={usn}
                        onChange={(e) => setUsn(e.target.value)}
                        className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2.5 bg-canvas focus:outline-none focus:bg-white uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-bold mb-1">Institutional Email</label>
                    <input
                      type="email"
                      disabled
                      value={`${usn.toLowerCase()}@bmsce.ac.in`}
                      className="w-full text-xs font-mono border border-zinc-300 rounded-brutal-sm p-2.5 bg-zinc-100 text-zinc-500 cursor-not-allowed"
                    />
                  </div>

                  {event.eligibility.includes('Teams') && (
                    <div>
                      <label className="block text-xs font-mono font-bold mb-1">Squad / Team Name (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. ByteForce"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2.5 bg-canvas focus:outline-none focus:bg-white"
                      />
                    </div>
                  )}

                  <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-brutal-sm text-[11px] font-mono text-zinc-600 flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-700 shrink-0" />
                    <span>Free claim. Instant confirmation sent to campus email.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-action-primary text-white font-mono text-xs font-bold py-3 px-4 rounded-brutal border-brutal border-ink shadow-brutal hover:bg-action-primaryHover transition-all active:translate-x-0.5 active:translate-y-0.5"
                  >
                    {isSubmitting ? 'Securing Slot...' : `Confirm Registration • Free`}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer (when on Details tab) */}
        {activeTab === 'details' && (
          <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
            <span className="text-xs font-mono text-zinc-600">
              {isSoldOut ? '0 Seats Left' : `${event.seatsLeft} slots remaining`}
            </span>
            <button
              onClick={() => setActiveTab('register')}
              className={`font-mono text-xs font-bold py-2 px-5 rounded-brutal border-brutal border-ink shadow-brutal transition-all ${
                event.isRegistered 
                  ? 'bg-category-sports text-white hover:bg-emerald-600' 
                  : isSoldOut 
                  ? 'bg-zinc-300 text-zinc-600 cursor-not-allowed'
                  : 'bg-action-primary text-white hover:bg-action-primaryHover'
              }`}
            >
              {event.isRegistered ? 'View Registration Details' : isSoldOut ? 'Sold Out' : 'Register Now →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}