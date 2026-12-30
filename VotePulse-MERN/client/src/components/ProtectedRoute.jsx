import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50"><div className="flex items-center gap-3 text-sm font-medium text-slate-600"><span className="size-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-700" />Checking your session…</div></main>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
