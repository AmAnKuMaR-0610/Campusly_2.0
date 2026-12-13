import Dialog from '../components/Dialog';
import { useSearchSelection } from '../utils/useSearchSelection';
import Pagination from '../components/Pagination';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Utensils,
  Sparkles,
  Palette,
  ShoppingBag,
  LayoutGrid,
  ArrowRight,
  Plus,
  X,
  Cookie,
  Pizza,
  Coffee,
  Trash2,
} from 'lucide-react';
import {
  applyStallApi,
  resolveAssetUrl,
  deleteStallApi,
  fetchEvents,
  fetchMyStalls,
  fetchStallsPaginated,
  getErrorMessage,
} from '../services/api';
import type { CampusEvent, CampusStall, StallCategory } from '../types';
import { useToast } from '../context/ToastContext';
import { formatFileSize, validatePosterFile } from '../utils/fileValidation';

const CATEGORY_TABS: Array<{ key: string; label: string; Icon: typeof LayoutGrid }> = [
  { key: 'all', label: 'All Stalls', Icon: LayoutGrid },
  { key: 'food', label: 'Food & Bakery', Icon: Utensils },
  { key: 'fragrance', label: 'Perfumes', Icon: Sparkles },
  { key: 'posters', label: 'Posters & Art', Icon: Palette },
  { key: 'other', label: 'Other', Icon: ShoppingBag },
  { key: 'accessories', label: 'Accessories', Icon: ShoppingBag },
];

const ZONES = [
  'Opposite to Indoor Stadium',
  'Opposite to Main Ground',
  'Near PJ Block',
];

function categoryVisual(category: StallCategory, index: number) {
  switch (category) {
    case 'food': {
      const icons = [Cookie, Pizza, Coffee];
      const colors = [
        'bg-amber-400 text-amber-950',
        'bg-rose-500 text-white',
        'bg-orange-500 text-white',
      ];
      return {
        label: 'FOOD & BAKERY',
        headerBg: 'bg-orange-50/90 dark:bg-[#2a1d17]',
        headerText: 'text-orange-800 dark:text-orange-300',
        TileIcon: icons[index % icons.length],
        tileClass: colors[index % colors.length],
      };
    }
    case 'fragrance':
      return {
        label: 'PERFUMES',
        headerBg: 'bg-purple-50/90 dark:bg-purple-950/35',
        headerText: 'text-purple-700 dark:text-purple-300',
        TileIcon: Sparkles,
        tileClass: 'bg-purple-500 text-white',
      };
    case 'posters':
      return {
        label: 'POSTERS & ART',
        headerBg: 'bg-sky-50/90 dark:bg-sky-950/35',
        headerText: 'text-sky-800 dark:text-sky-300',
        TileIcon: Palette,
        tileClass: 'bg-sky-500 text-white',
      };
    default:
      return {
        label: category === 'other' ? 'OTHER' : 'ACCESSORIES',
        headerBg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
        headerText: 'text-emerald-800 dark:text-emerald-300',
        TileIcon: ShoppingBag,
        tileClass: 'bg-emerald-800 text-white',
      };
  }
}

