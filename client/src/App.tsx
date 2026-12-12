import { lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardProvider } from './context/DashboardContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';

const EventsPage = lazy(() => import('./pages/EventsPage'));
const ClubsPage = lazy(() => import('./pages/ClubsPage'));
const StallsPage = lazy(() => import('./pages/StallsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'));
const RemindersPage = lazy(() => import('./pages/RemindersPage'));
const FindTeammatePage = lazy(() => import('./pages/FindTeammatePage'));
const CoordinatorPage = lazy(() => import('./pages/CoordinatorPage'));
const ProctorPage = lazy(() => import('./pages/ProctorPage'));
const ProctorActivitiesPage = lazy(() => import('./pages/ProctorActivitiesPage'));
const ProctorStudentsPage = lazy(() => import('./pages/ProctorStudentsPage'));
const ProctorCoordinatorsPage = lazy(() => import('./pages/ProctorCoordinatorsPage'));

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
