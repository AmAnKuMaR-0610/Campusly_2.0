import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import AccountSettingsModal from '../components/AccountSettingsModal';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';

export default function DashboardLayout() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { user, logout } = useAuth();
  const { searchQuery, setSearchQuery, calendarCount, unreadReminders, pendingApprovalsCount } =
    useDashboard();
  const navigate = useNavigate();
  const location = useLocation();

  const isProctor = user?.role === 'PROCTOR';
  const isCoordinator = user?.role === 'COORDINATOR';

  const points = user?.points ?? 0;
  const required = user?.requiredPoints ?? 100;
  const pct = Math.min(100, Math.round((points / required) * 100));
  const initials = (user?.name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const subtitle = [
    user?.branch,
    user?.gradYear ? `'${String(user.gradYear).slice(-2)}` : null,
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && location.pathname !== '/dashboard') {
      navigate('/dashboard');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between px-3 py-2 rounded-[6px] transition-all ${
      isActive
        ? 'bg-[#F7F6F2] dark:bg-zinc-800 border-[1.5px] border-[#2b2622] dark:border-zinc-500 text-[#2b2622] dark:text-white font-bold shadow-[2px_2px_0px_#2b2622]'
        : 'border-[1.5px] border-transparent text-zinc-600 dark:text-zinc-300 hover:text-[#2b2622] dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
    }`;

  const closeMobile = () => setIsMobileMenuOpen(false);

  const renderNavAndDock = () => (
    <>
      <nav className="space-y-1 text-xs font-sans font-semibold">
        {/* Shared Campus Discovery */}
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
          <span className="flex items-center gap-2.5">
            <Store size={16} className="text-[#c2553a]" /> Stalls
          </span>
        </NavLink>

        {/* Student & Coordinator Pages */}
        {!isProctor && (
          <>
            <NavLink to="/dashboard/calendar" className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <Calendar size={16} /> My Calendar
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-white dark:bg-zinc-900 text-[#2b2622] dark:text-zinc-100 font-mono font-bold">
                {calendarCount}
              </span>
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
              <span className="flex items-center gap-2.5">
                <Bell size={16} /> Reminders
              </span>
              {unreadReminders > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                  {unreadReminders}
                </span>
              )}
            </NavLink>
          </>
        )}

        {/* Coordinator Manage Events Section */}
        {(isCoordinator || isProctor) && (
          <div className="pt-2.5 mt-2.5 border-t border-zinc-200 dark:border-zinc-700 space-y-1">
            <span className="px-3 text-[10px] font-mono font-bold tracking-wider text-zinc-400 uppercase block">
              Club Studio
            </span>
            <NavLink to="/dashboard/coordinator" className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <Megaphone size={16} className="text-[#c2553a]" /> Manage Events
              </span>
              {user?.coordinatorClub && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-[4px] border border-[#2b2622]/30 bg-amber-50 text-amber-900">
                  {user.coordinatorClub.code}
                </span>
              )}
            </NavLink>
          </div>
        )}

        {/* Proctor Administration Section */}
        {isProctor && (
          <div className="pt-2.5 mt-2.5 border-t border-zinc-200 dark:border-zinc-700 space-y-1">
            <span className="px-3 text-[10px] font-mono font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase block">
              Proctor Desk
            </span>
            <NavLink to="/dashboard/proctor" end className={navLinkClass} onClick={closeMobile}>
              <span className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="text-indigo-600" /> Approvals
              </span>
              {pendingApprovalsCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-[4px] bg-amber-100 text-amber-900 border border-amber-300">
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
                <FileCheck2 size={16} className="text-emerald-600" /> Activity Verification
              </span>
            </NavLink>

            <NavLink
              to="/dashboard/proctor/students"
              className={navLinkClass}
              onClick={closeMobile}
            >
              <span className="flex items-center gap-2.5">
                <GraduationCap size={16} className="text-indigo-600" /> Manage Students
              </span>
            </NavLink>

            <NavLink
              to="/dashboard/proctor/coordinators"
              className={navLinkClass}
              onClick={closeMobile}
            >
              <span className="flex items-center gap-2.5">
                <Users size={16} className="text-[#c2553a]" /> Manage Coordinators
              </span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom Dock */}
      <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-700">
        {isProctor ? (
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border-[1.5px] border-indigo-700/60 rounded-[6px] p-3 space-y-1">
            <span className="text-[10px] font-mono font-bold tracking-wider text-indigo-800 dark:text-indigo-300 uppercase flex items-center gap-1">
              <ShieldCheck size={12} /> Faculty Proctor
            </span>
            <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 leading-tight">
              Event approvals, certificate audit &amp; coordinator governance.
            </p>
          </div>
        ) : (
          <div className="bg-[#FFFDF5] dark:bg-zinc-800 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] p-3 space-y-2">
            <div className="flex justify-between items-baseline text-xs font-sans">
              <span className="text-[10px] font-mono font-bold tracking-wider text-amber-900 dark:text-amber-300 uppercase">
                ⚡ Activity Points
              </span>
              <span className="font-mono font-bold text-[#2b2622] dark:text-zinc-100">
                {points}/{required}
              </span>
            </div>

            <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-[2px] overflow-hidden border border-[#2b2622]/20">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <span className="block text-[11px] font-sans font-medium text-zinc-700 dark:text-zinc-300">
              {Math.max(0, required - points)} to go
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsAccountOpen(true)}
          className="w-full flex items-center justify-between p-2 rounded-[6px] border-[1.5px] border-[#2b2622] bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 shadow-[1.5px_1.5px_0px_#2b2622] transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[4px] border border-[#2b2622]/40 bg-[#FFF3EE] text-[#c2553a] font-mono text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="text-left leading-tight min-w-0">
              <span className="block text-xs font-bold text-[#2b2622] dark:text-zinc-100 group-hover:text-[#c2553a] transition-colors truncate">
                {user?.name}
              </span>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                {subtitle ? `${subtitle} • ${user?.role}` : user?.role}
              </span>
            </div>
          </div>
          <Settings
            size={15}
            className="text-zinc-400 group-hover:text-[#2b2622] dark:group-hover:text-white shrink-0"
          />
        </button>
      </div>
    </>
  );

  return (
    <div
      className={`min-h-screen ${
        isDarkMode ? 'dark bg-zinc-950 text-zinc-100' : 'bg-[#F7F6F2] text-[#2b2622]'
      } flex flex-col font-sans transition-colors duration-150`}
    >
      {/* Top Navbar */}
      <header
        className={`h-16 border-b-[1.5px] border-[#2b2622] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0 ${
          isDarkMode ? 'bg-zinc-900' : 'bg-white'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 border-[1.5px] border-[#2b2622] rounded-[6px] bg-white dark:bg-zinc-800 text-[#2b2622] dark:text-white shadow-[2px_2px_0px_#2b2622]"
          >
            <Menu size={16} />
          </button>
          <span className="font-mono text-lg sm:text-xl font-black tracking-tight text-[#2b2622] dark:text-white">
            CAMPUSLY
          </span>
          <span className="hidden sm:inline-block text-[11px] font-mono font-bold px-2 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-[#F7F6F2] dark:bg-zinc-800 text-[#2b2622] dark:text-zinc-200">
            [BMSCE // BLR]
          </span>
          {isProctor && (
            <span className="hidden lg:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-[4px] bg-indigo-100 text-indigo-800 border border-indigo-300">
              PROCTOR DESK
            </span>
          )}
          {isCoordinator && user?.coordinatorClub && (
            <span className="hidden lg:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-[4px] bg-amber-100 text-amber-900 border border-amber-300">
              COORDINATOR • {user.coordinatorClub.name}
            </span>
          )}
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-zinc-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search events... ⌘K"
              className={`pl-8 pr-7 py-1.5 text-xs font-mono font-medium border-[1.5px] border-[#2b2622] rounded-[6px] placeholder-zinc-500 focus:outline-none shadow-[2px_2px_0px_#2b2622] transition-all w-36 sm:w-56 ${
                isDarkMode ? 'bg-zinc-800 text-white' : 'bg-white text-[#2b2622]'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-700"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title="Toggle theme"
            className={`p-2 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] hover:bg-zinc-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all ${
              isDarkMode ? 'bg-zinc-800 text-amber-300' : 'bg-white text-[#2b2622]'
            }`}
          >
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className={`p-2 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] hover:bg-zinc-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all ${
              isDarkMode ? 'bg-zinc-800 text-white' : 'bg-white text-[#2b2622]'
            }`}
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 md:hidden flex"
          onClick={closeMobile}
        >
          <aside
            className={`w-72 max-w-[85vw] h-full border-r-[1.5px] border-[#2b2622] p-4 flex flex-col justify-between overflow-y-auto ${
              isDarkMode ? 'bg-zinc-900 text-zinc-100' : 'bg-white text-[#2b2622]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-zinc-200 dark:border-zinc-700">
              <span className="font-mono font-black text-base">CAMPUSLY MENU</span>
              <button
                type="button"
                onClick={closeMobile}
                className="p-1 border border-[#2b2622] rounded-[4px]"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex-1 flex flex-col justify-between">{renderNavAndDock()}</div>
          </aside>
        </div>
      )}

      {/* Workspace Container */}
      <div className="flex flex-1 items-start">
        <aside
          className={`w-60 border-r-[1.5px] border-[#2b2622] p-4 hidden md:flex flex-col justify-between shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto ${
            isDarkMode ? 'bg-zinc-900' : 'bg-white'
          }`}
        >
          {renderNavAndDock()}
        </aside>

        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl min-w-0">
          <Outlet />
        </main>
      </div>

      <AccountSettingsModal isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} />
    </div>
  );
}