export default function StallsPage() {
  const { showToast } = useToast();

  const [festMeta, setFestMeta] = useState({ title: 'Fest Stalls', dateRange: '' });
  const [stalls, setStalls] = useState<CampusStall[]>([]);
  const [allTotal, setAllTotal] = useState(0);
  const [zoneCounts, setZoneCounts] = useState<Record<string, number>>({});
  const [myStalls, setMyStalls] = useState<CampusStall[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedZone, setSelectedZone] = useState('all');
  const [search, setSearch] = useState('');

  const [selectedStall, setSelectedStall] = useState<CampusStall | null>(null);
  useSearchSelection<CampusStall>('stall', setSelectedStall);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'food',
    zone: 'Opposite to Indoor Stadium',
    exactSpot: '',
    priceRange: '₹60 – ₹180',
    highlights: '',
    timings: '10:30 AM – 06:30 PM',
    eventId: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleStallImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validatePosterFile(file);
    if (err) {
      setImageError(err);
      e.target.value = '';
      return;
    }
    setImageError('');
    setImageFile(file);
  };

  const clearStallImage = () => {
    setImageFile(null);
    setImageError('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const listRequest = useRef<symbol | null>(null);
  const loadData = useCallback(async () => {
    const requestId = Symbol();
    listRequest.current = requestId;
    setLoading(true);
    try {
      const [res, mine, evs] = await Promise.all([
        fetchStallsPaginated({
          category: selectedCategory,
          zone: selectedZone,
          q: search,
          limit: 12, page,
        }),
        fetchMyStalls().catch(() => []),
        fetchEvents({ limit: 30 }).catch(() => []),
      ]);
      if (requestId !== listRequest.current) return;
      if (res.fest) setFestMeta(res.fest);
      setStalls(res.stalls);
      setTotalPages(res.totalPages);
      if (page > res.totalPages) setPage(res.totalPages);
      setAllTotal(res.allTotal ?? res.total);
      setZoneCounts(res.zoneCounts ?? {});
      setMyStalls(mine);
      setEvents(evs);
      setError('');
    } catch (err) {
      if (requestId === listRequest.current) setError(getErrorMessage(err));
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }, [selectedCategory, selectedZone, search, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 150);
    return () => {
      clearTimeout(t);
      listRequest.current = null;
    };
  }, [loadData]);

  const groupedByZone = useMemo(() => {
    const map = new Map<string, CampusStall[]>();
    for (const s of stalls) {
      const list = map.get(s.zone) ?? [];
      list.push(s);
      map.set(s.zone, list);
    }
    return Array.from(map.entries());
  }, [stalls]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await applyStallApi({
        ...form,
        eventId: form.eventId || undefined,
        imageFile,
      });
      showToast('Stall application submitted for Proctor approval', 'success');
      setIsApplyOpen(false);
      setForm({
        name: '',
        description: '',
        category: 'food',
        zone: 'Opposite to Indoor Stadium',
        exactSpot: '',
        priceRange: '₹60 – ₹180',
        highlights: '',
        timings: '10:30 AM – 06:30 PM',
        eventId: '',
      });
      clearStallImage();
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (id: string) => {
    try {
      await deleteStallApi(id);
      showToast('Stall application withdrawn', 'info');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Banner */}
      <section className="relative flex flex-col md:flex-row md:items-center justify-between gap-6 pt-1">
        <div className="space-y-2.5 max-w-xl z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-0.5 rounded-full bg-[var(--action)] text-white text-xs font-mono font-bold uppercase tracking-wider">
              FEST
            </span>
            <span className="px-3 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)]">
              📅 {festMeta.dateRange}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {festMeta.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Explore food, merch, perfumes &amp; pop-up stalls across campus!
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setIsApplyOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors shadow-[var(--shadow-card)] z-10 whitespace-nowrap shrink-0"
          >
            <Plus size={14} className="text-[var(--accent)]" /> Apply for Stall
          </button>

          {/* Subtle warm radial glow orb */}
          <div
            aria-hidden="true"
            className="hidden lg:block w-36 h-36 rounded-full pointer-events-none shrink-0"
            style={{
              background:
                'radial-gradient(circle, rgba(232,117,74,0.34) 0%, rgba(232,117,74,0.08) 55%, transparent 72%)',
            }}
          />
        </div>
      </section>

      {/* Category Pills + Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORY_TABS.map(({ key, label, Icon }) => {
            const active = selectedCategory === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selectedCategory === key}
                onClick={() => { setSelectedCategory(key); setPage(1); }}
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

        <div className="relative shrink-0">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search pizza, chaat, perfume..."
            className="pl-9 pr-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] w-full sm:w-64 shadow-[var(--shadow-card)]"
          />
        </div>
      </div>

      {/* Campus Zone Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
        <button
          type="button"
          aria-pressed={selectedZone === 'all'}
          onClick={() => { setSelectedZone('all'); setPage(1); }}
          className={`px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors ${
            selectedZone === 'all'
              ? 'bg-[var(--accent-light)] text-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          All Zones ({allTotal})
        </button>

        {ZONES.map((z) => {
          const active = selectedZone === z;
          return (
            <button
              key={z}
              type="button"
              aria-pressed={selectedZone === z}
              onClick={() => { setSelectedZone(z); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--accent-light)] text-[var(--accent)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {z}
            </button>
          );
        })}
      </div>

      {/* My Stall Applications Strip */}
      {myStalls.length > 0 && (
        <div className="campus-card p-4 space-y-2.5">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Your Stall Applications ({myStalls.length})
          </span>
          <div className="flex flex-wrap gap-2.5">
            {myStalls.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[var(--surface-secondary)] border border-[var(--border)] text-xs"
              >
                <span className="font-semibold text-[var(--text-primary)]">{s.name}</span>
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                    s.status === 'APPROVED'
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                      : s.status === 'REJECTED'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/15 text-amber-900 dark:text-amber-300'
                  }`}
                >
                  {s.status}
                </span>
                {s.rejectionReason && <span className="text-sm text-rose-800 dark:text-rose-200">Feedback: {s.rejectionReason}</span>}
                {s.status !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => void handleWithdraw(s.id)}
                    title="Withdraw application"
                    className="text-[var(--text-secondary)] hover:text-rose-800"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stalls Grouped by Zone */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="campus-card h-72 animate-pulse p-5 space-y-3">
              <div className="h-4 w-1/2 rounded bg-[var(--surface-secondary)]" />
              <div className="h-10 w-3/4 rounded bg-[var(--surface-secondary)]" />
              <div className="h-16 w-full rounded bg-[var(--surface-secondary)]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="campus-card p-8 text-center space-y-3">
          <p className="text-sm text-rose-800 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-xl bg-[var(--action)] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : groupedByZone.length === 0 ? (
        <div className="campus-card p-12 text-center space-y-2">
          <p className="font-display font-bold text-base">No stalls matched this zone or search</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Switch to All Zones or clear the search input.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByZone.map(([zoneName, zoneStalls]) => {
            const totalInZone = zoneCounts[zoneName] ?? zoneStalls.length;
            return (
              <section key={zoneName} className="space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--accent-light)] text-[var(--accent)] text-xs font-semibold">
                    <MapPin size={13} />
                    {zoneName}
                  </span>

                  <span className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
                    Showing {zoneStalls.length} of {totalInZone} Stalls
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {zoneStalls.map((stall, idx) => {
                    const vis = categoryVisual(stall.category, idx);
                    const TileIcon = vis.TileIcon;
                    const isPopular = stall.queueStatus === 'popular' || stall.waitTimeMinutes > 0;

                    return (
                      <article
                        key={stall.id}
                        onClick={() => setSelectedStall(stall)}
                        className="campus-card overflow-hidden flex flex-col justify-between cursor-pointer group relative"
                      >
                        {/* Top Bar */}
                        <div
                          className={`${vis.headerBg} px-4 py-2.5 flex items-center justify-between border-b border-[var(--border)]/60`}
                        >
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wide ${vis.headerText}`}
                          >
                            <Utensils size={12} /> {vis.label}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--text-secondary)]">
                            STALL #{stall.stallNumber}
                          </span>
                        </div>

                        {stall.imageUrl && (
                          <img src={resolveAssetUrl(stall.imageUrl) ?? undefined} alt={stall.name}
                            loading="lazy" className="w-full h-32 object-cover" />
                        )}
                        {/* Body */}
                        <div className="p-4 flex-1 flex flex-col justify-between relative">
                          <div>
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-12 h-12 rounded-2xl ${vis.tileClass} flex items-center justify-center shrink-0 shadow-xs`}
                              >
                                <TileIcon size={22} />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                                  {stall.name}
                                </h3>
                                <p className="text-xs font-mono font-semibold text-[var(--accent)] mt-0.5">
                                  {stall.priceRange}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs text-[var(--text-secondary)] mt-3 leading-relaxed line-clamp-2">
                              {stall.description}
                            </p>

                            <div className="mt-3.5 space-y-1 text-xs text-[var(--text-secondary)]">
                              <p className="flex items-center gap-1.5 truncate">
                                <MapPin size={12} className="text-[var(--accent)] shrink-0" />
                                <span>{stall.exactSpot}</span>
                              </p>
                              <p className="flex items-center gap-1.5">
                                <Clock size={12} className="shrink-0" />
                                <span>{stall.timings}</span>
                              </p>
                            </div>
                          </div>

                          {stall.highlights.length > 0 && (
                            <div className="mt-4 relative z-10">
                              <span className="block text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                                Popular at Stall
                              </span>
                              <div className="flex flex-wrap gap-1.5 pr-12">
                                {stall.highlights.slice(0, 3).map((item) => (
                                  <span
                                    key={item}
                                    className="px-2.5 py-1 rounded-full bg-[var(--surface-secondary)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)]"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Large outline watermark icon */}
                          <TileIcon
                            size={66}
                            strokeWidth={1.35}
                            className="pointer-events-none select-none absolute right-3 bottom-2 opacity-[0.14] dark:opacity-[0.16] text-[var(--text-primary)]"
                          />
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-3 border-t border-[var(--border)]/70 flex items-center justify-between text-xs relative z-10">
                          {isPopular ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
                              <span className="w-2 h-2 rounded-full bg-[var(--action)]" />
                              Popular • {stall.waitTimeMinutes || 10}m Queue
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-300">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Open • No Wait
                            </span>
                          )}

                          <button
                            type="button"
                            aria-label={`Inspect ${stall.name}`}
                            className="w-8 h-8 rounded-full bg-[var(--surface-secondary)] group-hover:bg-[var(--action)] group-hover:text-white text-[var(--text-primary)] border border-[var(--border)] flex items-center justify-center transition-colors"
                          >
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      {/* Stall Detail Modal */}
      {selectedStall && (
        <Dialog label="Stall details"
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onDismiss={() => setSelectedStall(null)}
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                  STALL #{selectedStall.stallNumber} • {selectedStall.zone}
                </span>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-1">
                  {selectedStall.name}
                </h2>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setSelectedStall(null)}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            {selectedStall.imageUrl && (
              <img src={resolveAssetUrl(selectedStall.imageUrl) ?? undefined} alt={selectedStall.name}
                className="max-h-56 w-full rounded-xl object-contain" />
            )}
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {selectedStall.description}
            </p>

            <div className="p-3.5 rounded-[14px] bg-[var(--surface-secondary)] border border-[var(--border)] space-y-1.5 text-xs">
              <p>
                <strong>Location Bay:</strong> {selectedStall.exactSpot}
              </p>
              <p>
                <strong>Price Range:</strong>{' '}
                <span className="text-[var(--accent)] font-mono font-semibold">
                  {selectedStall.priceRange}
                </span>
              </p>
              <p>
                <strong>Hours:</strong> {selectedStall.timings}
              </p>
            </div>

            {selectedStall.highlights.length > 0 && (
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                  Menu / Featured Items
                </span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedStall.highlights.map((h) => (
                    <span
                      key={h}
                      className="px-3 py-1 rounded-full bg-[var(--accent-light)] text-[var(--accent)] text-xs font-medium"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Dialog>
      )}

      {/* Apply for Stall Modal */}
      {isApplyOpen && (
        <Dialog label="Apply for a stall"
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onDismiss={() => setIsApplyOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Apply for a Fest Stall</h2>
              <button aria-label="Close"
                type="button"
                onClick={() => setIsApplyOpen(false)}
                className="p-1.5 rounded-full bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-3 text-xs">
              <div>
                <label htmlFor="stallspage-stall-name" className="block font-semibold mb-1">Stall Name *</label>
                <input id="stallspage-stall-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mysore Filter Coffee Cart"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stallspage-category" className="block font-semibold mb-1">Category *</label>
                  <select id="stallspage-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  >
                    <option value="food">Food &amp; Bakery</option>
                    <option value="fragrance">Perfumes</option>
                    <option value="posters">Posters &amp; Art</option>
                    <option value="accessories">Accessories</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="stallspage-campus-zone" className="block font-semibold mb-1">Campus Zone *</label>
                  <select id="stallspage-campus-zone"
                    value={form.zone}
                    onChange={(e) => setForm({ ...form, zone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stallspage-exact-bay-spot" className="block font-semibold mb-1">Exact Bay / Spot *</label>
                  <input id="stallspage-exact-bay-spot"
                    required
                    value={form.exactSpot}
                    onChange={(e) => setForm({ ...form, exactSpot: e.target.value })}
                    placeholder="e.g. PJ Block Arcade • Bay 5"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label htmlFor="stallspage-price-range" className="block font-semibold mb-1">Price Range *</label>
                  <input id="stallspage-price-range"
                    required
                    value={form.priceRange}
                    onChange={(e) => setForm({ ...form, priceRange: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="stallspage-description" className="block font-semibold mb-1">Description *</label>
                <textarea id="stallspage-description"
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your food, merch, or activity items..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stallspage-popular-items-comma-separated" className="block font-semibold mb-1">Popular Items (comma-separated)</label>
                  <input id="stallspage-popular-items-comma-separated"
                    value={form.highlights}
                    onChange={(e) => setForm({ ...form, highlights: e.target.value })}
                    placeholder="Cold Brew, Croissant"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label htmlFor="stallspage-linked-event-optional" className="block font-semibold mb-1">Linked Event (Optional)</label>
                  <select id="stallspage-linked-event-optional"
                    value={form.eventId}
                    onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)]"
                  >
                    <option value="">Protocol Week Fest</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="stallspage-stall-photo-optional-jpg-png-webp-max-2-mb" className="block font-semibold mb-1">
                  Stall Photo (Optional, JPG/PNG/WebP • max 2 MB)
                </label>
                <input id="stallspage-stall-photo-optional-jpg-png-webp-max-2-mb"
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleStallImagePick}
                  className="text-xs text-[var(--text-secondary)]"
                />
                {imageFile && (
                  <div className="mt-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] text-xs">
                    <span className="truncate">
                      {imageFile.name} ({formatFileSize(imageFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={clearStallImage}
                      aria-label="Remove stall photo"
                      className="p-0.5 rounded-full hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-rose-800 shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
                {imageError && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-800 dark:text-rose-400">
                    {imageError}
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsApplyOpen(false)}
                  className="px-4 py-2 rounded-full bg-[var(--surface-secondary)] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[var(--action)] text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </div>
  );
}
