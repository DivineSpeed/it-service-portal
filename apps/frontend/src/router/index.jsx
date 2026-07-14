import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { ROLES, ROLE_HOME_ROUTES } from '../constants/roles';
import PageLoader from '../components/PageLoader/PageLoader';
import { NotFoundPage, ForbiddenPage } from '../pages/ErrorPages';
import AuthenticatedShell from '../layouts/AuthenticatedShell';

import LoginPage from '../features/auth/pages/LoginPage';
import ChatPage from '../chatbot/ChatPage';
import ComingSoonPage from '../components/ComingSoonPage/ComingSoonPage';

// ─── Lazy-loaded shells & pages (code-split per role / feature) ───────────────

const EmployeeLayout = lazy(() => import('../features/users/employee/layouts/EmployeeLayout'));
const ManagerLayout = lazy(() => import('../features/users/manager/layouts/ManagerLayout'));
const AdminLayout = lazy(() => import('../features/users/admin/layouts/AdminLayout'));
const DashboardPage     = lazy(() => import('../features/users/admin/pages/DashboardPage'));
const UsersPage         = lazy(() => import('../features/users/admin/pages/UsersPage'));
const MyRequestsPage    = lazy(() => import('../features/requests/employee/pages/MyRequestsPage'));
const NewRequestPage    = lazy(() => import('../features/requests/employee/pages/NewRequestPage'));
const PendingApprovalsPage = lazy(() => import('../features/requests/shared/PendingApprovalsPage'));
const ApprovalHistoryPage = lazy(() => import('../features/requests/shared/ApprovalHistoryPage'));
const RequestsQueuePage    = lazy(() => import('../features/requests/admin/pages/RequestsQueuePage'));
const AssignmentRulesPage = lazy(() => import('../features/requests/admin/pages/AssignmentRulesPage'));
const RequestCatalogCategoriesPage = lazy(() => import('../features/requests/admin/pages/RequestCatalogCategoriesPage'));
const RequestCatalogCategoryPage = lazy(() => import('../features/requests/admin/pages/RequestCatalogCategoryPage'));
const RequestTypeEditorPage = lazy(() => import('../features/requests/admin/pages/RequestTypeEditorPage'));
const ApprovalPresetsPage = lazy(() => import('../features/requests/admin/pages/ApprovalPresetsPage'));
const RootTemplateEditorPage = lazy(() => import('../features/requests/admin/pages/RootTemplateEditorPage'));

function Lazy({ children }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

// ─── Guards ──────────────────────────────────────────────────────────────────

function RequireAuth({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RequireRole({ role, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/403" replace />;
  return children;
}

function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const home = ROLE_HOME_ROUTES[user?.role];
  return <Navigate to={home ?? '/login'} replace />;
}

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/403', element: <ForbiddenPage /> },

  // ─── Tous les écrans connectés partagent le bouton chatbot flottant ───
  {
    element: (
      <RequireAuth>
        <AuthenticatedShell />
      </RequireAuth>
    ),
    children: [
  { path: 'chatbot', element: <ChatPage /> },

  {
    path: 'employee',
    element: (
      <RequireRole role={ROLES.EMPLOYEE}>
        <Lazy><EmployeeLayout /></Lazy>
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="requests" replace /> },
      { path: 'requests', element: <Lazy><MyRequestsPage /></Lazy> },
      { path: 'requests/new', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests/new/:categoryId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests/new/:categoryId/:typeId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'knowledge', element: <ComingSoonPage titleKey="nav.knowledge" /> },
      { path: 'notifications', element: <ComingSoonPage titleKey="nav.notifications" /> },
    ],
  },
  {
    path: 'manager',
    element: (
      <RequireRole role={ROLES.MANAGER}>
        <Lazy><ManagerLayout /></Lazy>
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="approvals" replace /> },
      { path: 'requests', element: <Lazy><MyRequestsPage /></Lazy> },
      { path: 'requests/new', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests/new/:categoryId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests/new/:categoryId/:typeId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'approvals', element: <Lazy><PendingApprovalsPage /></Lazy> },
      { path: 'history', element: <Lazy><ApprovalHistoryPage /></Lazy> },
      { path: 'team', element: <ComingSoonPage titleKey="nav.myTeam" /> },
      { path: 'knowledge', element: <ComingSoonPage titleKey="nav.knowledge" /> },
      { path: 'notifications', element: <ComingSoonPage titleKey="nav.notifications" /> },
    ],
  },
  {
    path: 'admin',
    element: (
      <RequireRole role={ROLES.IT_ADMINISTRATOR}>
        <Lazy><AdminLayout /></Lazy>
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <Lazy><DashboardPage /></Lazy> },
      { path: 'users', element: <Lazy><UsersPage /></Lazy> },
      { path: 'approvals', element: <Lazy><PendingApprovalsPage /></Lazy> },
      { path: 'history', element: <Lazy><ApprovalHistoryPage /></Lazy> },
      { path: 'my-requests', element: <Lazy><MyRequestsPage /></Lazy> },
      { path: 'my-requests/new', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'my-requests/new/:categoryId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'my-requests/new/:categoryId/:typeId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests', element: <Lazy><RequestsQueuePage /></Lazy> },
      { path: 'assignment-rules', element: <Lazy><AssignmentRulesPage /></Lazy> },
      { path: 'request-catalog', element: <Lazy><RequestCatalogCategoriesPage /></Lazy> },
      { path: 'request-catalog/approval-presets', element: <Lazy><ApprovalPresetsPage /></Lazy> },
      { path: 'request-catalog/root-template', element: <Lazy><RootTemplateEditorPage /></Lazy> },
      { path: 'request-catalog/:categoryId', element: <Lazy><RequestCatalogCategoryPage /></Lazy> },
      { path: 'request-catalog/:categoryId/types/new', element: <Lazy><RequestTypeEditorPage /></Lazy> },
      { path: 'request-catalog/:categoryId/types/:typeId', element: <Lazy><RequestTypeEditorPage readOnly /></Lazy> },
      { path: 'request-catalog/:categoryId/types/:typeId/edit', element: <Lazy><RequestTypeEditorPage /></Lazy> },
      { path: 'workstations', element: <ComingSoonPage titleKey="nav.workstations" /> },
      { path: 'access', element: <ComingSoonPage titleKey="nav.access" /> },
      { path: 'knowledge', element: <ComingSoonPage titleKey="nav.knowledge" /> },
      { path: 'notifications', element: <ComingSoonPage titleKey="nav.notifications" /> },
    ],
  },
],
  },

  { path: '*', element: <NotFoundPage /> },
]);

export default router;
