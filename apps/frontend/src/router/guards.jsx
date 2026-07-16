import { Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { hasRole, resolveHomeRoute } from '../constants/roles';
import PageLoader from '../components/PageLoader/PageLoader';

export function Lazy({ children }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function RequireAuth({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export function RequireRole({ role, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!hasRole(user.role, role)) return <Navigate to="/403" replace />;
  return children;
}

export function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const home = resolveHomeRoute(user?.role);
  return <Navigate to={home ?? '/login'} replace />;
}
