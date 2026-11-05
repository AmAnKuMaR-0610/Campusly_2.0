import { useState, useMemo } from 'react';
import { 
  Bookmark, AlertTriangle, Clock, MapPin, Sparkles, ArrowRight, Check,
  Terminal, Music2, Wrench, Trophy, HeartHandshake, Briefcase, X, Layers
} from 'lucide-react';
import { MOCK_EVENTS } from '../data/mockData';
import type { CampusEvent, EventCategory } from '../types';
import EventDetailModal from '../components/EventDetailModal';

export default function EventsPage() {
  const [events, setEvents] = useState<CampusEvent[]>(MOCK_EVENTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyAvailableSeats, setOnlyAvailableSeats] = useState(false);
  const [onlyHighPoints, setOnlyHighPoints] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['evt-1', 'evt-3']);
  const [selectedModalEvent, setSelectedModalEvent] = useState<CampusEvent | null>(null);
  const [isBannerVisible, setIsBannerVisible] = useState(true);

  const CURRENT_USER_POINTS = 42;

  const handleConfirmRegistration = (eventId: string) => {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id === eventId) {
          const nextRegistered = !evt.isRegistered;
          return {
            ...evt,
            isRegistered: nextRegistered,
            seatsLeft: nextRegistered ? Math.max(0, evt.seatsLeft - 1) : evt.seatsLeft + 1,
          };
        }
        return evt;
      })
    );
  };

  const toggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkedIds((prev) => 
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      const matchesCategory = selectedCategory === 'all' || evt.category === selectedCategory;
      const matchesSeats = !onlyAvailableSeats || evt.seatsLeft > 0;
      const matchesPoints = !onlyHighPoints || evt.points >= 12;
      const matchesSaved = !onlySaved || bookmarkedIds.includes(evt.id);
      return matchesCategory && matchesSeats && matchesPoints && matchesSaved;
    });
  }, [events, selectedCategory, onlyAvailableSeats, onlyHighPoints, onlySaved, bookmarkedIds]);

  const getCategoryMeta = (category: EventCategory) => {
    switch (category) {
      case 'cultural':
        return { 
          stripBg: 'bg-[#FFF3EE]', 
          stripText: 'text-[#9A2C14]', 
          tagBg: 'bg-[#FF5C35] text-white',
          Icon: Music2,
        };
      case 'hardware':
        return { 
          stripBg: 'bg-[#FEF5E7]', 
          stripText: 'text-[#92400E]', 
          tagBg: 'bg-[#D97706] text-white',
          Icon: Wrench,
        };
      case 'sports':
        return { 
          stripBg: 'bg-[#EDF9F3]', 
          stripText: 'text-[#065F46]', 
          tagBg: 'bg-[#059669] text-white',
          Icon: Trophy,
        };
      case 'volunteering':
        return { 
          stripBg: 'bg-[#F5EDFD]', 
          stripText: 'text-[#6B21A8]', 
          tagBg: 'bg-[#7C3AED] text-white',
          Icon: HeartHandshake,
        };
      case 'recruitment':
        return { 
          stripBg: 'bg-[#EFF5FE]', 
          stripText: 'text-[#1E40AF]', 
          tagBg: 'bg-[#2563EB] text-white',
          Icon: Briefcase,
        };
      case 'technical':
      default:
        return { 
          stripBg: 'bg-[#EFF2FE]', 
          stripText: 'text-[#3730A3]', 
          tagBg: 'bg-[#4F46E5] text-white',
          Icon: Terminal,
        };
    }
  };

  const categoryFilters = [
    { 
      id: 'all', 
      label: 'All Events', 
      icon: Layers, 
      accentColor: 'text-[#2b2622]', 
      iconBg: 'bg-zinc-100' 
    },
    { 
      id: 'technical', 
      label: 'Technical', 
      icon: Terminal, 
      accentColor: 'text-[#4F46E5]', 
      iconBg: 'bg-[#EEF2FF]' 
    },
    { 
      id: 'recruitment', 
      label: 'Club Recruitments', 
      icon: Briefcase, 
      accentColor: 'text-[#2563EB]', 
      iconBg: 'bg-[#EFF5FE]' 
    },
    { 
      id: 'volunteering', 
      label: 'Volunteering', 
      icon: HeartHandshake, 
      accentColor: 'text-[#7C3AED]', 
      iconBg: 'bg-[#F5EDFD]' 
    },
    { 
      id: 'cultural', 
      label: 'Cultural & Arts', 
      icon: Music2, 
      accentColor: 'text-[#FF5C35]', 
      iconBg: 'bg-[#FFF3EE]' 
    },
    { 
      id: 'hardware', 
      label: 'Hardware & FSAE', 
      icon: Wrench, 
      accentColor: 'text-[#D97706]', 
      iconBg: 'bg-[#FEF5E7]' 
    },
    { 
      id: 'sports', 
      label: 'Sports & Athletics', 
      icon: Trophy, 
      accentColor: 'text-[#059669]', 
      iconBg: 'bg-[#EDF9F3]' 
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Live Banner */}
      {isBannerVisible && (
        <div className="bg-[#EDE9FE] border-[1.5px] border-[#2b2622] rounded-[6px] p-3 shadow-[3px_3px_0px_#2b2622] flex items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-[#2b2622]">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
            <span>HAPPENING NOW: Robotics Open Lab @ Mech 102 (Closes in 45m)</span>
          </div>
          <button 
            onClick={() => setIsBannerVisible(false)}
            title="Dismiss banner"
            className="p-1 text-[#2b2622]/60 hover:text-[#2b2622] rounded-[4px] hover:bg-white/50 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2. Heading Row with Rectangular Quick Toggles */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight font-sans text-[#2b2622]">
              Campus Events & Sessions
            </h1>
            <span className="text-xs font-mono font-bold px-2 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-white text-[#2b2622]">
              {filteredEvents.length} Active
            </span>
          </div>

          {/* Quick Filter Rectangular Chips */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setOnlySaved(!onlySaved)}
              className={`text-xs font-mono font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] transition-all flex items-center gap-1.5 ${
                onlySaved 
                  ? 'bg-[#2b2622] text-[#fff8ee] border-[#2b2622] shadow-[2px_2px_0px_#2b2622]' 
                  : 'bg-white text-[#2b2622] border-[#2b2622] hover:bg-zinc-50'
              }`}
            >
              <Bookmark size={11} className={onlySaved ? 'fill-[#fff8ee]' : 'text-[#c2553a]'} />
              Saved ({bookmarkedIds.length})
            </button>

            <button
              onClick={() => setOnlyAvailableSeats(!onlyAvailableSeats)}
              className={`text-xs font-mono font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] transition-all ${
                onlyAvailableSeats 
                  ? 'bg-[#2b2622] text-[#fff8ee] border-[#2b2622] shadow-[2px_2px_0px_#2b2622]' 
                  : 'bg-white text-[#2b2622] border-[#2b2622] hover:bg-zinc-50'
              }`}
            >
              Has Seats
            </button>

            <button
              onClick={() => setOnlyHighPoints(!onlyHighPoints)}
              className={`text-xs font-mono font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] transition-all flex items-center gap-1.5 ${
                onlyHighPoints 
                  ? 'bg-[#065F46] text-[#fff8ee] border-[#065F46] shadow-[2px_2px_0px_#065F46]' 
                  : 'bg-white text-[#2b2622] border-[#2b2622] hover:bg-zinc-50'
              }`}
            >
              <Sparkles size={11} className={onlyHighPoints ? 'text-[#fff8ee]' : 'text-emerald-600'} />
              High Points (12+)
            </button>
          </div>
        </div>

        {/* 3. Rectangular Filter Chips with Embedded Category Colors */}
        <div 
          className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full"
          style={{
            scrollbarWidth: 'none',
            maskImage: 'linear-gradient(90deg, #000 95%, transparent)',
            WebkitMaskImage: 'linear-gradient(90deg, #000 95%, transparent)',
          }}
        >
          {categoryFilters.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`text-xs font-sans font-semibold pl-2 pr-3 py-1.5 rounded-[6px] transition-all flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-[#2b2622] text-[#fff8ee] border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622]'
                    : 'bg-white text-[#2b2622] border-[1.5px] border-[#2b2622]/40 hover:border-[#2b2622] hover:bg-zinc-50'
                }`}
              >
                <span 
                  className={`p-1 rounded-[4px] flex items-center justify-center transition-colors ${
                    isActive 
                      ? 'bg-white/15 text-[#fff8ee]' 
                      : `${cat.iconBg} ${cat.accentColor}`
                  }`}
                >
                  <Icon size={12} strokeWidth={2.5} />
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Event Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filteredEvents.map((evt) => {
          const { stripBg, stripText, tagBg, Icon } = getCategoryMeta(evt.category);
          
          const hasClash =
            !evt.isRegistered &&
            events.some(
              (other) =>
                other.isRegistered &&
                other.id !== evt.id &&
                other.startTimeIso < evt.endTimeIso &&
                other.endTimeIso > evt.startTimeIso
            );

          const isSoldOut = evt.seatsLeft === 0;
          const isUrgent = evt.seatsLeft > 0 && evt.seatsLeft <= 10;
          const isBookmarked = bookmarkedIds.includes(evt.id);

          return (
            <div
              key={evt.id}
              onClick={() => setSelectedModalEvent(evt)}
              className={`bg-white rounded-[6px] overflow-hidden flex flex-col justify-between transition-all duration-200 ease-out cursor-pointer group ${
                isSoldOut
                  ? 'opacity-65 grayscale-[35%] border-[1.5px] border-zinc-300 shadow-none'
                  : 'border-[1.5px] border-[#2b2622] shadow-[3px_3px_0px_#2b2622] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0px_#2b2622]'
              }`}
            >
              <div className="flex-1 flex flex-col">
                {/* Header Strip */}
                <div className={`${stripBg} border-b-[1.5px] ${isSoldOut ? 'border-zinc-300' : 'border-[#2b2622]'} px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold ${stripText}`}>
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className={`p-1 rounded-[4px] shrink-0 ${tagBg}`}>
                      <Icon size={11} />
                    </span>
                    <span className="truncate">{evt.club}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Header Clash Badge */}
                    {hasClash && (
                      <span 
                        title="Timing overlaps with registered HackBMSCE (09:00 AM)"
                        className="bg-amber-100 text-amber-950 border border-amber-400 px-1.5 py-0.5 text-[10px] uppercase font-bold rounded-[4px] flex items-center gap-0.5 cursor-help"
                      >
                        <AlertTriangle size={10} className="text-amber-800" /> Clash
                      </span>
                    )}

                    {/* High-Contrast Urgency Badge */}
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase font-mono font-bold rounded-[4px] border shrink-0 transition-colors ${
                        isSoldOut
                          ? 'bg-zinc-200 text-zinc-600 border-zinc-300'
                          : isUrgent
                          ? 'bg-[#E11D48] text-[#FFFDF5] border border-[#2b2622] shadow-[1px_1px_0px_#2b2622] animate-pulse font-black'
                          : 'bg-white text-zinc-700 border-[#2b2622]/20'
                      }`}
                    >
                      {isSoldOut ? 'Sold Out' : `${evt.seatsLeft} Seats`}
                    </span>
                  </div>
                </div>

                {/* Card Main Body */}
                <div className="p-5 flex-1 flex flex-col">
                  {/* Date & Title Anchor */}
                  <div className="flex items-start gap-3.5">
                    {/* Date Block */}
                    <div className="border border-[#2b2622]/30 rounded-[4px] p-1.5 text-center font-mono leading-none bg-[#F7F6F2] shrink-0 w-12 transition-transform duration-200 group-hover:scale-[1.03]">
                      <span className="block text-[10px] font-bold text-zinc-500 uppercase">
                        {evt.displayDate.month}
                      </span>
                      <span className="block text-lg font-black mt-1 text-[#2b2622]">{evt.displayDate.day}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base leading-snug text-[#2b2622] font-sans transition-colors line-clamp-2 group-hover:text-black">
                        {evt.title}
                      </h3>
                      <p className="text-xs text-zinc-600 font-sans mt-1.5 line-clamp-2 leading-relaxed">
                        {evt.shortDesc}
                      </p>
                    </div>
                  </div>

                  {/* Points Badge */}
                  <div className="mt-3.5 flex items-center gap-2">
                    <span 
                      title={`Adds ${evt.points} points towards graduation clearance`}
                      className="bg-emerald-100/90 text-emerald-950 border border-emerald-400 px-2.5 py-0.5 rounded-[4px] text-[11px] font-mono font-bold flex items-center gap-1 transition-all group-hover:border-emerald-600"
                    >
                      <Sparkles size={11} className="text-emerald-800" />
                      +{evt.points} Pts 
                      <span className="text-emerald-900 font-semibold">
                        (→ {CURRENT_USER_POINTS + evt.points}/100)
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Footer: Scannable Time & Venue with Ellipsis */}
              <div 
                className="px-5 pb-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-3 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Left: Metadata with clean ellipsis & title tooltip */}
                <div className="flex flex-col leading-tight min-w-0 flex-1 mr-1">
                  <span className="flex items-center gap-1.5 text-[13px] font-sans font-semibold text-[#2b2622] whitespace-nowrap">
                    <Clock size={12} className="text-zinc-500 shrink-0" />
                    {evt.time.split(' - ')[0]}
                  </span>
                  <span 
                    className="flex items-center gap-1 text-[11px] text-zinc-600 font-mono mt-0.5 min-w-0 cursor-help" 
                    title={evt.venue}
                  >
                    <MapPin size={11} className="text-zinc-400 shrink-0" />
                    <span className="truncate">{evt.venue.split(',')[0]}</span>
                  </span>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 justify-end shrink-0">
                  <button
                    onClick={() => setSelectedModalEvent(evt)}
                    disabled={isSoldOut}
                    className={`h-[38px] px-3.5 font-mono text-xs font-bold rounded-[6px] border-[1.5px] flex items-center justify-center gap-1.5 transition-all duration-200 ease-out whitespace-nowrap ${
                      !isSoldOut ? 'hover:px-4' : ''
                    } ${
                      evt.isRegistered
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-500 shadow-[2px_2px_0px_#059669] hover:bg-emerald-100'
                        : hasClash
                        ? 'bg-amber-50 text-amber-950 border-amber-500 shadow-[2px_2px_0px_#D97706] hover:bg-amber-100'
                        : isSoldOut
                        ? 'bg-zinc-100 text-zinc-400 border-zinc-300 border-dashed cursor-not-allowed shadow-none'
                        : 'bg-[#c2553a] text-[#fff8ee] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] hover:bg-[#a83f26] hover:shadow-[3px_3px_0px_#2b2622] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                    }`}
                  >
                    {evt.isRegistered ? (
                      <>
                        <Check size={13} className="text-emerald-700" /> 
                        <span>Registered</span>
                      </>
                    ) : hasClash ? (
                      <span>Resolve Clash</span>
                    ) : isSoldOut ? (
                      <span>Closed</span>
                    ) : (
                      <>
                        <span>Register Now</span>
                        <ArrowRight size={13} className="transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>

                  {/* Bookmark Button */}
                  <button
                    onClick={(e) => toggleBookmark(evt.id, e)}
                    title={isBookmarked ? "Remove bookmark" : "Bookmark event"}
                    className={`h-[38px] w-[38px] shrink-0 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center transition-all duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                      isBookmarked 
                        ? 'bg-[#FFF3EE]' 
                        : 'bg-white hover:bg-zinc-50'
                    }`}
                  >
                    <Bookmark 
                      size={15} 
                      className={isBookmarked ? 'fill-[#c2553a] text-[#c2553a]' : 'text-[#2b2622]'} 
                    />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal */}
      <EventDetailModal
        event={selectedModalEvent}
        onClose={() => setSelectedModalEvent(null)}
        onConfirmRegistration={handleConfirmRegistration}
        hasClash={
          selectedModalEvent
            ? !selectedModalEvent.isRegistered &&
              events.some(
                (other) =>
                  other.isRegistered &&
                  other.id !== selectedModalEvent.id &&
                  other.startTimeIso < selectedModalEvent.endTimeIso &&
                  other.endTimeIso > selectedModalEvent.startTimeIso
              )
            : false
        }
      />
    </div>
  );
}