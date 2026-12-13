import Dialog from '../components/Dialog';
import { useSearchSelection } from '../utils/useSearchSelection';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ArrowRight,
  Users,
  Calendar,
  Terminal,
  Palette,
  Video,
  Drama,
  Wrench,
  HeartHandshake,
  LayoutGrid,
  X,
  Star,
  MapPin,
  Mail,
  Plus,
  Pencil,
} from 'lucide-react';
import {
  fetchClubDetail,
  fetchClubsFiltered,
  getErrorMessage,
  toggleClubRecruitmentApi,
} from '../services/api';
import type { CampusEvent, Club } from '../types';
import { getClubTheme } from '../utils/clubThemes';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ClubFormModal from '../components/ClubFormModal';

const CATEGORY_TABS = [
  { key: 'all', label: 'All Organizations', Icon: LayoutGrid },
  { key: 'technical', label: 'Technical & Coding', Icon: Terminal },
  { key: 'arts', label: 'Fine Arts & Music', Icon: Palette },
  { key: 'media', label: 'Media & Falcons', Icon: Video },
  { key: 'theatre', label: 'Theatre & Dramatics', Icon: Drama },
  { key: 'hardware', label: 'Hardware & FSAE', Icon: Wrench },
  { key: 'social', label: 'Social & Rotaract', Icon: HeartHandshake },
];

function clubHeaderStyle(category: string) {
  const c = category.toLowerCase();
  if (c.includes('technical')) {
    return {
      bg: 'bg-indigo-50/90 dark:bg-indigo-950/35',
      badgeBg: 'bg-indigo-600 text-white',
      text: 'text-indigo-700 dark:text-indigo-300',
      Icon: Terminal,
    };
  }
  if (c.includes('cultural') || c.includes('art')) {
    return {
      bg: 'bg-orange-50/90 dark:bg-orange-950/35',
      badgeBg: 'bg-orange-600 text-white',
      text: 'text-orange-800 dark:text-orange-300',
      Icon: Palette,
    };
  }
  if (c.includes('media')) {
    return {
      bg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
      badgeBg: 'bg-emerald-800 text-white',
      text: 'text-emerald-800 dark:text-emerald-300',
      Icon: Video,
    };
  }
  if (c.includes('theatre')) {
    return {
      bg: 'bg-amber-50/90 dark:bg-amber-950/35',
      badgeBg: 'bg-amber-600 text-white',
      text: 'text-amber-900 dark:text-amber-300',
      Icon: Drama,
    };
  }
  if (c.includes('hardware')) {
    return {
      bg: 'bg-lime-50/90 dark:bg-lime-950/30',
      badgeBg: 'bg-lime-600 text-white',
      text: 'text-lime-800 dark:text-lime-300',
      Icon: Wrench,
    };
  }
  return {
    bg: 'bg-purple-50/90 dark:bg-purple-950/35',
    badgeBg: 'bg-purple-600 text-white',
    text: 'text-purple-700 dark:text-purple-300',
    Icon: HeartHandshake,
  };
}

