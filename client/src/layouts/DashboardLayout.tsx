import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Award,
  Users,
  Bell,
  Settings,
  Moon,
  Sun,
  Search,
  BookOpen,
  LogOut,
  Menu,
  X,
  Store,
  Megaphone,
  ShieldCheck,
  GraduationCap,
  FileCheck2,
  ChevronDown,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import AccountSettingsModal from '../components/AccountSettingsModal';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { unifiedSearchApi, updateProfileApi } from '../services/api';
import type { UnifiedSearchResult } from '../types';

function BrandSparkleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z"
        fill="var(--accent)"
      />
    </svg>
  );
}

export default function DashboardLayout() {
  const { user, logout, setUserState } = useAuth();
  const [themePref, setThemePref] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );
  const isDarkMode = user?.themePreference
    ? user.themePreference === 'dark'
    : themePref === 'dark';
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCampusOpen, setIsCampusOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Unified Cmd+K search modal
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdLoading, setCmdLoading] = useState(false);
  const [cmdResults, setCmdResults] = useState<UnifiedSearchResult>({
    events: [],
    clubs: [],
    stalls: [],
  });
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const { setSearchQuery, calendarCount, unreadReminders, pendingApprovalsCount } = useDashboard();
  const navigate = useNavigate();

  const isProctor = user?.role === 'PROCTOR';
  const isCoordinator = user?.role === 'COORDINATOR';

  const points = user?.points ?? 0;
  const required = user?.requiredPoints ?? 100;
  const pct = Math.min(100, Math.round((points / required) * 100));
  const initials =
    user?.initials ||
    (user?.name ?? '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsCampusOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const t = setTimeout(() => cmdInputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = cmdQuery.trim();
    if (!trimmed) return;
    let active = true;
    const timer = setTimeout(() => {
      setCmdLoading(true);
      unifiedSearchApi(trimmed)
        .then((res) => {
          if (active) setCmdResults(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setCmdLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cmdQuery, isSearchOpen]);

  const toggleTheme = async () => {
    const nextDark = !isDarkMode;
    const nextPref = nextDark ? 'dark' : 'light';
    setThemePref(nextPref);
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('campusly_theme', nextPref);
    if (user) {
      setUserState({ ...user, themePreference: nextPref });
    }
    try {
      const updated = await updateProfileApi({ themePreference: nextPref });
      setUserState(updated);
    } catch {
      // Theme still persisted locally even if offline
    }
  };

  const handleCampusSelect = async (campus: string) => {
    setIsCampusOpen(false);
    if (!user || user.campus === campus) return;
    try {
      const updated = await updateProfileApi({ campus });
      setUserState(updated);
    } catch {
      // Non-blocking
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between px-3 py-2.5 rounded-[12px] text-[13px] transition-all ${
      isActive
        ? 'bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent)] dark:text-white font-semibold shadow-sm'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] font-medium'
    }`;

  const closeMobile = () => setIsMobileMenuOpen(false);

  const renderNavAndDock = () => (
    <>
      <nav className="space-y-1">
        <NavLink to="/dashboard" end className={navLinkClass} onClick={closeMobile}>
          <span className="flex items-center gap-2.5">
            <Compass size={16} /> Events Feed
          </span>
        </NavLink>

        <NavLink to="/dashboard/clubs" className={navLinkClass} onClick={closeMobile}>
          <span className="flex items-center gap-2.5">
            <BookOpen size={16} /> Clubs Directory
          </span>
        </NavLink>

        <NavLink to="/dashboard/stalls" className={navLinkClass} onClick={closeMobile}>
          {({ isActive }) => (
            <>
              <span className="flex items-center gap-2.5">
                <Store size={16} /> Fest Stalls
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  isActive && isDarkMode
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                Live
              </span>
            </>
          )}
        </NavLink>

        {!isProctor && (
          <>
            <NavLink to="/dashboard/calendar" className={navLinkClass} onClick={closeMobile}>
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5">
                    <Calendar size={16} /> My Calendar
                  </span>
                  <span
                    className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                      isActive && isDarkMode
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border)]'
                    }`}
                  >
                    {calendarCount}
                  </span>
                </>
              )}
            </NavLink>

            <NavLink to="/dashboard/portfolio" className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <Award size={16} /> Portfolio
              </span>
            </NavLink>

            <NavLink to="/dashboard/teammates" className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <Users size={16} /> Find Teammate
              </span>
            </NavLink>

            <NavLink to="/dashboard/reminders" className={navLinkClass} onClick={closeMobile}>
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5">
                    <Bell size={16} /> Reminders
                  </span>
                  {unreadReminders > 0 && (
                    <span
                      className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full ${
                        isActive && isDarkMode
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--accent-light)] text-[var(--accent)]'
                      }`}
                    >
                      {unreadReminders}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </>
        )}

        {(isCoordinator || isProctor) && (
          <div className="pt-4 mt-3 space-y-1">
            <span className="px-3 text-[10px] font-mono font-semibold tracking-wider text-[var(--text-secondary)] uppercase block mb-1">
              Event Studio
            </span>
            <NavLink to="/dashboard/coordinator" className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <Megaphone size={16} /> Coordinator Studio
              </span>
              {user?.coordinatorClub && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border)]">
                  {user.coordinatorClub.code}
                </span>
              )}
            </NavLink>
          </div>
        )}

        {isProctor && (
          <div className="pt-4 mt-3 space-y-1">
            <span className="px-3 text-[10px] font-mono font-semibold tracking-wider text-[var(--accent)] uppercase block mb-1">
              Proctor Desk
            </span>
            <NavLink to="/dashboard/proctor" end className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <ShieldCheck size={16} /> Approvals
              </span>
              {pendingApprovalsCount > 0 && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  {pendingApprovalsCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/dashboard/proctor/activities"
              className={navLinkClass}
              onClick={closeMobile}
            >
              <span className="flex items-center gap-2.5">
                <FileCheck2 size={16} /> Activity Verification
              </span>
            </NavLink>

            <NavLink
              to="/dashboard/proctor/students"
              className={navLinkClass}
              onClick={closeMobile}
            >
              <span className="flex items-center gap-2.5">
                <GraduationCap size={16} /> Manage Students
              </span>
            </NavLink>

            <NavLink
              to="/dashboard/proctor/coordinators"
              className={navLinkClass}
              onClick={closeMobile}
            >
              <span className="flex items-center gap-2.5">
                <Users size={16} /> Manage Coordinators
              </span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom Widgets */}
      <div className="space-y-3 pt-4">
        {isProctor ? (
          <div className="bg-[var(--surface-secondary)] border border-[var(--border)] rounded-[14px] p-3.5 space-y-1">
            <span className="text-[11px] font-semibold text-[var(--accent)] flex items-center gap-1.5">
              <ShieldCheck size={13} /> Faculty Proctor
            </span>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Event approvals, proof verification &amp; club governance.
            </p>
          </div>
        ) : (
          <Link
            to="/dashboard/portfolio"
            onClick={closeMobile}
            className="block bg-[var(--surface)] border border-[var(--border)] rounded-[14px] p-3.5 space-y-2.5 hover:border-[var(--accent)]/50 transition-colors shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Sparkles size={13} />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] text-[var(--text-secondary)] font-medium leading-tight">
                  Activity Points
                </span>
                <span className="block text-sm font-mono font-bold text-[var(--text-primary)] leading-tight mt-0.5">
                  {points} <span className="text-[var(--text-secondary)] font-normal">/ {required}</span>
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[var(--surface-secondary)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>

            <span className="block text-[11px] text-[var(--text-secondary)] font-medium">
              {Math.max(0, required - points)} to go
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => setIsAccountOpen(true)}
          className="w-full flex items-center justify-between p-2.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer group shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-300 font-semibold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="text-left leading-tight min-w-0">
              <span className="block text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                {user?.name}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                {user?.email}
              </span>
            </div>
          </div>
          <Settings
            size={14}
            className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] shrink-0 ml-1"
          />
        </button>
      </div>
    </>
  );

  const hasCmdResults =
    cmdResults.events.length > 0 || cmdResults.clubs.length > 0 || cmdResults.stalls.length > 0;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] flex font-sans transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] hidden md:flex flex-col justify-between sticky top-0 h-screen overflow-y-auto px-3.5 py-5">
        <div>
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 px-3 pb-6 mb-1 group"
          >
            <BrandSparkleIcon />
            <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Campusly
            </span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col justify-between">{renderNavAndDock()}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs md:hidden flex"
          onClick={closeMobile}
        >
          <aside
            className="w-72 max-w-[85vw] h-full border-r border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-3 border-b border-[var(--border)]">
              <span className="flex items-center gap-2 font-display font-bold text-base">
                <BrandSparkleIcon /> Campusly
              </span>
              <button
                type="button"
                onClick={closeMobile}
                className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-secondary)]"
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex-1 flex flex-col justify-between">{renderNavAndDock()}</div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 px-4 sm:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]/60">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
            >
              <Menu size={17} />
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center justify-between w-full max-w-sm bg-[var(--surface)] border border-[var(--border)] rounded-full px-4 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]/50 transition-colors cursor-text shadow-[var(--shadow-card)]"
            >
              <span className="flex items-center gap-2 truncate">
                <Search size={14} className="shrink-0" />
                <span className="truncate">Search events, clubs, stalls...</span>
              </span>
              <kbd className="hidden sm:inline-block ml-2 px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border)] rounded-md shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Campus Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsCampusOpen((p) => !p)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors shadow-[var(--shadow-card)]"
              >
                <span>{user?.campus || 'BMSCE'}</span>
                <ChevronDown size={13} className="text-[var(--text-secondary)]" />
              </button>

              {isCampusOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] shadow-xl p-1.5 z-50">
                  {['BMSCE', 'BMSCE Basavanagudi', 'BMSCE Hostels'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleCampusSelect(c)}
                      className={`w-full text-left px-3 py-2 rounded-[10px] text-xs font-medium transition-colors ${
                        (user?.campus || 'BMSCE') === c
                          ? 'bg-[var(--accent-light)] text-[var(--accent)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors shadow-[var(--shadow-card)]"
            >
              {isDarkMode ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
            </button>

            {/* User Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((p) => !p)}
                aria-label="Account menu"
                className="w-9 h-9 rounded-full bg-[var(--accent-light)] text-[var(--accent)] border border-[var(--border)] font-semibold text-xs flex items-center justify-center hover:opacity-90 transition-opacity shadow-[var(--shadow-card)]"
              >
                {initials}
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] shadow-xl p-1.5 z-50 space-y-0.5">
                  <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {user?.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {user?.role} • {user?.branch || 'BMSCE'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsAccountOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                  >
                    <Settings size={13} /> Account Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1360px] w-full mx-auto min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Unified Cmd+K Search Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
              <Search size={16} className="text-[var(--text-secondary)] shrink-0" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setCmdQuery(val);
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setCmdResults({ events: [], clubs: [], stalls: [] });
                    setCmdLoading(false);
                  }
                }}
                placeholder="Search events, clubs, fest stalls..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
              {cmdQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setCmdQuery('');
                    setSearchQuery('');
                    setCmdResults({ events: [], clubs: [], stalls: [] });
                  }}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-3 space-y-4">
              {!cmdQuery.trim() ? (
                <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Type to search across approved BMSCE events, clubs, and fest stalls.
                </div>
              ) : cmdLoading ? (
                <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Searching campus directory...
                </div>
              ) : !hasCmdResults ? (
                <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  No matches found for &ldquo;{cmdQuery}&rdquo;.
                </div>
              ) : (
                <>
                  {cmdResults.events.length > 0 && (
                    <div>
                      <span className="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Events
                      </span>
                      <div className="mt-1 space-y-1">
                        {cmdResults.events.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery(e.title);
                              setIsSearchOpen(false);
                              navigate('/dashboard');
                            }}
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] hover:bg-[var(--surface-secondary)] text-left transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {e.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                {e.club} • {e.venue}
                              </p>
                            </div>
                            <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                              +{e.points} Pts
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmdResults.clubs.length > 0 && (
                    <div>
                      <span className="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Clubs
                      </span>
                      <div className="mt-1 space-y-1">
                        {cmdResults.clubs.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate('/dashboard/clubs');
                            }}
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] hover:bg-[var(--surface-secondary)] text-left transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {c.name}{' '}
                                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                                  ({c.code})
                                </span>
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                {c.department} • {c.category}
                              </p>
                            </div>
                            <ArrowRight size={14} className="text-[var(--text-secondary)] shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmdResults.stalls.length > 0 && (
                    <div>
                      <span className="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Fest Stalls
                      </span>
                      <div className="mt-1 space-y-1">
                        {cmdResults.stalls.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate('/dashboard/stalls');
                            }}
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] hover:bg-[var(--surface-secondary)] text-left transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {s.name}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                STALL #{s.stallNumber} • {s.zone}
                              </p>
                            </div>
                            <span className="text-[11px] font-mono text-[var(--accent)] shrink-0">
                              {s.priceRange}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <AccountSettingsModal isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} />
    </div>
  );
}
