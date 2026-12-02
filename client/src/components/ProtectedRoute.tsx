import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Only lets logged-in users through; everyone else goes to /login */
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F6F2] font-mono text-xs text-zinc-600">
        Loading your workspace…
      </div>
    );
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
