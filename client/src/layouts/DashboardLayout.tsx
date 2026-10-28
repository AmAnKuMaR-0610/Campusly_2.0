import { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Search, Sun, Moon, Calendar, Compass, Award, Users, Bell, Settings } from 'lucide-react';

export default function DashboardLayout() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${darkMode ? 'bg-[#0f1115] text-[#ededed]' : 'bg-canvas text-ink'}`}>
      
      {/* 1. TOP NAVBAR */}
      <header className={`h-16 px-6 border-b-brutal border-ink sticky top-0 z-30 flex items-center justify-between transition-colors ${darkMode ? 'bg-[#181a20] border-zinc-700' : 'bg-white'}`}>
        
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xl font-black tracking-tight">CAMPUSLY</span>
          <span className={`text-[11px] font-mono font-bold px-2 py-0.5 border-brutal rounded-brutal-sm ${darkMode ? 'border-zinc-700 bg-zinc-800 text-zinc-300' : 'border-ink bg-canvas'}`}>
            [BMSCE // BLR]
          </span>
        </div>

        {/* Center: Centered Route Tabs */}
        <nav className="hidden md:flex items-center gap-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `font-mono text-xs font-bold px-4 py-1.5 rounded-brutal transition-all ${
                isActive
                  ? darkMode ? 'bg-zinc-100 text-black shadow-brutal-sm' : 'bg-ink text-white shadow-brutal-sm'
                  : 'text-zinc-500 hover:text-ink'
              }`
            }
          >
            Events Feed
          </NavLink>
          <NavLink
            to="/clubs"
            className={({ isActive }) =>
              `font-mono text-xs font-bold px-4 py-1.5 rounded-brutal transition-all ${
                isActive
                  ? darkMode ? 'bg-zinc-100 text-black shadow-brutal-sm' : 'bg-ink text-white shadow-brutal-sm'
                  : 'text-zinc-500 hover:text-ink'
              }`
            }
          >
            Clubs Directory
          </NavLink>
        </nav>

        {/* Right: Search & Theme Toggle */}
        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search size={14} className="absolute left-3 top-2.5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search events... ⌘K"
              className={`pl-8 pr-3 py-1.5 text-xs font-mono border-brutal rounded-brutal-sm w-48 lg:w-56 focus:outline-none transition-colors ${
                darkMode ? 'bg-zinc-800 border-zinc-700 text-zinc-200' : 'bg-white border-ink'
              }`}
            />
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 border-brutal rounded-brutal-sm shadow-brutal-sm transition-all active:translate-x-0.5 active:translate-y-0.5 ${
              darkMode ? 'bg-zinc-800 border-zinc-700 text-yellow-400 hover:bg-zinc-700' : 'bg-white border-ink text-zinc-700 hover:bg-canvas'
            }`}
            title="Toggle theme"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* 2. BODY WORKSPACE */}
      <div className="flex flex-1">
        
        {/* Left Sidebar */}
        <aside className={`w-64 border-r-brutal p-4 hidden md:flex flex-col justify-between transition-colors ${
          darkMode ? 'bg-[#14161c] border-zinc-700' : 'bg-white/70 border-ink'
        }`}>
          {/* Main Navigation Stack */}
          <nav className="space-y-1.5 text-xs font-mono font-bold">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-brutal border-brutal transition-all ${
                  isActive
                    ? darkMode ? 'bg-zinc-800 border-zinc-600 shadow-brutal-sm text-white' : 'bg-canvas border-ink shadow-brutal-sm text-ink'
                    : 'border-transparent text-zinc-500 hover:text-ink'
                }`
              }
            >
              <Compass size={16} /> Explore Feed
            </NavLink>
            <NavLink
              to="/calendar"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-brutal border-brutal transition-all ${
                  isActive
                    ? darkMode ? 'bg-zinc-800 border-zinc-600 shadow-brutal-sm text-white' : 'bg-canvas border-ink shadow-brutal-sm text-ink'
                    : 'border-transparent text-zinc-500 hover:text-ink'
                }`
              }
            >
              <span className="flex items-center gap-2.5"><Calendar size={16} /> My Calendar</span>
              <span className="text-[10px] px-1.5 py-0.5 border border-ink rounded-sm bg-category-techBg text-category-tech font-bold">1</span>
            </NavLink>
            <NavLink
              to="/portfolio"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-brutal border-brutal transition-all ${
                  isActive
                    ? darkMode ? 'bg-zinc-800 border-zinc-600 shadow-brutal-sm text-white' : 'bg-canvas border-ink shadow-brutal-sm text-ink'
                    : 'border-transparent text-zinc-500 hover:text-ink'
                }`
              }
            >
              <Award size={16} /> Activity Portfolio
            </NavLink>
            <NavLink
              to="/teammates"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-brutal border-brutal transition-all ${
                  isActive
                    ? darkMode ? 'bg-zinc-800 border-zinc-600 shadow-brutal-sm text-white' : 'bg-canvas border-ink shadow-brutal-sm text-ink'
                    : 'border-transparent text-zinc-500 hover:text-ink'
                }`
              }
            >
              <span className="flex items-center gap-2.5"><Users size={16} /> Find Teammate</span>
              <span className="text-[10px] px-1.5 py-0.5 border border-ink rounded-sm bg-action-warningBg text-amber-900 font-bold">New</span>
            </NavLink>
            <NavLink
              to="/notifications"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-brutal border-brutal transition-all ${
                  isActive
                    ? darkMode ? 'bg-zinc-800 border-zinc-600 shadow-brutal-sm text-white' : 'bg-canvas border-ink shadow-brutal-sm text-ink'
                    : 'border-transparent text-zinc-500 hover:text-ink'
                }`
              }
            >
              <span className="flex items-center gap-2.5"><Bell size={16} /> Reminders</span>
              <span className="w-2 h-2 rounded-full bg-category-cultural"></span>
            </NavLink>
          </nav>

          {/* Bottom Sidebar Dock */}
          <div className="space-y-3 pt-4">
            {/* Activity Points Widget */}
            <div className={`border-brutal rounded-brutal shadow-brutal p-3.5 transition-colors ${
              darkMode ? 'bg-zinc-800/80 border-zinc-700' : 'bg-[#FFFDF5] border-ink'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold tracking-wider text-amber-600 flex items-center gap-1">
                  ⚡ ACTIVITY POINTS
                </span>
                <span className="text-[10px] font-mono font-bold text-zinc-500">Tier: Silver</span>
              </div>
              <div className="text-xl font-black mt-1">42 <span className="text-xs font-bold text-zinc-500">/ 100 PTS</span></div>
              <div className="grid grid-cols-5 gap-1 mt-2.5">
                <div className="h-1.5 rounded-sm bg-[#FF5C35] border border-ink"></div>
                <div className="h-1.5 rounded-sm bg-[#FF5C35] border border-ink"></div>
                <div className="h-1.5 rounded-sm bg-[#F59E0B] border border-ink"></div>
                <div className={`h-1.5 rounded-sm border ${darkMode ? 'bg-zinc-700 border-zinc-600' : 'bg-zinc-200 border-ink'}`}></div>
                <div className={`h-1.5 rounded-sm border ${darkMode ? 'bg-zinc-700 border-zinc-600' : 'bg-zinc-200 border-ink'}`}></div>
              </div>
            </div>

            {/* Profile Bar with Settings Button */}
            <div className={`border-brutal rounded-brutal p-2 flex items-center justify-between shadow-brutal-sm transition-colors ${
              darkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-white border-ink'
            }`}>
              {/* Profile Avatar & Details */}
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-brutal-sm border border-ink bg-category-techBg font-mono text-xs font-black flex items-center justify-center shrink-0 text-category-tech">
                  RS
                </div>
                <div className="leading-tight truncate">
                  <span className="block text-xs font-bold truncate">Rahul S.</span>
                  <span className="block text-[10px] font-mono text-zinc-500">CS '26 • BMSCE</span>
                </div>
              </div>

              {/* Settings Gear Action */}
              <button
                onClick={() => alert("Settings modal / preferences")}
                className={`p-1.5 border border-ink rounded-brutal-sm hover:bg-canvas transition-colors shrink-0 ${
                  darkMode ? 'border-zinc-700 bg-zinc-700 text-zinc-200' : 'bg-canvas'
                }`}
                title="Account Settings"
              >
                <Settings size={14} />
              </button>
            </div>
          </div>
        </aside>

        {/* Dynamic Route View */}
        <main className="flex-1 p-6 md:p-8 max-w-6xl">
          <Outlet />
        </main>
      </div>
    </div>
  );
}