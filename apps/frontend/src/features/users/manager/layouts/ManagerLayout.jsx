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
import './ManagerLayout.css';

const COLLAPSE_KEY = 'manager-sidebar-collapsed';

const ROUTE_META = {
  '/manager/requests/new': { titleKey: 'nav.newRequest',    subtitleKey: 'nav.subtitle.newRequest',    Icon: FileAddOutlined },
  '/manager/requests':     { titleKey: 'nav.myRequests',    subtitleKey: 'nav.subtitle.myRequests',    Icon: FileTextOutlined },
  '/manager/approvals':    { titleKey: 'nav.approvals',     subtitleKey: 'nav.subtitle.approvals',     Icon: CheckSquareOutlined },
  '/manager/history':      { titleKey: 'nav.history',       subtitleKey: 'nav.subtitle.history',       Icon: HistoryOutlined },
  '/manager/team':         { titleKey: 'nav.myTeam',        subtitleKey: 'nav.subtitle.myTeam',        Icon: TeamOutlined },
  '/manager/workstation':  { titleKey: 'nav.myWorkstation', subtitleKey: 'nav.subtitle.myWorkstation', Icon: LaptopOutlined },
  '/manager/access':       { titleKey: 'nav.myAccess',      subtitleKey: 'nav.subtitle.myAccess',      Icon: SafetyOutlined },
  '/manager/knowledge':    { titleKey: 'nav.knowledge',     subtitleKey: 'nav.subtitle.knowledge',     Icon: BookOutlined },
  '/manager/notifications':{ titleKey: 'nav.notifications', subtitleKey: 'nav.subtitle.notifications', Icon: BellOutlined },
};

export default function ManagerLayout() {
  const { t, i18n } = useTranslation('common');
  const user = useAuthStore((s) => s.user);

  const navItems = useMemo(() => [
    { key: 'requests',      label: t('nav.myRequests'),    icon: <FileTextOutlined />,    path: '/manager/requests'      },
    { type: 'separator',    key: 'sep1' },
    { key: 'approvals',     label: t('nav.approvals'),     icon: <CheckSquareOutlined />, path: '/manager/approvals'     },
    { key: 'history',       label: t('nav.history'),       icon: <HistoryOutlined />,     path: '/manager/history'      },
    { key: 'team',          label: t('nav.myTeam'),        icon: <TeamOutlined />,        path: '/manager/team'         },
    { type: 'separator',    key: 'sep2' },
    { key: 'workstation',   label: t('nav.myWorkstation'), icon: <LaptopOutlined />,      path: '/manager/workstation'   },
    { key: 'access',        label: t('nav.myAccess'),      icon: <SafetyOutlined />,      path: '/manager/access'        },
    { type: 'separator',    key: 'sep3' },
    { key: 'knowledge',     label: t('nav.knowledge'),     icon: <BookOutlined />,         path: '/manager/knowledge'     },
    { key: 'notifications', label: t('nav.notifications'), icon: <BellOutlined />,         path: '/manager/notifications' },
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
