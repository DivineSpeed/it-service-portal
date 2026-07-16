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
import './AdminLayout.css';

const COLLAPSE_KEY = 'admin-sidebar-collapsed';

const ROUTE_META = {
  '/admin/dashboard':        { titleKey: 'nav.dashboard',        subtitleKey: 'nav.subtitle.dashboard',        Icon: DashboardOutlined },
  '/admin/users':            { titleKey: 'nav.users',            subtitleKey: 'nav.subtitle.users',            Icon: TeamOutlined },
  '/admin/my-requests/new':  { titleKey: 'nav.newRequest',       subtitleKey: 'nav.subtitle.newRequest',       Icon: FileAddOutlined },
  '/admin/my-requests':      { titleKey: 'nav.myRequests',       subtitleKey: 'nav.subtitle.myRequests',       Icon: FileTextOutlined },
  '/admin/approvals':        { titleKey: 'nav.approvals',        subtitleKey: 'nav.subtitle.approvals',        Icon: CheckSquareOutlined },
  '/admin/history':          { titleKey: 'nav.history',          subtitleKey: 'nav.subtitle.history',          Icon: HistoryOutlined },
  '/admin/team':             { titleKey: 'nav.myTeam',           subtitleKey: 'nav.subtitle.myTeam',           Icon: UsergroupAddOutlined },
  '/admin/requests':         { titleKey: 'nav.requests',         subtitleKey: 'nav.subtitle.requests',         Icon: FileTextOutlined },
  '/admin/assignment-rules': { titleKey: 'nav.assignmentRules',  subtitleKey: 'nav.subtitle.assignmentRules',  Icon: ApartmentOutlined },
  '/admin/request-catalog':  { titleKey: 'nav.requestCatalog',   subtitleKey: 'nav.subtitle.requestCatalog',   Icon: AppstoreOutlined },
  '/admin/request-catalog/approval-presets': { titleKey: 'nav.approvalPresets', Icon: ApartmentOutlined },
  '/admin/request-catalog/root-template': { titleKey: 'nav.editLetterhead', Icon: AppstoreOutlined },
  '/admin/workstations':     { titleKey: 'nav.workstations',     subtitleKey: 'nav.subtitle.workstations',     Icon: LaptopOutlined },
  '/admin/access':           { titleKey: 'nav.access',           subtitleKey: 'nav.subtitle.access',           Icon: SafetyOutlined },
  '/admin/knowledge':        { titleKey: 'nav.knowledge',        subtitleKey: 'nav.subtitle.knowledge',        Icon: BookOutlined },
  '/admin/notifications':    { titleKey: 'nav.notifications',    subtitleKey: 'nav.subtitle.notifications',    Icon: BellOutlined },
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
        { key: 'dashboard',        label: t('nav.dashboard'),        icon: <DashboardOutlined />,  path: '/admin/dashboard'        },
        { key: 'users',            label: t('nav.users'),            icon: <TeamOutlined />,       path: '/admin/users'            },
        { type: 'separator',       key: 'sep-d0' },
        { key: 'my-requests',      label: t('nav.myRequests'),       icon: <FileTextOutlined />,   path: '/admin/my-requests'      },
        { key: 'approvals',        label: t('nav.approvals'),        icon: <CheckSquareOutlined />, path: '/admin/approvals'        },
        { key: 'history',          label: t('nav.history'),          icon: <HistoryOutlined />,    path: '/admin/history'          },
        { key: 'team',             label: t('nav.myTeam'),           icon: <UsergroupAddOutlined />, path: '/admin/team'            },
        { type: 'separator',       key: 'sep-d1' },
        { key: 'requests',         label: t('nav.requests'),         icon: <FileTextOutlined />,   path: '/admin/requests'         },
        { key: 'assignment-rules', label: t('nav.assignmentRules'),  icon: <ApartmentOutlined />,  path: '/admin/assignment-rules' },
        { key: 'request-catalog',  label: t('nav.requestCatalog'),   icon: <AppstoreOutlined />,   path: '/admin/request-catalog'  },
        { type: 'separator',       key: 'sep-d2' },
        { key: 'workstations', label: t('nav.workstations'), icon: <LaptopOutlined />,    path: '/admin/workstations' },
        { key: 'access',       label: t('nav.access'),       icon: <SafetyOutlined />,    path: '/admin/access'       },
        { key: 'knowledge',    label: t('nav.knowledge'),    icon: <BookOutlined />,      path: '/admin/knowledge'    },
        { type: 'separator',       key: 'sep-d3' },
        { key: 'notifications',    label: t('nav.notifications'),    icon: <BellOutlined />,       path: '/admin/notifications'    },
      ];
    }

    const items = [
      { key: 'dashboard',    label: t('nav.dashboard'),    icon: <DashboardOutlined />, path: '/admin/dashboard'    },
      { key: 'users',        label: t('nav.users'),        icon: <TeamOutlined />,      path: '/admin/users'        },
      { type: 'separator',   key: 'sep0' },
      { key: 'my-requests',  label: t('nav.myRequests'),   icon: <FileTextOutlined />,  path: '/admin/my-requests'  },
    ];

    if (hasReports) {
      items.push(
        { key: 'approvals', label: t('nav.approvals'), icon: <CheckSquareOutlined />,   path: '/admin/approvals' },
        { key: 'history',   label: t('nav.history'),   icon: <HistoryOutlined />,       path: '/admin/history'   },
        { key: 'team',      label: t('nav.myTeam'),    icon: <UsergroupAddOutlined />,  path: '/admin/team'      },
      );
    }

    items.push(
      { type: 'separator',   key: 'sep1' },
      { key: 'requests',     label: t('nav.requests'),     icon: <FileTextOutlined />,  path: '/admin/requests'     },
      { key: 'workstations', label: t('nav.workstations'), icon: <LaptopOutlined />,    path: '/admin/workstations' },
      { key: 'access',       label: t('nav.access'),       icon: <SafetyOutlined />,    path: '/admin/access'       },
      { type: 'separator',   key: 'sep2' },
      { key: 'knowledge',    label: t('nav.knowledge'),    icon: <BookOutlined />,      path: '/admin/knowledge'    },
      { key: 'notifications',label: t('nav.notifications'),icon: <BellOutlined />,      path: '/admin/notifications'},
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
