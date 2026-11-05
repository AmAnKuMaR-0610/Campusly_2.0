import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import EventsPage from './pages/EventsPage';
import ClubsPage from './pages/ClubsPage';
import CalendarPage from './pages/CalendarPage';
import PortfolioPage from './pages/PortfolioPage';
import RemindersPage from './pages/RemindersPage';
import LoginPage from './pages/LoginPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. Root displays Login Page first */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* 2. Authenticated Dashboard Workspace */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<EventsPage />} />
          <Route path="clubs" element={<ClubsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="reminders" element={<RemindersPage />} />
          <Route
            path="teammates"
            element={
              <div>
                <h1 className="text-2xl font-black tracking-tight mb-2 text-[#2b2622]">Find Teammate Board</h1>
                <p className="text-xs text-zinc-500 font-mono mb-6">
                  Matchmaker for BMSCE hackathon squads and project build teams.
                </p>
                <div className="bg-white border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-zinc-500 font-mono text-sm">
                  Teammate squad requests will render here.
                </div>
              </div>
            }
          />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}