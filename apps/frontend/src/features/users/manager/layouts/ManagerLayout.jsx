/**
 * ManagerLayout — shell for all Manager pages.
 *
 * To add a new module:
 *   1. Add its route to router/index.jsx
 *   2. Add a nav item to navItems below
 */

import { useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import {
  FileTextOutlined,
  FileAddOutlined,
  CheckSquareOutlined,
  HistoryOutlined,
  TeamOutlined,
  LaptopOutlined,
  SafetyOutlined,
  BookOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import { ROUTES } from '../../../../constants/routes';
import './ManagerLayout.css';

const COLLAPSE_KEY = 'manager-sidebar-collapsed';

const ROUTE_META = {
  [ROUTES.manager.newRequest]:   { titleKey: 'nav.newRequest',    subtitleKey: 'nav.subtitle.newRequest',    Icon: FileAddOutlined },
  [ROUTES.manager.requests]:     { titleKey: 'nav.myRequests',    subtitleKey: 'nav.subtitle.myRequests',    Icon: FileTextOutlined },
  [ROUTES.manager.approvals]:    { titleKey: 'nav.approvals',     subtitleKey: 'nav.subtitle.approvals',     Icon: CheckSquareOutlined },
  [ROUTES.manager.history]:      { titleKey: 'nav.history',       subtitleKey: 'nav.subtitle.history',       Icon: HistoryOutlined },
  [ROUTES.manager.team]:         { titleKey: 'nav.myTeam',        subtitleKey: 'nav.subtitle.myTeam',        Icon: TeamOutlined },
  [ROUTES.manager.workstation]:  { titleKey: 'nav.myWorkstation', subtitleKey: 'nav.subtitle.myWorkstation', Icon: LaptopOutlined },
  [ROUTES.manager.access]:       { titleKey: 'nav.myAccess',      subtitleKey: 'nav.subtitle.myAccess',      Icon: SafetyOutlined },
  [ROUTES.manager.knowledge]:    { titleKey: 'nav.knowledge',     subtitleKey: 'nav.subtitle.knowledge',     Icon: BookOutlined },
  [ROUTES.manager.notifications]:{ titleKey: 'nav.notifications', subtitleKey: 'nav.subtitle.notifications', Icon: BellOutlined },
};

export default function ManagerLayout() {
  const { t, i18n } = useTranslation('common');
  const user = useAuthStore((s) => s.user);

  const navItems = useMemo(() => [
    { key: 'requests',      label: t('nav.myRequests'),    icon: <FileTextOutlined />,    path: ROUTES.manager.requests      },
    { type: 'separator',    key: 'sep1' },
    { key: 'approvals',     label: t('nav.approvals'),     icon: <CheckSquareOutlined />, path: ROUTES.manager.approvals     },
    { key: 'history',       label: t('nav.history'),       icon: <HistoryOutlined />,     path: ROUTES.manager.history       },
    { key: 'team',          label: t('nav.myTeam'),        icon: <TeamOutlined />,        path: ROUTES.manager.team          },
    { type: 'separator',    key: 'sep2' },
    { key: 'workstation',   label: t('nav.myWorkstation'), icon: <LaptopOutlined />,      path: ROUTES.manager.workstation   },
    { key: 'access',        label: t('nav.myAccess'),      icon: <SafetyOutlined />,      path: ROUTES.manager.access        },
    { type: 'separator',    key: 'sep3' },
    { key: 'knowledge',     label: t('nav.knowledge'),     icon: <BookOutlined />,         path: ROUTES.manager.knowledge     },
    { key: 'notifications', label: t('nav.notifications'), icon: <BellOutlined />,         path: ROUTES.manager.notifications },
  ], [i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="manager-layout">
      <AppSidebar
        navItems={navItems}
        user={user}
        storageKey={COLLAPSE_KEY}
      />
      <div className="manager-layout__body">
        <AppTopbar routeMeta={ROUTE_META} />
        <main className="manager-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
