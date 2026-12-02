import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  Users,
  X,
  Calendar,
  MapPin,
  Sparkles,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { fetchClubDetail, fetchClubs, getErrorMessage } from '../services/api';
import type { CampusEvent, Club } from '../types';
import { getClubTheme } from '../utils/clubThemes';

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [clubEvents, setClubEvents] = useState<CampusEvent[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const navigate = useNavigate();

  const loadClubs = async () => {
    setLoading(true);
    try {
      const data = await fetchClubs();
      setClubs(data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchClubs()
      .then((data) => {
        if (!active) return;
        setClubs(data);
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
  }, []);

  const openClubDossier = async (club: Club) => {
    setActiveClub(club);
    setClubEvents([]);
    setLoadingDetail(true);
    try {
      const detail = await fetchClubDetail(club.id);
      setActiveClub(detail.club);
      setClubEvents(detail.events);
    } catch {
      // keep summary club if detail fetch fails
    } finally {
      setLoadingDetail(false);
    }
  };

  const categories = useMemo(() => {
    const unique = Array.from(new Set(clubs.map((c) => c.category)));
    return ['all', ...unique];
  }, [clubs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((c) => {
      const matchCat = categoryFilter === 'all' || c.category === categoryFilter;
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [clubs, categoryFilter, search]);

  const activeTheme = getClubTheme(activeClub?.themeKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100">
            BMSCE Clubs &amp; Societies
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Official technical wings, motorsports teams, cultural contingents, and themed club dossiers.
          </p>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-zinc-500" />
          <input
            type="text"
            placeholder="Filter clubs or departments…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-2 text-xs font-mono border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-900 shadow-[2px_2px_0px_#2b2622] w-full sm:w-64 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full border-[1.5px] border-ink text-xs font-mono font-bold capitalize transition-all shrink-0 ${
              categoryFilter === cat
                ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
                : 'bg-white text-ink hover:bg-zinc-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-48 bg-white dark:bg-zinc-900 border-[1.5px] border-zinc-300 rounded-[6px] animate-pulse p-5"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex items-center justify-between">
          <span>Could not load clubs: {error}</span>
          <button onClick={loadClubs} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-xs font-mono text-zinc-500">
          No clubs match your filter.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((club) => {
          const theme = getClubTheme(club.themeKey);
          return (
            <div
              key={club.id}
              onClick={() => openClubDossier(club)}
              className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#2b2622] transition-all cursor-pointer"
            >
              <div>
                {/* Mini Club-Themed Header Banner */}
                <div
                  className={`relative px-4 py-3 text-white border-b-[1.5px] border-ink bg-gradient-to-br ${theme.gradientClass}`}
                >
                  <div className="absolute inset-0 pointer-events-none" style={theme.patternStyle} />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[4px] bg-white/15 border border-white/25">
                      {club.category}
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[4px] bg-white text-ink border border-ink">
                      {club.recruitmentStatus}
                    </span>
                  </div>
                  <div className="relative z-10 flex items-center gap-3 mt-3">
                    <div
                      className="w-10 h-10 border-[1.5px] border-white/50 rounded-[4px] font-mono font-black text-xs flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: theme.accentHex }}
                    >
                      {club.code}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-black text-base leading-tight truncate">{club.name}</h3>
                      <span className="text-[11px] font-mono text-white/80 block truncate">
                        {club.department}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4">
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                    {club.summary}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] font-mono">
                <span className="text-zinc-500 flex items-center gap-1">
                  <Users size={12} />
                  {club.memberCount ?? 40} members • {club._count?.events ?? 0} events
                </span>
                <span className="font-bold text-[#c2553a] flex items-center gap-1">
                  Open Dossier <ArrowRight size={12} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Club-Themed Dossier Modal */}
      {activeClub && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveClub(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Full Club-Themed Background Banner */}
            <div
              className={`relative p-6 text-white border-b-[1.5px] border-ink bg-gradient-to-br ${activeTheme.gradientClass}`}
            >
              <div className="absolute inset-0 pointer-events-none" style={activeTheme.patternStyle} />
              <button
                type="button"
                onClick={() => setActiveClub(null)}
                className="relative z-10 float-right p-1.5 rounded-[4px] border border-ink bg-white text-ink shadow-[2px_2px_0px_#2b2622]"
              >
                <X size={15} />
              </button>

              <div className="relative z-10 flex items-center gap-2 text-[11px] font-mono font-bold uppercase mb-2">
                <span
                  className="px-2 py-0.5 rounded-[4px] text-white border border-white/30"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {activeClub.code}
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-black/40 border border-white/20">
                  {activeTheme.label}
                </span>
                {activeClub.established && (
                  <span className="px-2 py-0.5 rounded-[4px] bg-white text-ink">
                    ESTD. {activeClub.established}
                  </span>
                )}
              </div>

              <h2 className="relative z-10 text-2xl sm:text-3xl font-black tracking-tight">
                {activeClub.name}
              </h2>
              <p className="relative z-10 text-xs font-mono text-white/85 mt-1">
                {activeClub.department} • {activeClub.memberCount ?? 40} Active Members
              </p>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-mono font-bold uppercase text-zinc-500 mb-1">About the Club</h4>
                <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  {activeClub.about || activeClub.summary}
                </p>
              </div>

              {/* Contacts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                {activeClub.leadCoordinator?.name && (
                  <div className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-[4px] bg-canvas dark:bg-zinc-800">
                    <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                      Lead Coordinator
                    </span>
                    <strong className="block text-xs mt-0.5">{activeClub.leadCoordinator.name}</strong>
                    <span className="text-[11px] text-zinc-500 block">
                      {activeClub.leadCoordinator.role}
                    </span>
                    <span className="text-[11px] text-[#c2553a] flex items-center gap-1 mt-1">
                      <Mail size={11} /> {activeClub.leadCoordinator.contact}
                    </span>
                  </div>
                )}

                {activeClub.facultyAdvisor?.name && (
                  <div className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-[4px] bg-canvas dark:bg-zinc-800">
                    <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                      Faculty Advisor
                    </span>
                    <strong className="block text-xs mt-0.5">{activeClub.facultyAdvisor.name}</strong>
                    <span className="text-[11px] text-zinc-500 block">
                      {activeClub.facultyAdvisor.designation}
                    </span>
                    <span className="text-[11px] text-indigo-700 dark:text-indigo-300 flex items-center gap-1 mt-1">
                      <Mail size={11} /> {activeClub.facultyAdvisor.email}
                    </span>
                  </div>
                )}
              </div>

              {activeClub.openRoles && activeClub.openRoles.length > 0 && (
                <div>
                  <h4 className="font-mono font-bold uppercase text-zinc-500 mb-2 flex items-center gap-1">
                    <Sparkles size={12} className="text-[#c2553a]" /> Open Induction Tracks
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeClub.openRoles.map((role, i) => (
                      <span
                        key={i}
                        className="font-mono px-2.5 py-1 border border-ink rounded-[4px] bg-amber-50 text-amber-950 font-semibold"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Upcoming Club Events */}
              <div>
                <h4 className="font-mono font-bold uppercase text-zinc-500 mb-2">
                  Approved Club Events ({clubEvents.length})
                </h4>
                {loadingDetail ? (
                  <div className="text-xs font-mono text-zinc-500 py-2">Loading events…</div>
                ) : clubEvents.length === 0 ? (
                  <div className="text-xs font-mono text-zinc-500 py-2">
                    No approved events scheduled currently.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clubEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 border border-ink rounded-[4px] bg-canvas dark:bg-zinc-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <strong className="text-sm block truncate">{ev.title}</strong>
                          <span className="font-mono text-[11px] text-zinc-500 flex items-center gap-2 mt-0.5">
                            <Calendar size={11} /> {ev.date} • <MapPin size={11} /> {ev.venue}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 shrink-0">
                          +{ev.points} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-zinc-50 dark:bg-zinc-800/70 border-t border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
              <div className="flex flex-wrap gap-2 text-[11px] font-mono text-zinc-500">
                {activeClub.socialLinks &&
                  Object.entries(activeClub.socialLinks).map(([k, v]) => (
                    <span key={k} className="flex items-center gap-1">
                      <ExternalLink size={11} /> {v}
                    </span>
                  ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = activeClub.id;
                  setActiveClub(null);
                  navigate(`/dashboard?club=${id}`);
                }}
                className="px-4 py-2 bg-[#c2553a] hover:bg-[#a83f26] text-white font-mono text-xs font-bold rounded-[6px] border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622] flex items-center gap-1.5"
              >
                View in Events Feed <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
