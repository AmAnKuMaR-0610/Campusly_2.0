import { useSearchSelection } from '../utils/useSearchSelection';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  AlertTriangle,
  Clock,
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
  LayoutGrid,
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

interface CategoryMeta {
  key: EventCategory;
  label: string;
  headerBg: string;
  badgeBg: string;
  textColor: string;
  Icon: typeof Terminal;
}

const CATEGORY_STYLES: Record<EventCategory, CategoryMeta> = {
  technical: {
    key: 'technical',
    label: 'Technical',
    headerBg: 'bg-indigo-50/90 dark:bg-indigo-950/35',
    badgeBg: 'bg-indigo-600 text-white',
    textColor: 'text-indigo-700 dark:text-indigo-300',
    Icon: Terminal,
  },
  cultural: {
    key: 'cultural',
    label: 'Cultural & Arts',
    headerBg: 'bg-orange-50/90 dark:bg-orange-950/35',
    badgeBg: 'bg-orange-600 text-white',
    textColor: 'text-orange-800 dark:text-orange-300',
    Icon: Music2,
  },
  hardware: {
    key: 'hardware',
    label: 'Hardware & FSAE',
    headerBg: 'bg-lime-50/90 dark:bg-lime-950/30',
    badgeBg: 'bg-lime-600 text-white',
    textColor: 'text-lime-800 dark:text-lime-300',
    Icon: Wrench,
  },
  volunteering: {
    key: 'volunteering',
    label: 'Volunteering',
    headerBg: 'bg-purple-50/90 dark:bg-purple-950/35',
    badgeBg: 'bg-purple-600 text-white',
    textColor: 'text-purple-700 dark:text-purple-300',
    Icon: HeartHandshake,
  },
  recruitment: {
    key: 'recruitment',
    label: 'Club Recruitments',
    headerBg: 'bg-sky-50/90 dark:bg-sky-950/35',
    badgeBg: 'bg-sky-600 text-white',
    textColor: 'text-sky-800 dark:text-sky-300',
    Icon: Briefcase,
  },
  sports: {
    key: 'sports',
    label: 'Sports & Athletics',
    headerBg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    badgeBg: 'bg-emerald-800 text-white',
    textColor: 'text-emerald-800 dark:text-emerald-300',
    Icon: Trophy,
  },
};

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
  const [savedCount, setSavedCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);
  const [isBannerVisible, setIsBannerVisible] = useState(true);
  const [selectedModalEvent, setSelectedModalEvent] = useState<CampusEvent | null>(null);
  useSearchSelection<CampusEvent>('event', setSelectedModalEvent);

  const [clashPending, setClashPending] = useState<{
    eventId: string;
    details?: { usn: string; name: string; teamName?: string };
    clashes: string;
  } | null>(null);
  const [confirmingClash, setConfirmingClash] = useState(false);

  const clubFilterId = searchParams.get('club') || '';
  const currentPoints = user?.verifiedPoints ?? 0;
  const requiredPoints = user?.requiredPoints ?? 100;

  const isOwnClubEvent = (evt: CampusEvent) =>
    user?.role === 'COORDINATOR' &&
    ((user.coordinatorClubId && user.coordinatorClubId === evt.clubId) ||
      evt.organizerId === user.id);

  const fetchAllData = useCallback(async () => {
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
    return { evRes, clubRows };
  }, [
    selectedCategory,
    searchQuery,
    clubFilterId,
    onlyAvailableSeats,
    onlyHighPoints,
    onlySaved,
    page,
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { evRes, clubRows } = await fetchAllData();
      setEvents(evRes.events);
      setSavedCount(evRes.savedCount);
      setTotalPages(evRes.totalPages);
      if (page > evRes.totalPages) setPage(evRes.totalPages);
      setTotalEvents(evRes.total);
      setClubs(clubRows);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchAllData, page]);

  useEffect(() => {
    let active = true;
    fetchAllData()
      .then(({ evRes, clubRows }) => {
        if (!active) return;
        setEvents(evRes.events);
        setSavedCount(evRes.savedCount);
        setTotalPages(evRes.totalPages);
        if (page > evRes.totalPages) setPage(evRes.totalPages);
        setTotalEvents(evRes.total);
        setClubs(clubRows);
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
  }, [fetchAllData, page]);

  const liveEvent = useMemo(() => events.find((e) => e.isLiveNow) ?? null, [events]);

  const activeClubFilter = useMemo(
    () => clubs.find((c) => c.id === clubFilterId) ?? null,
    [clubs, clubFilterId]
  );

  const toggleBookmark = async (id: string) => {
    const target = events.find((e) => e.id === id);
    if (!target) return;
    const nextState = !target.isBookmarked;
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, isBookmarked: nextState } : e)));
    try {
      await setBookmark(id, nextState);
      setSavedCount((count) => count + (nextState ? 1 : -1));
      if (onlySaved) await loadData();
      showToast(
        nextState ? 'Session saved to your bookmarks' : 'Removed from saved sessions',
        'info'
      );
      await refreshCounts();
    } catch (err) {
      setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, isBookmarked: !nextState } : e)));
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleConfirmRegistration = async (
    eventId: string,
    details: { usn: string; name: string; teamName?: string }
  ) => {
    try {
      await registerForEvent(eventId, details);
      setSelectedModalEvent(null);
      showToast('Registration confirmed and added to your calendar', 'success');
      await Promise.all([loadData(), refreshCounts(), refreshUser()]);
    } catch (err) {
      const clashes = getClashes(err);
      if (clashes) {
        setClashPending({
          eventId,
          details,
          clashes: clashes.map((c) => `${c.title} (${c.overlapMinutes}m overlap)`).join(', '),
        });
        return;
      }
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleForceClashRegistration = async () => {
    if (!clashPending) return;
    setConfirmingClash(true);
    try {
      await registerForEvent(clashPending.eventId, {
        ...(clashPending.details ?? {}),
        force: true,
      });
      showToast('Registered with clash note added to your calendar', 'success');
      setClashPending(null);
      setSelectedModalEvent(null);
      await Promise.all([loadData(), refreshCounts(), refreshUser()]);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setConfirmingClash(false);
    }
  };

  const handleUnregister = async (eventId: string) => {
    try {
      await unregisterFromEvent(eventId);
      setSelectedModalEvent(null);
      showToast('Registration cancelled', 'info');
      await Promise.all([loadData(), refreshCounts(), refreshUser()]);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const categories = [
    { key: 'all', label: 'All Events', Icon: LayoutGrid },
    { key: 'technical', label: 'Technical', Icon: Terminal },
    { key: 'recruitment', label: 'Club Recruitments', Icon: Briefcase },
    { key: 'volunteering', label: 'Volunteering', Icon: HeartHandshake },
    { key: 'cultural', label: 'Cultural & Arts', Icon: Music2 },
    { key: 'hardware', label: 'Hardware & FSAE', Icon: Wrench },
    { key: 'sports', label: 'Sports & Athletics', Icon: Trophy },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Banner */}
      <section className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 lg:gap-6 pt-1">
        <div className="space-y-3 max-w-xl z-10 min-w-0">
          {isBannerVisible && liveEvent && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--accent-light)] text-[var(--accent)] border border-[var(--accent)]/20 text-xs font-medium max-w-full">
              <span className="w-2 h-2 rounded-full bg-[var(--action)] animate-pulse shrink-0" />
              <button
                type="button"
                onClick={() => liveEvent && setSelectedModalEvent(liveEvent)}
                className="truncate text-left hover:underline"
              >
                HAPPENING NOW:{' '}
                <strong className="font-semibold">
                  {liveEvent.title}
                </strong>
              </button>
              <button
                type="button"
                onClick={() => setIsBannerVisible(false)}
                aria-label="Dismiss live notice"
                className="ml-1 opacity-70 hover:opacity-100 shrink-0"
              >
                <X size={13} />
              </button>
            </div>
          )}

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Events &amp; Sessions
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">
              Discover events, join clubs and make the most of campus life.
            </p>
          </div>
        </div>

        {/* Right-aligned seamless campus architectural artwork */}
        <div className="hidden md:block relative w-72 lg:w-[440px] h-36 lg:h-40 shrink-0 rounded-2xl overflow-hidden select-none pointer-events-none">
          <img
            src="/campus.webp"
            alt="BMSCE Campus"
            className="w-full h-full object-cover object-center opacity-90 dark:opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg)] via-[var(--bg)]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-[var(--bg)]/20" />
        </div>
      </section>

      {/* Active Club Filter Chip (if navigated from Clubs Directory) */}
      {activeClubFilter && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[14px] bg-[var(--surface)] border border-[var(--border)] text-xs">
          <span>
            Filtering events hosted by{' '}
            <strong className="text-[var(--accent)]">{activeClubFilter.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              searchParams.delete('club');
              setSearchParams(searchParams);
            }}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium flex items-center gap-1"
          >
            <X size={13} /> Clear club filter
          </button>
        </div>
      )}

      {/* Category Filter Pills + Secondary Toggles */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map(({ key, label, Icon }) => {
            const active = selectedCategory === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#29252A] text-white dark:bg-[var(--action)] dark:text-white shadow-sm'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[var(--text-secondary)]">
            Showing <strong className="text-[var(--text-primary)]">{totalEvents}</strong> active
            campus events
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="ml-2 text-[var(--accent)] hover:underline"
              >
                (clear search &ldquo;{searchQuery}&rdquo;)
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={onlySaved}
              onClick={() => {
                setOnlySaved((p) => !p);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                onlySaved
                  ? 'bg-[var(--accent-light)] text-[var(--accent)] border-[var(--accent)]/40'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark size={12} /> Saved ({savedCount})
            </button>

            <button
              type="button"
              aria-pressed={onlyAvailableSeats}
              onClick={() => {
                setOnlyAvailableSeats((p) => !p);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                onlyAvailableSeats
                  ? 'bg-[#29252A] text-white dark:bg-[var(--action)] dark:text-white border-transparent'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              Has Seats
            </button>

            <button
              type="button"
              aria-pressed={onlyHighPoints}
              onClick={() => {
                setOnlyHighPoints((p) => !p);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                onlyHighPoints
                  ? 'bg-emerald-800 text-white border-emerald-600'
                  : 'bg-[var(--surface)] text-emerald-800 dark:text-emerald-400 border-[var(--border)] hover:bg-[var(--surface-secondary)]'
              }`}
            >
              <Sparkles size={12} /> High Points (12+)
            </button>
          </div>
        </div>
      </div>

      {/* Loading / Error / Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="campus-card h-64 animate-pulse bg-[var(--surface)] p-5 space-y-4"
            >
              <div className="h-4 w-1/2 rounded bg-[var(--surface-secondary)]" />
              <div className="h-6 w-3/4 rounded bg-[var(--surface-secondary)]" />
              <div className="h-12 w-full rounded bg-[var(--surface-secondary)]" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="campus-card p-8 text-center space-y-3">
          <p className="text-sm font-medium text-rose-800 dark:text-rose-400">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-xl bg-[var(--action)] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="campus-card p-12 text-center space-y-2">
          <p className="font-display font-bold text-base">No matching campus events</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Try clearing your filters or searching with another keyword.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setOnlyAvailableSeats(false);
              setOnlyHighPoints(false);
              setOnlySaved(false);
              setSearchParams({});
              setSearchQuery('');
              setPage(1);
            }}
            className="mt-2 px-4 py-2 rounded-full bg-[var(--surface-secondary)] text-xs font-semibold text-[var(--text-primary)]"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          {/* 3-Column Event Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((event) => {
              const cat = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.technical;
              const CatIcon = cat.Icon;
              const isLowSeats = event.seatsLeft > 0 && event.seatsLeft <= 5;
              const isSoldOut = event.seatsLeft === 0;
              const projected = event.projectedPoints ?? currentPoints + event.points;
              const posterSrc = resolveAssetUrl(event.posterUrl);
              const startTimeOnly = event.time.split(' - ')[0] || event.time;
              const hasInlineClash = Boolean(user?.clashWarnings && event.clashWith);
              const clubLabel = event.department
                ? `${event.club.toUpperCase()} // ${event.department.toUpperCase()}`
                : event.club.toUpperCase();

              return (
                <article
                  key={event.id}
                  onClick={() => setSelectedModalEvent(event)}
                  className="campus-card overflow-hidden flex flex-col justify-between relative cursor-pointer group"
                >
                  {/* Category-tinted top strip */}
                  <div
                    className={`${cat.headerBg} px-4 py-3 flex items-center justify-between gap-2 border-b border-[var(--border)]/60`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full ${cat.badgeBg} flex items-center justify-center shrink-0`}
                      >
                        <CatIcon size={12} />
                      </span>
                      <span
                        className={`text-xs font-mono font-bold tracking-wide truncate ${cat.textColor}`}
                      >
                        {clubLabel}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                        isSoldOut
                          ? 'bg-zinc-500/20 text-zinc-700 dark:text-zinc-300'
                          : isLowSeats
                          ? 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300'
                          : 'bg-[var(--surface)]/90 text-[var(--text-primary)] border border-[var(--border)]/70'
                      }`}
                    >
                      {isSoldOut ? 'FULL' : `${event.seatsLeft} SEATS`}
                    </span>
                  </div>

                  {/* Optional coordinator-uploaded poster preview strip */}
                  {posterSrc && (
                    <div className="h-28 w-full overflow-hidden border-b border-[var(--border)]/60">
                      <img
                        src={posterSrc}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between relative">
                    <div>
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-12 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] flex flex-col items-center justify-center shrink-0">
                          <span className="text-xs font-mono font-semibold text-[var(--text-secondary)] uppercase leading-none">
                            {event.displayDate.month}
                          </span>
                          <span className="text-base font-display font-bold text-[var(--text-primary)] leading-tight mt-0.5">
                            {event.displayDate.day}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h2 className="font-display font-bold text-[15px] leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors line-clamp-1">
                            <button type="button" className="text-left" onClick={(e) => { e.stopPropagation(); setSelectedModalEvent(event); }}>{event.title}</button>
                          </h2>
                          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                            {event.shortDesc}
                          </p>
                        </div>
                      </div>

                      {/* Inline Clash Warning Banner */}
                      {hasInlineClash && event.clashWith && (
                        <div className="mt-3 px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-medium flex items-center gap-1.5">
                          <AlertTriangle size={13} className="shrink-0" />
                          <span className="truncate">
                            Clashes with registered: {event.clashWith.title}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                      <Sparkles size={13} />
                      <span>
                        +{event.points} Pts (→ {projected}/{requiredPoints})
                      </span>
                    </div>

                    {/* Subtle faded watermark icon */}
                    <CatIcon
                      size={74}
                      strokeWidth={1.25}
                      className="pointer-events-none select-none absolute right-3 bottom-1 opacity-[0.06] dark:opacity-[0.08] text-[var(--text-primary)]"
                    />
                  </div>

                  {/* Card Footer */}
                  <div
                    className="px-4 py-3 border-t border-[var(--border)]/70 flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] relative z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2 min-w-0 truncate">
                      <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--text-primary)] shrink-0">
                        <Clock size={12} className="text-[var(--text-secondary)]" />
                        {startTimeOnly}
                      </span>
                      <span className="opacity-40">|</span>
                      <span className="truncate">{event.venue}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void toggleBookmark(event.id)}
                        aria-label={event.isBookmarked ? 'Remove bookmark' : 'Bookmark event'}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                          event.isBookmarked
                            ? 'bg-[var(--accent-light)] border-[var(--accent)]/40 text-[var(--accent)]'
                            : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Bookmark size={13} fill={event.isBookmarked ? 'currentColor' : 'none'} />
                      </button>

                      {event.isRegistered && !hasInlineClash ? (
                        <button
                          type="button"
                          onClick={() => void handleUnregister(event.id)}
                          title="Registered — click to unregister"
                          className="w-8 h-8 rounded-full bg-emerald-800 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors"
                        >
                          <Check size={14} />
                        </button>
                      ) : hasInlineClash ? (
                        <button
                          type="button"
                          onClick={() => setSelectedModalEvent(event)}
                          title="Schedule overlap — open details"
                          className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 flex items-center justify-center transition-colors"
                        >
                          <AlertTriangle size={14} />
                        </button>
                      ) : isOwnClubEvent(event) ? (
                        <button
                          type="button"
                          onClick={() => setSelectedModalEvent(event)}
                          title="Your club's event"
                          className="px-2.5 h-8 rounded-full bg-[var(--surface-secondary)] text-xs font-mono font-semibold text-[var(--text-secondary)]"
                        >
                          Host
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedModalEvent(event)}
                          title="View & register"
                          className="w-8 h-8 rounded-full bg-[var(--surface-secondary)] hover:bg-[var(--action)] hover:text-white text-[var(--text-primary)] border border-[var(--border)] flex items-center justify-center transition-colors"
                        >
                          <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium disabled:opacity-40"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Event Details & Registration Modal */}
      <EventDetailModal
        key={selectedModalEvent?.id ?? 'none'}
        event={selectedModalEvent}
        onClose={() => setSelectedModalEvent(null)}
        onConfirmRegistration={handleConfirmRegistration}
        onUnregister={handleUnregister}
        hasClash={Boolean(user?.clashWarnings && selectedModalEvent?.clashWith)}
      />

      {/* Clash Override Confirmation */}
      <ConfirmModal
        isOpen={Boolean(clashPending)}
        onCancel={() => setClashPending(null)}
        onConfirm={() => void handleForceClashRegistration()}
        loading={confirmingClash}
        variant="warning"
        title="Schedule Overlap Detected"
        description={
          clashPending
            ? `This session overlaps with ${clashPending.clashes}. Do you still want to reserve a seat? You can resolve overlaps anytime in My Calendar.`
            : ''
        }
        confirmLabel="Register Anyway"
      />
    </div>
  );
}
