/**
 * AdminLayout — shell for all IT Administrator pages.
 *
 * To add a new module:
 *   1. Add its route to router/index.jsx
 *   2. Add a nav item to navItems below
 */

import { useMemo }     from 'react';
import { Outlet }      from 'react-router-dom';
import {
  DashboardOutlined,
  TeamOutlined,
  FileTextOutlined,
  FileAddOutlined,
  CheckSquareOutlined,
  HistoryOutlined,
  BookOutlined,
  BellOutlined,
  LaptopOutlined,
  SafetyOutlined,
  ApartmentOutlined,
  AppstoreOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import { isAdminManager as checkIsAdminManager } from '../../../../constants/roles';
import { ROUTES } from '../../../../constants/routes';
import './AdminLayout.css';

const COLLAPSE_KEY = 'admin-sidebar-collapsed';

const ROUTE_META = {
  [ROUTES.admin.dashboard]:        { titleKey: 'nav.dashboard',        subtitleKey: 'nav.subtitle.dashboard',        Icon: DashboardOutlined },
  [ROUTES.admin.users]:            { titleKey: 'nav.users',            subtitleKey: 'nav.subtitle.users',            Icon: TeamOutlined },
  [ROUTES.admin.newMyRequest]:     { titleKey: 'nav.newRequest',       subtitleKey: 'nav.subtitle.newRequest',       Icon: FileAddOutlined },
  [ROUTES.admin.myRequests]:       { titleKey: 'nav.myRequests',       subtitleKey: 'nav.subtitle.myRequests',       Icon: FileTextOutlined },
  [ROUTES.admin.approvals]:        { titleKey: 'nav.approvals',        subtitleKey: 'nav.subtitle.approvals',        Icon: CheckSquareOutlined },
  [ROUTES.admin.history]:          { titleKey: 'nav.history',          subtitleKey: 'nav.subtitle.history',          Icon: HistoryOutlined },
  [ROUTES.admin.team]:             { titleKey: 'nav.myTeam',           subtitleKey: 'nav.subtitle.myTeam',           Icon: UsergroupAddOutlined },
  [ROUTES.admin.requestsQueue]:    { titleKey: 'nav.requests',         subtitleKey: 'nav.subtitle.requests',         Icon: FileTextOutlined },
  [ROUTES.admin.assignmentRules]:  { titleKey: 'nav.assignmentRules',  subtitleKey: 'nav.subtitle.assignmentRules',  Icon: ApartmentOutlined },
  [ROUTES.admin.requestCatalog.root]: { titleKey: 'nav.requestCatalog', subtitleKey: 'nav.subtitle.requestCatalog', Icon: AppstoreOutlined },
  [ROUTES.admin.requestCatalog.approvalPresets]: { titleKey: 'nav.approvalPresets', Icon: ApartmentOutlined },
  [ROUTES.admin.requestCatalog.rootTemplate]: { titleKey: 'nav.editLetterhead', Icon: AppstoreOutlined },
  [ROUTES.admin.workstations]:     { titleKey: 'nav.workstations',     subtitleKey: 'nav.subtitle.workstations',     Icon: LaptopOutlined },
  [ROUTES.admin.access]:           { titleKey: 'nav.access',           subtitleKey: 'nav.subtitle.access',           Icon: SafetyOutlined },
  [ROUTES.admin.knowledge]:        { titleKey: 'nav.knowledge',        subtitleKey: 'nav.subtitle.knowledge',        Icon: BookOutlined },
  [ROUTES.admin.notifications]:    { titleKey: 'nav.notifications',    subtitleKey: 'nav.subtitle.notifications',    Icon: BellOutlined },
};

export default function AdminLayout() {
  const { t, i18n } = useTranslation('common');
  const user  = useAuthStore((s) => s.user);

  const isAdminManager = checkIsAdminManager(user?.role);
  // Independent of role/isAdminManager — gates Approvals/History/My Team
  // visibility for a regular (non-AdminManager) IT admin who's been assigned
  // as someone's manager without any role change (8N/N3).
  const hasReports = (user?._count?.subordinates ?? 0) > 0;

  const navItems = useMemo(() => {
    if (isAdminManager) {
      return [
        { key: 'dashboard',        label: t('nav.dashboard'),        icon: <DashboardOutlined />,  path: ROUTES.admin.dashboard        },
        { key: 'users',            label: t('nav.users'),            icon: <TeamOutlined />,       path: ROUTES.admin.users            },
        { type: 'separator',       key: 'sep-d0' },
        { key: 'my-requests',      label: t('nav.myRequests'),       icon: <FileTextOutlined />,   path: ROUTES.admin.myRequests       },
        { key: 'approvals',        label: t('nav.approvals'),        icon: <CheckSquareOutlined />, path: ROUTES.admin.approvals        },
        { key: 'history',          label: t('nav.history'),          icon: <HistoryOutlined />,    path: ROUTES.admin.history          },
        { key: 'team',             label: t('nav.myTeam'),           icon: <UsergroupAddOutlined />, path: ROUTES.admin.team            },
        { type: 'separator',       key: 'sep-d1' },
        { key: 'requests',         label: t('nav.requests'),         icon: <FileTextOutlined />,   path: ROUTES.admin.requestsQueue    },
        { key: 'assignment-rules', label: t('nav.assignmentRules'),  icon: <ApartmentOutlined />,  path: ROUTES.admin.assignmentRules  },
        { key: 'request-catalog',  label: t('nav.requestCatalog'),   icon: <AppstoreOutlined />,   path: ROUTES.admin.requestCatalog.root },
        { type: 'separator',       key: 'sep-d2' },
        { key: 'workstations', label: t('nav.workstations'), icon: <LaptopOutlined />,    path: ROUTES.admin.workstations },
        { key: 'access',       label: t('nav.access'),       icon: <SafetyOutlined />,    path: ROUTES.admin.access       },
        { key: 'knowledge',    label: t('nav.knowledge'),    icon: <BookOutlined />,      path: ROUTES.admin.knowledge    },
        { type: 'separator',       key: 'sep-d3' },
        { key: 'notifications',    label: t('nav.notifications'),    icon: <BellOutlined />,       path: ROUTES.admin.notifications    },
      ];
    }

    const items = [
      { key: 'dashboard',    label: t('nav.dashboard'),    icon: <DashboardOutlined />, path: ROUTES.admin.dashboard    },
      { key: 'users',        label: t('nav.users'),        icon: <TeamOutlined />,      path: ROUTES.admin.users        },
      { type: 'separator',   key: 'sep0' },
      { key: 'my-requests',  label: t('nav.myRequests'),   icon: <FileTextOutlined />,  path: ROUTES.admin.myRequests   },
    ];

    if (hasReports) {
      items.push(
        { key: 'approvals', label: t('nav.approvals'), icon: <CheckSquareOutlined />,   path: ROUTES.admin.approvals },
        { key: 'history',   label: t('nav.history'),   icon: <HistoryOutlined />,       path: ROUTES.admin.history   },
        { key: 'team',      label: t('nav.myTeam'),    icon: <UsergroupAddOutlined />,  path: ROUTES.admin.team      },
      );
    }

    items.push(
      { type: 'separator',   key: 'sep1' },
      { key: 'requests',     label: t('nav.requests'),     icon: <FileTextOutlined />,  path: ROUTES.admin.requestsQueue },
      { key: 'workstations', label: t('nav.workstations'), icon: <LaptopOutlined />,    path: ROUTES.admin.workstations  },
      { key: 'access',       label: t('nav.access'),       icon: <SafetyOutlined />,    path: ROUTES.admin.access        },
      { type: 'separator',   key: 'sep2' },
      { key: 'knowledge',    label: t('nav.knowledge'),    icon: <BookOutlined />,      path: ROUTES.admin.knowledge     },
      { key: 'notifications',label: t('nav.notifications'),icon: <BellOutlined />,      path: ROUTES.admin.notifications },
    );

    return items;
  }, [i18n.language, isAdminManager, hasReports]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="admin-layout">
      <AppSidebar
        navItems={navItems}
        user={user}
        storageKey={COLLAPSE_KEY}
      />
      <div className="admin-layout__body">
        <AppTopbar routeMeta={ROUTE_META} />
        <main className="admin-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
