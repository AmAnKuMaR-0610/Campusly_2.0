import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export default function RoleRoute({ allowed }: { allowed: UserRole[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowed.includes(user.role)) {
    return <Navigate to={user.role === 'PROCTOR' ? '/dashboard/proctor' : '/dashboard'} replace />;
  }
  return <Outlet />;
}