export default function ClubsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [clubs, setClubs] = useState<Club[]>([]);
  const [totalClubs, setTotalClubs] = useState(0);
  const [togglingClubId, setTogglingClubId] = useState<string | null>(null);
  const [isClubFormOpen, setIsClubFormOpen] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [auditionsOpen, setAuditionsOpen] = useState(false);

  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [clubEvents, setClubEvents] = useState<CampusEvent[]>([]);
  const [detailError, setDetailError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);

  const listRequest = useRef<symbol | null>(null);
  const loadClubs = useCallback(async () => {
    const requestId = Symbol();
    listRequest.current = requestId;
    setLoading(true);
    try {
      const res = await fetchClubsFiltered({
        category: selectedCategory,
        auditionsOpen,
        search,
      });
      if (requestId !== listRequest.current) return;
      setClubs(res.clubs);
      setTotalClubs(res.total ?? res.clubs.length);
      setError('');
    } catch (err) {
      if (requestId === listRequest.current) setError(getErrorMessage(err));
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }, [selectedCategory, auditionsOpen, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadClubs();
    }, 150);
    return () => {
      clearTimeout(t);
      listRequest.current = null;
    };
  }, [loadClubs]);

  const canToggleRecruitment = (club: Club) =>
    user?.role === 'COORDINATOR' && user.coordinatorClubId === club.id;

  const handleToggleRecruitment = async (club: Club, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const current = club.isRecruiting;
    const next = !current;
    setTogglingClubId(club.id);
    try {
      const updated = await toggleClubRecruitmentApi(club.id, next);
      setClubs((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
      setSelectedClub((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
      showToast(
        `${club.name} marked as ${updated.isRecruiting ? 'Recruiting' : 'Not recruiting'}`,
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setTogglingClubId(null);
    }
  };

  const openDossier = useCallback((club: Club) => {
    setClubEvents([]);
    setDetailLoading(true);
    setDetailError('');
    setSelectedClub(club);
  }, []);
  useSearchSelection<Club>('club', openDossier);

  const selectedId = selectedClub?.id;
  useEffect(() => {
    if (!selectedId) return;
    const request = new AbortController();
    fetchClubDetail(selectedId, request.signal)
      .then((data) => {
        if (!request.signal.aborted) {
          setSelectedClub(data.club);
          setClubEvents(data.events);
        }
      })
      .catch((err) => { if (!request.signal.aborted) setDetailError(getErrorMessage(err)); })
      .finally(() => { if (!request.signal.aborted) setDetailLoading(false); });
    return () => request.abort();
  }, [selectedId]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Clubs &amp; Societies
            </h1>
            <span className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-mono font-semibold text-[var(--text-secondary)]">
              {totalClubs} Active
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Browse official chapters, technical wings, cultural contingents &amp; audition dossiers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search club, dept, tech..."
              className="pl-9 pr-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] w-56 shadow-[var(--shadow-card)]"
            />
          </div>

          <button
            type="button"
            aria-pressed={auditionsOpen}
            onClick={() => setAuditionsOpen((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              auditionsOpen
                ? 'bg-emerald-800 text-white border-emerald-600'
                : 'bg-[var(--surface)] text-emerald-800 dark:text-emerald-400 border-[var(--border)] hover:bg-[var(--surface-secondary)]'
            }`}
          >
            <Sparkles size={13} /> Auditions Open
          </button>

          {user?.role === 'PROCTOR' && (
            <button
              type="button"
              onClick={() => {
                setEditingClub(null);
                setIsClubFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--action)] text-white text-xs font-semibold shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Plus size={13} /> Create Club
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_TABS.map(({ key, label, Icon }) => {
          const active = selectedCategory === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selectedCategory === key}
              onClick={() => setSelectedCategory(key)}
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

      {/* Loading / Error / Empty */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="campus-card h-64 animate-pulse p-5 space-y-3">
              <div className="h-4 w-1/3 rounded bg-[var(--surface-secondary)]" />
              <div className="h-10 w-2/3 rounded bg-[var(--surface-secondary)]" />
              <div className="h-12 w-full rounded bg-[var(--surface-secondary)]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="campus-card p-8 text-center space-y-3">
          <p className="text-sm text-rose-800 dark:text-rose-400 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => void loadClubs()}
            className="px-4 py-2 rounded-xl bg-[var(--action)] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : clubs.length === 0 ? (
        <div className="campus-card p-12 text-center space-y-2">
          <p className="font-display font-bold text-base">No organizations matched your filter</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Try switching category or disabling the Auditions Open filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clubs.map((club) => {
            const style = clubHeaderStyle(club.category);
            const HeaderIcon = style.Icon;
            const isRecruiting = club.isRecruiting;
            const canToggle = canToggleRecruitment(club);
            const flagships = club.flagshipFests ?? [];

            return (
              <article
                key={club.id}
                onClick={() => void openDossier(club)}
                className="campus-card overflow-hidden flex flex-col justify-between cursor-pointer group"
              >
                {/* Tinted top header */}
                <div
                  className={`${style.bg} px-4 py-2.5 flex items-center justify-between border-b border-[var(--border)]/60`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full ${style.badgeBg} flex items-center justify-center shrink-0`}
                    >
                      <HeaderIcon size={12} />
                    </span>
                    <span
                      className={`text-xs font-mono font-bold uppercase tracking-wide truncate ${style.text}`}
                    >
                      {club.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        isRecruiting
                          ? 'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]'
                      }`}
                    >
                      {isRecruiting && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                      {isRecruiting ? 'Recruiting' : 'Not recruiting'}
                    </span>

                    {canToggle && (
                      <button
                        type="button"
                        disabled={togglingClubId === club.id}
                        onClick={(e) => void handleToggleRecruitment(club, e)}
                        title={
                          isRecruiting
                            ? 'Click to close recruiting'
                            : 'Click to open recruiting'
                        }
                        className="px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--accent)] text-xs font-mono font-semibold disabled:opacity-50"
                      >
                        {togglingClubId === club.id ? '...' : isRecruiting ? 'Pause' : 'Open'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] font-mono font-bold text-xs text-[var(--text-primary)] flex items-center justify-center shrink-0">
                        {club.code}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display font-bold text-[15px] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                          {club.name}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {club.department}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] mt-3 line-clamp-2 leading-relaxed">
                      {club.summary}
                    </p>
                  </div>

                  {flagships.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1">
                      {flagships.slice(0, 2).map((fest) => (
                        <span
                          key={fest}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <Star size={11} className="text-[var(--accent)] fill-current shrink-0" />
                          <span className="truncate">{fest}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 border-t border-[var(--border)]/70 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center gap-2">
                    <Users size={13} />
                    <span>{club.memberCount ?? 45} Members</span>
                    <span>•</span>
                    <span>Est. {club.established ?? 2012}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {user?.role === 'PROCTOR' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingClub(club);
                          setIsClubFormOpen(true);
                        }}
                        aria-label={`Edit ${club.name}`}
                        title="Edit club details"
                        className="w-8 h-8 rounded-full bg-[var(--surface-secondary)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border)] flex items-center justify-center transition-colors"
                      >
                        <Pencil size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Open ${club.name} dossier`}
                      className="w-8 h-8 rounded-full bg-[var(--surface-secondary)] group-hover:bg-[var(--action)] group-hover:text-white text-[var(--text-primary)] border border-[var(--border)] flex items-center justify-center transition-colors"
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Club Dossier Drawer/Modal */}
      {selectedClub && (
        <Dialog label="Club details"
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onDismiss={() => setSelectedClub(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const theme = getClubTheme(selectedClub.themeKey);
              return (
                <div
                  className={`relative p-6 text-white bg-gradient-to-br ${theme.gradientClass} shrink-0`}
                >
                  <div
                    className="absolute inset-0 pointer-events-none opacity-35"
                    style={theme.patternStyle}
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedClub(null)}
                    aria-label="Close dossier"
                    className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center text-white cursor-pointer"
                  >
                    <X size={15} />
                  </button>

                  <div className="relative z-10 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 font-mono font-bold text-sm flex items-center justify-center">
                      {selectedClub.code}
                    </div>
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-white/80">
                        {selectedClub.category} • {selectedClub.department}
                      </span>
                      <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                        {selectedClub.name}
                      </h2>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <p className="text-[var(--text-secondary)] leading-relaxed">
                {selectedClub.about || selectedClub.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedClub.leadCoordinator?.name && (
                  <div className="p-3.5 rounded-[14px] bg-[var(--surface-secondary)] border border-[var(--border)] space-y-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      Student Lead
                    </span>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {selectedClub.leadCoordinator.name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
                      <Mail size={12} /> {selectedClub.leadCoordinator.contact}
                    </p>
                  </div>
                )}
                {selectedClub.facultyAdvisor?.name && (
                  <div className="p-3.5 rounded-[14px] bg-[var(--surface-secondary)] border border-[var(--border)] space-y-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      Faculty Advisor
                    </span>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {selectedClub.facultyAdvisor.name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {selectedClub.facultyAdvisor.designation}
                    </p>
                  </div>
                )}
              </div>

              {selectedClub.openRoles && selectedClub.openRoles.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                    Open Roles &amp; Wings
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedClub.openRoles.map((role) => (
                      <span
                        key={role}
                        className="px-3 py-1 rounded-full bg-[var(--accent-light)] text-[var(--accent)] text-xs font-medium"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Upcoming Club Sessions
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard?club=${selectedClub.id}`)}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    Filter in Events Feed →
                  </button>
                </div>

                {detailLoading ? (
                  <p className="text-xs text-[var(--text-secondary)]">Loading sessions...</p>
                ) : detailError ? (
                <p role="alert">{detailError} Close and reopen to retry.</p>
              ) : clubEvents.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    No upcoming approved sessions currently scheduled.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {clubEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface-secondary)]/50 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-[var(--text-primary)] truncate">
                            {ev.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={11} /> {ev.displayDate.month} {ev.displayDate.day} •{' '}
                              {ev.time.split(' - ')[0]}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin size={11} /> {ev.venue}
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                          +{ev.points} Pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Dialog>
      )}

      <ClubFormModal
        isOpen={isClubFormOpen}
        initialClub={editingClub}
        onClose={() => {
          setIsClubFormOpen(false);
          setEditingClub(null);
        }}
        onSaved={() => {
          void loadClubs();
        }}
      />
    </div>
  );
}
