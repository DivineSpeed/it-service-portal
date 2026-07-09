/**
 * EmployeeLayout — shell for all Employee pages.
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
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import './EmployeeLayout.css';

const COLLAPSE_KEY = 'employee-sidebar-collapsed';

const ROUTE_META = {
  '/employee/dashboard':    { titleKey: 'nav.dashboard',   subtitleKey: 'nav.subtitle.dashboard',   Icon: DashboardOutlined },
  '/employee/requests/new': { titleKey: 'nav.newRequest',  subtitleKey: 'nav.subtitle.newRequest',  Icon: FileAddOutlined },
  '/employee/requests':     { titleKey: 'nav.myRequests',  subtitleKey: 'nav.subtitle.myRequests',  Icon: FileTextOutlined },
};

export default function EmployeeLayout() {
  const { t, i18n } = useTranslation('common');
  const user = useAuthStore((s) => s.user);

  const navItems = useMemo(() => [
    { key: 'dashboard', label: t('nav.dashboard'),   icon: <DashboardOutlined />, path: '/employee/dashboard' },
    { key: 'requests',  label: t('nav.myRequests'),  icon: <FileTextOutlined />,  path: '/employee/requests'  },
  ], [i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="employee-layout">
      <AppSidebar
        navItems={navItems}
        user={user}
        storageKey={COLLAPSE_KEY}
      />
      <div className="employee-layout__body">
        <AppTopbar routeMeta={ROUTE_META} />
        <main className="employee-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
