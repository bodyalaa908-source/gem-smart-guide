import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, isStaff } from '../context/AuthContext';
import { Loading } from './StateBlock';

export default function ProtectedRoute({ children, staff = false, admin = false }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  if ((staff && !isStaff(user)) || (admin && user.role !== 'super_admin')) return <Navigate to="/" replace />;
  return children;
}
