import { createBrowserRouter, Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { ROLES, ROLE_HOME_ROUTES } from '../constants/roles';

import LoginPage from '../features/auth/pages/LoginPage';

import EmployeeLayout   from '../features/users/employee/layouts/EmployeeLayout';
import ManagerLayout    from '../features/users/manager/layouts/ManagerLayout';
import AdminLayout      from '../features/users/admin/layouts/AdminLayout';

import DashboardPage from '../features/users/admin/pages/DashboardPage';
import UsersPage     from '../features/users/admin/pages/UsersPage';
import EmployeeDashboard from '../features/users/employee/pages/EmployeeDashboard';
import ManagerDashboard  from '../features/users/manager/pages/ManagerDashboard';

import { NotFoundPage, ForbiddenPage } from '../pages/ErrorPages';

// ─── Guards ──────────────────────────────────────────────────────────────────

function RequireAuth({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RequireRole({ role, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  // Wrong role → 403, not login (user IS authenticated, just unauthorised)
  if (user.role !== role) return <Navigate to="/403" replace />;
  return children;
}

// ─── Root redirect ────────────────────────────────────────────────────────────
function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const home = ROLE_HOME_ROUTES[user?.role];
  return <Navigate to={home ?? '/login'} replace />;
}

// ─── Router ──────────────────────────────────────────────────────────────────
const router = createBrowserRouter([
  { path: '/',      element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/403',   element: <ForbiddenPage /> },
  { path: '*',      element: <NotFoundPage /> },

  {
    path: '/employee',
    element: (
      <RequireAuth>
        <RequireRole role="EMPLOYEE">
          <EmployeeLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <EmployeeDashboard /> },
    ],
  },
  {
    path: '/manager',
    element: (
      <RequireAuth>
        <RequireRole role="MANAGER">
          <ManagerLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <ManagerDashboard /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireAuth>
        <RequireRole role="IT_ADMINISTRATOR">
          <AdminLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true,              element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard',        element: <DashboardPage /> },
      { path: 'users',            element: <UsersPage /> },
      { path: 'requests',         element: <DashboardPage /> },
      { path: 'workstations',     element: <DashboardPage /> },
      { path: 'access',           element: <DashboardPage /> },
      { path: 'knowledge',        element: <DashboardPage /> },
      { path: 'notifications',    element: <DashboardPage /> },
      { path: 'settings',         element: <DashboardPage /> },
    ],
  },
]);

export default router;
