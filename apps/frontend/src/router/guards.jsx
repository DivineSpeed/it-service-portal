import { Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { hasRole, isAdminManager, resolveHomeRoute } from '../constants/roles';
import { ROUTES } from '../constants/routes';
import PageLoader from '../components/PageLoader/PageLoader';

export function Lazy({ children }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function RequireAuth({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to={ROUTES.login} replace />;
}

export function RequireRole({ role, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (!hasRole(user.role, role)) return <Navigate to={ROUTES.forbidden} replace />;
  return children;
}

/**
 * Gates the dual-role AdminManager combo (routing/catalog management) —
 * nests inside a `RequireRole role={ROLES.IT_ADMINISTRATOR}` branch, so a
 * user reaching here already holds IT_ADMINISTRATOR; sent back to their own
 * home (not /403) if they're missing the MANAGER half, since they're still
 * a legitimate admin, just not one with catalog/routing access.
 */
export function RequireAdminManager({ children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (!isAdminManager(user.role)) return <Navigate to={resolveHomeRoute(user.role) ?? ROUTES.forbidden} replace />;
  return children;
}

export function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace />;
  const home = resolveHomeRoute(user?.role);
  return <Navigate to={home ?? ROUTES.login} replace />;
}
