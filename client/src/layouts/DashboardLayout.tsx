import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { 
  Compass, Calendar, Award, Users, 
  Bell, Settings, Moon, Sun, Search, BookOpen
} from 'lucide-react';
import AccountSettingsModal from '../components/AccountSettingsModal';

export default function DashboardLayout() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-zinc-950 text-zinc-100' : 'bg-[#F7F6F2] text-[#2b2622]'} flex flex-col font-sans transition-colors duration-150`}>
      {/* Top Navbar */}
      <header className={`h-16 border-b-[1.5px] border-[#2b2622] px-6 flex items-center justify-between sticky top-0 z-30 shrink-0 ${isDarkMode ? 'bg-zinc-900' : 'bg-white'}`}>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xl font-black tracking-tight text-[#2b2622]">CAMPUSLY</span>
          <span className="text-[11px] font-mono font-bold px-2 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-[#F7F6F2] text-[#2b2622]">
            [BMSCE // BLR]
          </span>
        </div>

        {/* Right Search & Theme Controls */}
        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search size={14} className="absolute left-3 top-2.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search events... ⌘K"
              className={`pl-8 pr-3 py-1.5 text-xs font-mono font-medium border-[1.5px] border-[#2b2622] rounded-[6px] placeholder-zinc-500 focus:outline-none shadow-[2px_2px_0px_#2b2622] transition-all w-56 text-[#2b2622] ${isDarkMode ? 'bg-zinc-800 text-white' : 'bg-white'}`}
            />
          </div>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            title="Toggle theme"
            className={`p-2 border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] hover:bg-zinc-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all ${isDarkMode ? 'bg-zinc-800 text-amber-300' : 'bg-white text-[#2b2622]'}`}
          >
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* Main Workspace Container */}
      <div className="flex flex-1 items-start">
        {/* Sticky Left Sidebar */}
        <aside className={`w-60 border-r-[1.5px] border-[#2b2622] p-4 hidden md:flex flex-col justify-between shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto ${isDarkMode ? 'bg-zinc-900' : 'bg-white'}`}>
          {/* Main Navigation Stack */}
          <nav className="space-y-1.5 text-xs font-sans font-semibold">
            <NavLink
              to="/dashboard"
              end
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <Compass size={16} /> Events Feed
            </NavLink>

            <NavLink
              to="/dashboard/clubs"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <BookOpen size={16} /> Clubs Directory
            </NavLink>

            <NavLink
              to="/dashboard/calendar"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Calendar size={16} /> My Calendar
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-[#2b2622]/30 rounded-[4px] bg-white font-mono font-bold">1</span>
            </NavLink>

            <NavLink
              to="/dashboard/portfolio"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <Award size={16} /> Activity Portfolio
            </NavLink>

            <NavLink
              to="/dashboard/teammates"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Users size={16} /> Find Teammate
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-amber-300 rounded-[4px] bg-amber-50 text-amber-900 font-mono font-bold">New</span>
            </NavLink>

            <NavLink
              to="/dashboard/reminders"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-[6px] transition-all ${
                  isActive
                    ? 'bg-[#F7F6F2] border-[1.5px] border-[#2b2622] text-[#2b2622] font-bold shadow-[2px_2px_0px_#2b2622]'
                    : 'border-[1.5px] border-transparent text-zinc-600 hover:text-[#2b2622] hover:bg-zinc-50'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Bell size={16} /> Reminders
              </span>
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            </NavLink>
          </nav>

          {/* Bottom Sidebar Dock */}
          <div className="space-y-3 pt-4 border-t border-zinc-200">
            {/* Boxed Activity Points Card */}
            <div className="bg-[#FFFDF5] border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[2px_2px_0px_#2b2622] p-3 space-y-2">
              <div className="flex justify-between items-baseline text-xs font-sans">
                <span className="text-[10px] font-mono font-bold tracking-wider text-amber-900 uppercase">
                  ⚡ Activity Points
                </span>
                <span className="font-mono font-bold text-[#2b2622]">42/100</span>
              </div>
              
              <div className="w-full h-1.5 bg-zinc-200 rounded-[2px] overflow-hidden border border-[#2b2622]/20">
                <div 
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: '42%' }}
                />
              </div>
              
              <span className="block text-[11px] font-sans font-medium text-zinc-700">
                58 to go
              </span>
            </div>

            {/* Profile Row */}
            <div 
              onClick={() => setIsAccountOpen(true)}
              className="flex items-center justify-between p-2 rounded-[6px] border-[1.5px] border-[#2b2622] bg-white hover:bg-zinc-50 shadow-[1.5px_1.5px_0px_#2b2622] transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[4px] border border-[#2b2622]/40 bg-[#FFF3EE] text-[#c2553a] font-mono text-xs font-bold flex items-center justify-center">
                  RS
                </div>
                <div className="text-left leading-tight">
                  <span className="block text-xs font-bold text-[#2b2622] group-hover:text-[#c2553a] transition-colors">
                    Rahul S.
                  </span>
                  <span className="block text-[11px] text-zinc-500 font-mono">CS '26 • BMSCE</span>
                </div>
              </div>
              <button 
                title="Account Settings"
                className="p-1 text-zinc-400 group-hover:text-[#2b2622] transition-colors"
              >
                <Settings size={15} />
              </button>
            </div>
          </div>
        </aside>

        {/* Dynamic Page Content */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Account Settings Modal */}
      <AccountSettingsModal 
        isOpen={isAccountOpen} 
        onClose={() => setIsAccountOpen(false)} 
      />
    </div>
  );
}