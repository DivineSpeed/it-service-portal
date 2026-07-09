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
  DashboardOutlined,
  FileTextOutlined,
  FileAddOutlined,
  CheckSquareOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import './ManagerLayout.css';

const COLLAPSE_KEY = 'manager-sidebar-collapsed';

const ROUTE_META = {
  '/manager/dashboard':    { titleKey: 'nav.dashboard',   subtitleKey: 'nav.subtitle.dashboard',   Icon: DashboardOutlined },
  '/manager/requests/new': { titleKey: 'nav.newRequest',  subtitleKey: 'nav.subtitle.newRequest',  Icon: FileAddOutlined },
  '/manager/requests':     { titleKey: 'nav.myRequests',  subtitleKey: 'nav.subtitle.myRequests',  Icon: FileTextOutlined },
  '/manager/approvals':    { titleKey: 'nav.approvals',   subtitleKey: 'nav.subtitle.approvals',   Icon: CheckSquareOutlined },
};

export default function ManagerLayout() {
  const { t, i18n } = useTranslation('common');
  const user = useAuthStore((s) => s.user);

  const navItems = useMemo(() => [
    { key: 'dashboard',  label: t('nav.dashboard'),   icon: <DashboardOutlined />,   path: '/manager/dashboard' },
    { key: 'requests',   label: t('nav.myRequests'),  icon: <FileTextOutlined />,    path: '/manager/requests'  },
    { type: 'separator', key: 'sep1' },
    { key: 'approvals',  label: t('nav.approvals'),   icon: <CheckSquareOutlined />, path: '/manager/approvals' },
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
