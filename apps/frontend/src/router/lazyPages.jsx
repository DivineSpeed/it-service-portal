import { lazy } from 'react';

// ─── Lazy-loaded shells & pages (code-split per role / feature) ───────────────

export const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
export const NotFoundPage  = lazy(() => import('../pages/NotFoundPage'));
export const ForbiddenPage = lazy(() => import('../pages/ForbiddenPage'));
export const ComingSoonPage = lazy(() => import('../components/ComingSoonPage/ComingSoonPage'));
export const EmployeeLayout = lazy(() => import('../features/users/employee/layouts/EmployeeLayout'));
export const ManagerLayout = lazy(() => import('../features/users/manager/layouts/ManagerLayout'));
export const AdminLayout = lazy(() => import('../features/users/admin/layouts/AdminLayout'));
export const DashboardPage     = lazy(() => import('../features/users/admin/pages/DashboardPage'));
export const UsersPage         = lazy(() => import('../features/users/admin/pages/UsersPage'));
export const MyRequestsPage    = lazy(() => import('../features/requests/employee/pages/MyRequestsPage'));
export const NewRequestPage    = lazy(() => import('../features/requests/employee/pages/NewRequestPage'));
export const PendingApprovalsPage = lazy(() => import('../features/requests/shared/pages/PendingApprovalsPage'));
export const ApprovalHistoryPage = lazy(() => import('../features/requests/shared/pages/ApprovalHistoryPage'));
export const RequestsQueuePage    = lazy(() => import('../features/requests/admin/queue/pages/RequestsQueuePage'));
export const AssignmentRulesPage = lazy(() => import('../features/requests/admin/assignment-rules/pages/AssignmentRulesPage'));
export const RequestCatalogCategoriesPage = lazy(() => import('../features/requests/admin/catalog/pages/RequestCatalogCategoriesPage'));
export const RequestCatalogCategoryPage = lazy(() => import('../features/requests/admin/catalog/pages/RequestCatalogCategoryPage'));
export const RequestTypeEditorPage = lazy(() => import('../features/requests/admin/catalog/pages/RequestTypeEditorPage'));
export const ApprovalPresetsPage = lazy(() => import('../features/requests/admin/catalog/pages/ApprovalPresetsPage'));
export const RootTemplateEditorPage = lazy(() => import('../features/requests/admin/catalog/pages/RootTemplateEditorPage'));
