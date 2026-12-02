import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Store,
  MapPin,
  Search,
  Clock,
  Plus,
  X,
  UploadCloud,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  applyStallApi,
  deleteStallApi,
  fetchEvents,
  fetchMyStalls,
  fetchStallsPaginated,
  getErrorMessage,
  resolveAssetUrl,
} from '../services/api';
import type { CampusEvent, CampusStall, StallCategory } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';

const ZONES = [
  'Opposite to Indoor Stadium',
  'Opposite to Main Ground',
  'Near PJ Block',
];

export default function StallsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stalls, setStalls] = useState<CampusStall[]>([]);
  const [myStalls, setMyStalls] = useState<CampusStall[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [zone, setZone] = useState<string>('all');
  const [eventId, setEventId] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Apply modal
  const [showApply, setShowApply] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formCategory, setFormCategory] = useState<StallCategory>('food');
  const [formZone, setFormZone] = useState(ZONES[0]);
  const [exactSpot, setExactSpot] = useState('');
  const [priceRange, setPriceRange] = useState('₹50 – ₹200');
  const [highlights, setHighlights] = useState('');
  const [timings, setTimings] = useState('10:00 AM – 06:00 PM');
  const [formEventId, setFormEventId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CampusStall | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isProctor = user?.role === 'PROCTOR';

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stallRes, mineRows, evtRows] = await Promise.all([
        fetchStallsPaginated({ q: search, category, zone, eventId, page, limit: 18 }),
        isProctor ? Promise.resolve([] as CampusStall[]) : fetchMyStalls(),
        fetchEvents({ limit: 50 }),
      ]);
      setStalls(stallRes.stalls);
      setTotalPages(stallRes.totalPages);
      setMyStalls(mineRows);
      setEvents(evtRows);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category, zone, eventId, page, isProctor]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchStallsPaginated({ q: search, category, zone, eventId, page, limit: 18 }),
      isProctor ? Promise.resolve([] as CampusStall[]) : fetchMyStalls(),
      fetchEvents({ limit: 50 }),
    ])
      .then(([stallRes, mineRows, evtRows]) => {
        if (!active) return;
        setStalls(stallRes.stalls);
        setTotalPages(stallRes.totalPages);
        setMyStalls(mineRows);
        setEvents(evtRows);
        setError('');
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, zone, eventId, page, isProctor]);

  const groupedByZone = useMemo(() => {
    const map = new Map<string, CampusStall[]>();
    for (const s of stalls) {
      map.set(s.zone, [...(map.get(s.zone) ?? []), s]);
    }
    return Array.from(map.entries());
  }, [stalls]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) {
      setImageFile(null);
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      showToast('Stall image must be 2 MB or smaller', 'error');
      e.target.value = '';
      return;
    }
    setImageFile(f);
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await applyStallApi({
        name: name.trim(),
        description: description.trim(),
        category: formCategory,
        zone: formZone,
        exactSpot: exactSpot.trim(),
        priceRange: priceRange.trim(),
        highlights,
        timings: timings.trim(),
        eventId: formEventId || undefined,
        imageFile,
      });
      showToast('Stall application submitted for proctor approval!', 'success');
      setShowApply(false);
      setName('');
      setDescription('');
      setExactSpot('');
      setHighlights('');
      setImageFile(null);
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStall = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStallApi(deleteTarget.id);
      showToast('Stall application removed', 'info');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100 flex items-center gap-2">
            <Store size={22} className="text-[#c2553a]" /> Fest &amp; Campus Stalls
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Approved food counters, merch pop-ups, posters, and student entrepreneur booths.
          </p>
        </div>

        {!isProctor && (
          <button
            type="button"
            onClick={() => setShowApply(true)}
            className="bg-[#c2553a] hover:bg-[#a83f26] text-white font-mono text-xs font-bold px-4 py-2.5 rounded-[6px] border-[1.5px] border-ink shadow-[3px_3px_0px_#2b2622] flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus size={14} /> Apply to Run a Stall
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['all', 'food', 'posters', 'accessories', 'fragrance', 'other'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full border-[1.5px] border-ink text-xs font-mono font-bold capitalize shrink-0 ${
                category === cat
                  ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
                  : 'bg-white text-ink hover:bg-zinc-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={zone}
            onChange={(e) => {
              setZone(e.target.value);
              setPage(1);
            }}
            className="text-xs font-mono border-[1.5px] border-ink rounded-[6px] px-2.5 py-2 bg-white dark:bg-zinc-900"
          >
            <option value="all">All Campus Zones</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setPage(1);
            }}
            className="text-xs font-mono border-[1.5px] border-ink rounded-[6px] px-2.5 py-2 bg-white dark:bg-zinc-900 max-w-[200px]"
          >
            <option value="all">All Events / Fests</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-2.5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search stalls…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8 pr-3 py-2 text-xs font-mono border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-900 w-44 sm:w-52"
            />
          </div>
        </div>
      </div>

      {/* My Pending / Rejected Applications */}
      {myStalls.some((s) => s.status !== 'APPROVED') && (
        <div className="bg-[#FFFDF5] dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-4 space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
            My Stall Applications
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myStalls
              .filter((s) => s.status !== 'APPROVED')
              .map((s) => (
                <div
                  key={s.id}
                  className="p-3 bg-white dark:bg-zinc-800 border border-ink rounded-[4px] flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-ink dark:text-zinc-100">{s.name}</strong>
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                          s.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-900 border-amber-400'
                            : 'bg-rose-100 text-rose-900 border-rose-400'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                      {s.zone} • {s.exactSpot}
                    </p>
                    {s.rejectionReason && (
                      <p className="text-[11px] font-mono text-rose-700 mt-1">
                        Reason: {s.rejectionReason}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded border border-zinc-300"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load stalls: {error}</span>
          <button onClick={loadAll} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && stalls.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-xs font-mono text-zinc-500">
          No approved stalls match your filters right now.
        </div>
      )}

      {!loading &&
        !error &&
        groupedByZone.map(([zoneName, zoneStalls]) => (
          <section key={zoneName} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-ink text-white font-mono text-xs font-bold rounded-[4px] shadow-[2px_2px_0px_#c2553a] flex items-center gap-1.5">
                <MapPin size={12} /> {zoneName}
              </span>
              <span className="text-xs font-mono text-zinc-500">
                ({zoneStalls.length} stall{zoneStalls.length === 1 ? '' : 's'})
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {zoneStalls.map((stall) => {
                const imgSrc = resolveAssetUrl(stall.imageUrl);
                const canDelete = user?.id === stall.ownerId || isProctor;
                return (
                  <div
                    key={stall.id}
                    className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {imgSrc && (
                        <div className="h-32 w-full bg-zinc-950 border-b border-ink overflow-hidden">
                          <img src={imgSrc} alt={stall.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 border border-ink rounded-[4px] bg-[#FEF5E7] text-[#92400E]">
                              {stall.category}
                            </span>
                            <h3 className="font-black text-base text-ink dark:text-zinc-100 mt-1.5">
                              {stall.name}
                            </h3>
                          </div>
                          <span className="text-xs font-mono font-bold px-2 py-0.5 bg-emerald-50 text-emerald-900 border border-emerald-400 rounded-[4px] shrink-0">
                            {stall.priceRange}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                          {stall.description}
                        </p>

                        {stall.highlights.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {stall.highlights.map((h, i) => (
                              <span
                                key={i}
                                className="text-[10px] font-mono px-2 py-0.5 bg-canvas dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-[4px]"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 flex items-center justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="truncate font-bold text-ink dark:text-zinc-200">
                          {stall.exactSpot}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={11} /> {stall.timings}
                          {stall.eventTitle && (
                            <span className="truncate"> • {stall.eventTitle}</span>
                          )}
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(stall)}
                          title="Remove stall"
                          className="p-1.5 border border-zinc-300 rounded-[4px] hover:border-rose-500 hover:bg-rose-50 text-rose-600 shrink-0"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 font-mono text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white font-bold disabled:opacity-40 flex items-center gap-1"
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
            className="px-3 py-1.5 border-[1.5px] border-ink rounded-[6px] bg-white font-bold disabled:opacity-40 flex items-center gap-1"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Apply Modal */}
      {showApply && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowApply(false)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                Apply to Run a Fest Stall
              </span>
              <button
                type="button"
                onClick={() => setShowApply(false)}
                className="p-1 border border-ink rounded-[4px] bg-white dark:bg-zinc-700"
              >
                <X size={13} />
              </button>
            </div>

            <form onSubmit={handleApply} className="p-5 overflow-y-auto space-y-3.5 text-xs font-mono">
              <div>
                <label className="block font-bold mb-1">Stall / Brand Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g., Chai & Samosa Corner"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as StallCategory)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  >
                    <option value="food">Food &amp; Drinks</option>
                    <option value="posters">Posters &amp; Art</option>
                    <option value="accessories">Merch &amp; Accessories</option>
                    <option value="fragrance">Fragrance</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Campus Zone *</label>
                  <select
                    value={formZone}
                    onChange={(e) => setFormZone(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Requested Spot *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Bay C, Walkway"
                    value={exactSpot}
                    onChange={(e) => setExactSpot(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Price Range *</label>
                  <input
                    type="text"
                    required
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Timings *</label>
                  <input
                    type="text"
                    required
                    value={timings}
                    onChange={(e) => setTimings(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Linked Event / Fest</label>
                  <select
                    value={formEventId}
                    onChange={(e) => setFormEventId(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                  >
                    <option value="">General Campus</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Description *</label>
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  placeholder="What are you selling or showcasing?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Menu / Highlights (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Nutella Waffle, Iced Matcha"
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Stall Photo (JPG/PNG/WebP • Max 2 MB)</label>
                <label className="flex items-center justify-center gap-2 p-2.5 border-[1.5px] border-dashed border-ink rounded-[6px] bg-canvas dark:bg-zinc-800 cursor-pointer hover:bg-zinc-100">
                  <UploadCloud size={15} className="text-[#c2553a]" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Optional stall image…'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApply(false)}
                  className="px-4 py-2 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-800 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#c2553a] text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] font-bold disabled:opacity-60"
                >
                  {submitting ? 'Submitting…' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Stall"
        description={`Remove "${deleteTarget?.name}"?`}
        confirmLabel="Remove"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteStall}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
