import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import EventsPage from './pages/EventsPage';
import ClubsPage from './pages/ClubsPage';
import CalendarPage from './pages/CalendarPage';
import PortfolioPage from './pages/PortfolioPage';
import FindTeammatePage from './pages/FindTeammatePage';
import LoginPage from './pages/LoginPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Full-screen Login Route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Dashboard Frame Routes */}
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<EventsPage />} />
          <Route path="clubs" element={<ClubsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="teammates" element={<FindTeammatePage />} />
          <Route path="notifications" element={<CalendarPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}