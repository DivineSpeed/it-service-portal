import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROLES } from '../constants/roles';
import { NotFoundPage, ForbiddenPage } from '../pages/ErrorPages';
import AuthenticatedShell from '../layouts/AuthenticatedShell';
import { Lazy, RequireAuth, RequireRole, RootRedirect } from './guards';
import {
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

import LoginPage from '../features/auth/pages/LoginPage';
import ChatPage from '../chatbot/ChatPage';
import ComingSoonPage from '../components/ComingSoonPage/ComingSoonPage';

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
      { path: 'workstation', element: <ComingSoonPage titleKey="nav.myWorkstation" /> },
      { path: 'access', element: <ComingSoonPage titleKey="nav.myAccess" /> },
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
      { path: 'workstation', element: <ComingSoonPage titleKey="nav.myWorkstation" /> },
      { path: 'access', element: <ComingSoonPage titleKey="nav.myAccess" /> },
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
      { path: 'team', element: <ComingSoonPage titleKey="nav.myTeam" /> },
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
