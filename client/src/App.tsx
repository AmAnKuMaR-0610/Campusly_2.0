import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import EventsPage from './pages/EventsPage';
import ClubsPage from './pages/ClubsPage';
import StallsPage from './pages/StallsPage';
import CalendarPage from './pages/CalendarPage';
import PortfolioPage from './pages/PortfolioPage';
import RemindersPage from './pages/RemindersPage';
import FindTeammatePage from './pages/FindTeammatePage';
import CoordinatorPage from './pages/CoordinatorPage';
import ProctorPage from './pages/ProctorPage';
import ProctorActivitiesPage from './pages/ProctorActivitiesPage';
import ProctorStudentsPage from './pages/ProctorStudentsPage';
import ProctorCoordinatorsPage from './pages/ProctorCoordinatorsPage';
import LoginPage from './pages/LoginPage';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardProvider } from './context/DashboardContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <DashboardProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<DashboardLayout />}>
                  <Route index element={<EventsPage />} />
                  <Route path="clubs" element={<ClubsPage />} />
                  <Route path="stalls" element={<StallsPage />} />

                  <Route element={<RoleRoute allowed={['STUDENT', 'COORDINATOR']} />}>
                    <Route path="calendar" element={<CalendarPage />} />
                    <Route path="portfolio" element={<PortfolioPage />} />
                    <Route path="reminders" element={<RemindersPage />} />
                    <Route path="teammates" element={<FindTeammatePage />} />
                  </Route>

                  <Route element={<RoleRoute allowed={['COORDINATOR', 'PROCTOR']} />}>
                    <Route path="coordinator" element={<CoordinatorPage />} />
                  </Route>

                  <Route element={<RoleRoute allowed={['PROCTOR']} />}>
                    <Route path="proctor" element={<ProctorPage />} />
                    <Route path="proctor/activities" element={<ProctorActivitiesPage />} />
                    <Route path="proctor/students" element={<ProctorStudentsPage />} />
                    <Route path="proctor/coordinators" element={<ProctorCoordinatorsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </DashboardProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
