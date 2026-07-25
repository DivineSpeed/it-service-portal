import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { ROLES } from '../constants/roles';
import { Lazy, RequireAuth, RequireRole, RequireAdminManager, RootRedirect } from './guards';
import {
  LoginPage,
  NotFoundPage,
  ForbiddenPage,
  ComingSoonPage,
  EmployeeLayout,
  ManagerLayout,
  AdminLayout,
  DashboardPage,
  UsersPage,
  MyRequestsPage,
  NewRequestPage,
  PendingApprovalsPage,
  ApprovalHistoryPage,
  RequestsQueuePage,
  AssignmentRulesPage,
  RequestCatalogCategoriesPage,
  RequestCatalogCategoryPage,
  RequestTypeEditorPage,
  ApprovalPresetsPage,
  RootTemplateEditorPage,
} from './lazyPages';

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <Lazy><LoginPage /></Lazy> },
  { path: '/403', element: <Lazy><ForbiddenPage /></Lazy> },

  {
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    children: [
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
      { path: 'workstation', element: <Lazy><ComingSoonPage titleKey="nav.myWorkstation" /></Lazy> },
      { path: 'access', element: <Lazy><ComingSoonPage titleKey="nav.myAccess" /></Lazy> },
      { path: 'knowledge', element: <Lazy><ComingSoonPage titleKey="nav.knowledge" /></Lazy> },
      { path: 'notifications', element: <Lazy><ComingSoonPage titleKey="nav.notifications" /></Lazy> },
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
      { path: 'team', element: <Lazy><ComingSoonPage titleKey="nav.myTeam" /></Lazy> },
      { path: 'workstation', element: <Lazy><ComingSoonPage titleKey="nav.myWorkstation" /></Lazy> },
      { path: 'access', element: <Lazy><ComingSoonPage titleKey="nav.myAccess" /></Lazy> },
      { path: 'knowledge', element: <Lazy><ComingSoonPage titleKey="nav.knowledge" /></Lazy> },
      { path: 'notifications', element: <Lazy><ComingSoonPage titleKey="nav.notifications" /></Lazy> },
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
      { path: 'team', element: <Lazy><ComingSoonPage titleKey="nav.myTeam" /></Lazy> },
      { path: 'my-requests', element: <Lazy><MyRequestsPage /></Lazy> },
      { path: 'my-requests/new', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'my-requests/new/:categoryId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'my-requests/new/:categoryId/:typeId', element: <Lazy><NewRequestPage /></Lazy> },
      { path: 'requests', element: <Lazy><RequestsQueuePage /></Lazy> },
      {
        // Catalog/routing management — AdminManager (dual IT_ADMINISTRATOR +
        // MANAGER) only, one gate for the whole section instead of every
        // page re-checking isAdminManager itself.
        element: (
          <RequireAdminManager>
            <Outlet />
          </RequireAdminManager>
        ),
        children: [
          { path: 'assignment-rules', element: <Lazy><AssignmentRulesPage /></Lazy> },
          { path: 'request-catalog', element: <Lazy><RequestCatalogCategoriesPage /></Lazy> },
          { path: 'request-catalog/approval-presets', element: <Lazy><ApprovalPresetsPage /></Lazy> },
          { path: 'request-catalog/root-template', element: <Lazy><RootTemplateEditorPage /></Lazy> },
          { path: 'request-catalog/:categoryId', element: <Lazy><RequestCatalogCategoryPage /></Lazy> },
          { path: 'request-catalog/:categoryId/types/new', element: <Lazy><RequestTypeEditorPage /></Lazy> },
          { path: 'request-catalog/:categoryId/types/:typeId', element: <Lazy><RequestTypeEditorPage readOnly /></Lazy> },
          { path: 'request-catalog/:categoryId/types/:typeId/edit', element: <Lazy><RequestTypeEditorPage /></Lazy> },
        ],
      },
      { path: 'workstations', element: <Lazy><ComingSoonPage titleKey="nav.workstations" /></Lazy> },
      { path: 'access', element: <Lazy><ComingSoonPage titleKey="nav.access" /></Lazy> },
      { path: 'knowledge', element: <Lazy><ComingSoonPage titleKey="nav.knowledge" /></Lazy> },
      { path: 'notifications', element: <Lazy><ComingSoonPage titleKey="nav.notifications" /></Lazy> },
    ],
  },
],
  },

  { path: '*', element: <Lazy><NotFoundPage /></Lazy> },
]);

export default router;
