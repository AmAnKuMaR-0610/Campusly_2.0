import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  AlertTriangle,
  Clock,
  MapPin,
  Sparkles,
  ArrowRight,
  Check,
  Terminal,
  Music2,
  Wrench,
  Trophy,
  HeartHandshake,
  Briefcase,
  X,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDashboard } from '../context/DashboardContext';
import {
  fetchEventsPaginated,
  fetchClubs,
  registerForEvent,
  unregisterFromEvent,
  setBookmark,
  getClashes,
  getErrorMessage,
  resolveAssetUrl,
} from '../services/api';
import type { CampusEvent, Club, EventCategory } from '../types';
import EventDetailModal from '../components/EventDetailModal';
import ConfirmModal from '../components/ConfirmModal';

const PAGE_LIMIT = 9;

export default function EventsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const { searchQuery, setSearchQuery, refreshCounts } = useDashboard();
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyAvailableSeats, setOnlyAvailableSeats] = useState(false);
  const [onlyHighPoints, setOnlyHighPoints] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [selectedModalEvent, setSelectedModalEvent] = useState<CampusEvent | null>(null);
  const [isBannerVisible, setIsBannerVisible] = useState(true);

  const [clashPending, setClashPending] = useState<{
    eventId: string;
    details?: { usn: string; name: string; teamName?: string };
    clashes: string;
  } | null>(null);
  const [confirmingClash, setConfirmingClash] = useState(false);

  const clubFilterId = searchParams.get('club') || '';
  const CURRENT_USER_POINTS = user?.points ?? 0;

  const isOwnClubEvent = (evt: CampusEvent) =>
    user?.role === 'COORDINATOR' &&
    ((user.coordinatorClubId && user.coordinatorClubId === evt.clubId) || evt.organizerId === user.id);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, clubRows] = await Promise.all([
        fetchEventsPaginated({
          category: selectedCategory,
          q: searchQuery,
          clubId: clubFilterId || undefined,
          hasSeats: onlyAvailableSeats,
          highPoints: onlyHighPoints,
          saved: onlySaved,
          page,
          limit: PAGE_LIMIT,
        }),
        fetchClubs(),
      ]);
      setEvents(evRes.events);
      setTotalPages(evRes.totalPages);
      setTotalEvents(evRes.total);
      setClubs(clubRows);
      setBookmarkedIds(evRes.events.filter((e) => e.isBookmarked).map((e) => e.id));
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, clubFilterId, onlyAvailableSeats, onlyHighPoints, onlySaved, page]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchEventsPaginated({
        category: selectedCategory,
        q: searchQuery,
        clubId: clubFilterId || undefined,
        hasSeats: onlyAvailableSeats,
        highPoints: onlyHighPoints,
        saved: onlySaved,
        page,
        limit: PAGE_LIMIT,
      }),
      fetchClubs(),
    ])
      .then(([evRes, clubRows]) => {
        if (!active) return;
        setEvents(evRes.events);
        setTotalPages(evRes.totalPages);
        setTotalEvents(evRes.total);
        setClubs(clubRows);
        setBookmarkedIds(evRes.events.filter((e) => e.isBookmarked).map((e) => e.id));
        setLoadError('');
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, clubFilterId, onlyAvailableSeats, onlyHighPoints, onlySaved, page]);

  const applyUpdatedEvent = (updated: CampusEvent) =>
    setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));

  const handleConfirmRegistration = async (
    eventId: string,
    details?: { usn: string; name: string; teamName?: string }
  ) => {
    const evt = events.find((e) => e.id === eventId);
    if (!evt) return;
    try {
      if (evt.isRegistered) {
        const res = await unregisterFromEvent(eventId);
        applyUpdatedEvent(res.data.event);
        showToast(`Cancelled registration for ${evt.title}`, 'info');
      } else {
        const res = await registerForEvent(eventId, { ...details });
        applyUpdatedEvent(res.data.event);
        showToast(`Registered for ${evt.title}!`, 'success');
      }
      refreshUser().catch(() => {});
      refreshCounts().catch(() => {});
    } catch (err) {
      const clashes = getClashes(err);
      if (clashes) {
        const names = clashes.map((c) => `${c.title} (${c.overlapMinutes}m overlap)`).join(', ');
        setClashPending({ eventId, details, clashes: names });
      } else {
        showToast(getErrorMessage(err), 'error');
        loadData();
      }
    }
  };

  const handleForceClashRegistration = async () => {
    if (!clashPending) return;
    setConfirmingClash(true);
    try {
      const res = await registerForEvent(clashPending.eventId, {
        ...clashPending.details,
        force: true,
      });
      applyUpdatedEvent(res.data.event);
      showToast('Registered with schedule clash notice added to Reminders', 'warning');
      setClashPending(null);
      refreshUser().catch(() => {});
      refreshCounts().catch(() => {});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setConfirmingClash(false);
    }
  };

  const toggleBookmark = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const wasSaved = bookmarkedIds.includes(id);
    setBookmarkedIds((prev) => (wasSaved ? prev.filter((x) => x !== id) : [...prev, id]));
    try {
      await setBookmark(id, !wasSaved);
      showToast(wasSaved ? 'Removed from saved events' : 'Event saved to bookmarks', 'info');
    } catch (err) {
      setBookmarkedIds((prev) => (wasSaved ? [...prev, id] : prev.filter((x) => x !== id)));
      showToast(getErrorMessage(err), 'error');
    }
  };

  const nextRegisteredEvent = useMemo(() => {
    const now = new Date();
    return events.find((e) => e.isRegistered && new Date(`${e.endTimeIso}+05:30`) >= now);
  }, [events]);

  const activeClubName = clubs.find((c) => c.id === clubFilterId)?.name;

  const getCategoryMeta = (category: EventCategory) => {
    switch (category) {
      case 'cultural':
        return { stripBg: 'bg-[#FFF3EE]', stripText: 'text-[#9A2C14]', tagBg: 'bg-[#FF5C35] text-white', Icon: Music2 };
      case 'hardware':
        return { stripBg: 'bg-[#FEF5E7]', stripText: 'text-[#92400E]', tagBg: 'bg-[#D97706] text-white', Icon: Wrench };
      case 'sports':
        return { stripBg: 'bg-[#EDF9F3]', stripText: 'text-[#065F46]', tagBg: 'bg-[#059669] text-white', Icon: Trophy };
      case 'volunteering':
        return { stripBg: 'bg-[#F5EDFD]', stripText: 'text-[#6B21A8]', tagBg: 'bg-[#7C3AED] text-white', Icon: HeartHandshake };
      case 'recruitment':
        return { stripBg: 'bg-[#EFF5FE]', stripText: 'text-[#1E40AF]', tagBg: 'bg-[#2563EB] text-white', Icon: Briefcase };
      case 'technical':
      default:
        return { stripBg: 'bg-[#EFF2FE]', stripText: 'text-[#3730A3]', tagBg: 'bg-[#4F46E5] text-white', Icon: Terminal };
    }
  };

  const categoryFilters = [
    { id: 'all', label: 'All Events', icon: Layers, accentColor: 'text-[#2b2622]', iconBg: 'bg-zinc-100' },
    { id: 'technical', label: 'Technical', icon: Terminal, accentColor: 'text-[#4F46E5]', iconBg: 'bg-[#EEF2FF]' },
    { id: 'recruitment', label: 'Club Recruitments', icon: Briefcase, accentColor: 'text-[#2563EB]', iconBg: 'bg-[#EFF5FE]' },
    { id: 'volunteering', label: 'Volunteering', icon: HeartHandshake, accentColor: 'text-[#7C3AED]', iconBg: 'bg-[#F5EDFD]' },
    { id: 'cultural', label: 'Cultural & Arts', icon: Music2, accentColor: 'text-[#FF5C35]', iconBg: 'bg-[#FFF3EE]' },
    { id: 'hardware', label: 'Hardware & FSAE', icon: Wrench, accentColor: 'text-[#D97706]', iconBg: 'bg-[#FEF5E7]' },
    { id: 'sports', label: 'Sports & Athletics', icon: Trophy, accentColor: 'text-[#059669]', iconBg: 'bg-[#EDF9F3]' },
  ];

  const resetFilters = () => {
    setSelectedCategory('all');
    setOnlyAvailableSeats(false);
    setOnlyHighPoints(false);
    setOnlySaved(false);
    setSearchQuery('');
    setPage(1);
    if (clubFilterId) setSearchParams({});
  };

  return (
    <div className="space-y-6">
      {isBannerVisible && nextRegisteredEvent && (
        <div
          onClick={() => setSelectedModalEvent(nextRegisteredEvent)}
          className="bg-[#EDE9FE] border-[1.5px] border-[#2b2622] rounded-[6px] p-3 shadow-[3px_3px_0px_#2b2622] flex items-center justify-between gap-3 cursor-pointer hover:bg-[#e5dffb] transition-colors"
        >
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-[#2b2622]">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <span>
              UPCOMING SLOT: {nextRegisteredEvent.title} @ {nextRegisteredEvent.venue} (
              {nextRegisteredEvent.displayDate.month} {nextRegisteredEvent.displayDate.day} •{' '}
              {nextRegisteredEvent.time.split(' - ')[0]})
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsBannerVisible(false);
            }}
            title="Dismiss banner"
            className="p-1 text-[#2b2622]/60 hover:text-[#2b2622] rounded-[4px] hover:bg-white/50 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Heading & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight font-sans text-[#2b2622] dark:text-zinc-100">
              Campus Events &amp; Sessions
            </h1>
            <span className="text-xs font-mono font-bold px-2 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-white dark:bg-zinc-800 text-[#2b2622] dark:text-zinc-100">
              {totalEvents} Approved
            </span>
            {activeClubName && (
              <button
                type="button"
                onClick={() => {
                  setSearchParams({});
                  setPage(1);
                }}
                className="text-xs font-mono font-bold px-2.5 py-0.5 border-[1.5px] border-[#2b2622] rounded-[4px] bg-amber-100 text-amber-950 flex items-center gap-1"
              >
                Club: {activeClubName} <X size={12} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOnlySaved(!onlySaved);
                setPage(1);
              }}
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
              type="button"
              onClick={() => {
                setOnlyAvailableSeats(!onlyAvailableSeats);
                setPage(1);
              }}
              className={`text-xs font-mono font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] transition-all ${
                onlyAvailableSeats
                  ? 'bg-[#2b2622] text-[#fff8ee] border-[#2b2622] shadow-[2px_2px_0px_#2b2622]'
                  : 'bg-white text-[#2b2622] border-[#2b2622] hover:bg-zinc-50'
              }`}
            >
              Has Seats
            </button>

            <button
              type="button"
              onClick={() => {
                setOnlyHighPoints(!onlyHighPoints);
                setPage(1);
              }}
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

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full" style={{ scrollbarWidth: 'none' }}>
          {categoryFilters.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setPage(1);
                }}
                className={`text-xs font-sans font-semibold pl-2 pr-3 py-1.5 rounded-[6px] transition-all flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-[#2b2622] text-[#fff8ee] border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622]'
                    : 'bg-white text-[#2b2622] border-[1.5px] border-[#2b2622]/40 hover:border-[#2b2622] hover:bg-zinc-50'
                }`}
              >
                <span
                  className={`p-1 rounded-[4px] flex items-center justify-center transition-colors ${
                    isActive ? 'bg-white/15 text-[#fff8ee]' : `${cat.iconBg} ${cat.accentColor}`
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

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 bg-white dark:bg-zinc-900 border-[1.5px] border-zinc-300 rounded-[6px] animate-pulse p-5 space-y-4"
            >
              <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
              <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
              <div className="h-12 bg-zinc-100 dark:bg-zinc-800 rounded" />
            </div>
          ))}
        </div>
      )}

      {loadError && (
        <div className="p-4 bg-red-50 border-[1.5px] border-red-500 rounded-[6px] text-xs font-mono text-red-900 font-bold flex items-center justify-between">
          <span>Could not load events: {loadError}</span>
          <button onClick={loadData} className="underline px-2 py-1">
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && events.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center space-y-3">
          <p className="text-sm font-mono font-bold text-zinc-600 dark:text-zinc-300">
            No approved campus events match these filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-mono font-bold border-[1.5px] border-[#2b2622] rounded-[6px] bg-[#F7F6F2] text-[#2b2622] hover:bg-zinc-200"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Event Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {events.map((evt) => {
          const { stripBg, stripText, tagBg, Icon } = getCategoryMeta(evt.category);
          const posterSrc = resolveAssetUrl(evt.posterUrl);
          const ownClub = isOwnClubEvent(evt);

          const overlappingEvent = !evt.isRegistered
            ? events.find(
                (other) =>
                  other.isRegistered &&
                  other.id !== evt.id &&
                  other.startTimeIso < evt.endTimeIso &&
                  other.endTimeIso > evt.startTimeIso
              )
            : undefined;
          const hasClash = !!overlappingEvent;

          const isSoldOut = evt.seatsLeft === 0;
          const isUrgent = evt.seatsLeft > 0 && evt.seatsLeft <= 10;
          const isBookmarked = bookmarkedIds.includes(evt.id);

          return (
            <div
              key={evt.id}
              onClick={() => setSelectedModalEvent(evt)}
              className={`bg-white dark:bg-zinc-900 rounded-[6px] overflow-hidden flex flex-col justify-between transition-all duration-200 ease-out cursor-pointer group ${
                isSoldOut
                  ? 'opacity-70 border-[1.5px] border-zinc-300 shadow-none'
                  : 'border-[1.5px] border-[#2b2622] shadow-[3px_3px_0px_#2b2622] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0px_#2b2622]'
              }`}
            >
              <div className="flex-1 flex flex-col">
                {/* Header Strip */}
                <div
                  className={`${stripBg} border-b-[1.5px] ${
                    isSoldOut ? 'border-zinc-300' : 'border-[#2b2622]'
                  } px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold ${stripText}`}
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className={`p-1 rounded-[4px] shrink-0 ${tagBg}`}>
                      <Icon size={11} />
                    </span>
                    <span className="truncate">{evt.club}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasClash && (
                      <span
                        title={`Timing overlaps with ${overlappingEvent.title}`}
                        className="bg-amber-100 text-amber-950 border border-amber-400 px-1.5 py-0.5 text-[10px] uppercase font-bold rounded-[4px] flex items-center gap-0.5 cursor-help"
                      >
                        <AlertTriangle size={10} className="text-amber-800" /> Clash
                      </span>
                    )}

                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase font-mono font-bold rounded-[4px] border shrink-0 ${
                        isSoldOut
                          ? 'bg-zinc-200 text-zinc-600 border-zinc-300'
                          : isUrgent
                          ? 'bg-[#E11D48] text-[#FFFDF5] border-[#2b2622] shadow-[1px_1px_0px_#2b2622] font-black'
                          : 'bg-white text-zinc-700 border-[#2b2622]/20'
                      }`}
                    >
                      {isSoldOut ? 'Sold Out' : `${evt.seatsLeft} Seats`}
                    </span>
                  </div>
                </div>

                {/* Optional Poster Preview */}
                {posterSrc && (
                  <div className="h-32 w-full overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-900">
                    <img
                      src={posterSrc}
                      alt={`${evt.title} poster`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                )}

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start gap-3.5">
                    <div className="border border-[#2b2622]/30 rounded-[4px] p-1.5 text-center font-mono leading-none bg-[#F7F6F2] shrink-0 w-12">
                      <span className="block text-[10px] font-bold text-zinc-500 uppercase">
                        {evt.displayDate.month}
                      </span>
                      <span className="block text-lg font-black mt-1 text-[#2b2622]">
                        {evt.displayDate.day}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base leading-snug text-[#2b2622] dark:text-zinc-100 font-sans line-clamp-2">
                        {evt.title}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans mt-1.5 line-clamp-2 leading-relaxed">
                        {evt.shortDesc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <span
                      title={`Adds ${evt.points} points towards graduation clearance`}
                      className="bg-emerald-100/90 text-emerald-950 border border-emerald-400 px-2.5 py-0.5 rounded-[4px] text-[11px] font-mono font-bold flex items-center gap-1"
                    >
                      <Sparkles size={11} className="text-emerald-800" />+{evt.points} Pts
                      {user?.role !== 'PROCTOR' && (
                        <span className="text-emerald-900 font-semibold">
                          (→ {CURRENT_USER_POINTS + evt.points}/100)
                        </span>
                      )}
                    </span>
                    {ownClub && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[4px] border border-amber-400 bg-amber-50 text-amber-900">
                        Your Club
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div
                className="px-5 pb-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-col leading-tight min-w-0 flex-1 mr-1">
                  <span className="flex items-center gap-1.5 text-[13px] font-sans font-semibold text-[#2b2622] dark:text-zinc-100 whitespace-nowrap">
                    <Clock size={12} className="text-zinc-500 shrink-0" />
                    {evt.time.split(' - ')[0]}
                  </span>
                  <span
                    className="flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400 font-mono mt-0.5 min-w-0 cursor-help"
                    title={evt.venue}
                  >
                    <MapPin size={11} className="text-zinc-400 shrink-0" />
                    <span className="truncate">{evt.venue.split(',')[0]}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedModalEvent(evt)}
                    disabled={(isSoldOut && !evt.isRegistered) || ownClub}
                    className={`h-[38px] px-3.5 font-mono text-xs font-bold rounded-[6px] border-[1.5px] flex items-center justify-center gap-1.5 transition-all duration-200 whitespace-nowrap ${
                      ownClub
                        ? 'bg-zinc-100 text-zinc-500 border-zinc-300 cursor-not-allowed shadow-none'
                        : evt.isRegistered
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-500 shadow-[2px_2px_0px_#059669] hover:bg-emerald-100'
                        : hasClash
                        ? 'bg-amber-50 text-amber-950 border-amber-500 shadow-[2px_2px_0px_#D97706] hover:bg-amber-100'
                        : isSoldOut
                        ? 'bg-zinc-100 text-zinc-400 border-zinc-300 border-dashed cursor-not-allowed shadow-none'
                        : 'bg-[#c2553a] text-[#fff8ee] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] hover:bg-[#a83f26]'
                    }`}
                  >
                    {ownClub ? (
                      <span>Own Club</span>
                    ) : evt.isRegistered ? (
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
                        <ArrowRight size={13} />
                      </>
                    )}
                  </button>

                  {user?.role !== 'PROCTOR' && (
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(evt.id, e)}
                      title={isBookmarked ? 'Remove bookmark' : 'Bookmark event'}
                      className={`h-[38px] w-[38px] shrink-0 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center transition-all ${
                        isBookmarked ? 'bg-[#FFF3EE]' : 'bg-white hover:bg-zinc-50'
                      }`}
                    >
                      <Bookmark
                        size={15}
                        className={isBookmarked ? 'fill-[#c2553a] text-[#c2553a]' : 'text-[#2b2622]'}
                      />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 font-mono text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-900 font-bold disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="font-bold">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-900 font-bold disabled:opacity-40 flex items-center gap-1"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}

      <EventDetailModal
        key={selectedModalEvent?.id ?? 'none'}
        event={
          selectedModalEvent
            ? events.find((e) => e.id === selectedModalEvent.id) ?? selectedModalEvent
            : null
        }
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

      <ConfirmModal
        isOpen={!!clashPending}
        title="Schedule Clash Detected"
        description={`This event overlaps with: ${clashPending?.clashes}.\n\nDo you still want to register and receive a conflict alert in Reminders?`}
        confirmLabel="Register Anyway"
        variant="warning"
        loading={confirmingClash}
        onConfirm={handleForceClashRegistration}
        onCancel={() => setClashPending(null)}
      />
    </div>
  );
}
