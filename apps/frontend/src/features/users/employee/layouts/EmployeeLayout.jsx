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
  FileTextOutlined,
  FileAddOutlined,
  LaptopOutlined,
  SafetyOutlined,
  BookOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import './EmployeeLayout.css';

const COLLAPSE_KEY = 'employee-sidebar-collapsed';

const ROUTE_META = {
  '/employee/requests/new': { titleKey: 'nav.newRequest',    subtitleKey: 'nav.subtitle.newRequest',    Icon: FileAddOutlined },
  '/employee/requests':     { titleKey: 'nav.myRequests',    subtitleKey: 'nav.subtitle.myRequests',    Icon: FileTextOutlined },
  '/employee/workstation':  { titleKey: 'nav.myWorkstation', subtitleKey: 'nav.subtitle.myWorkstation', Icon: LaptopOutlined },
  '/employee/access':       { titleKey: 'nav.myAccess',      subtitleKey: 'nav.subtitle.myAccess',      Icon: SafetyOutlined },
  '/employee/knowledge':    { titleKey: 'nav.knowledge',     subtitleKey: 'nav.subtitle.knowledge',     Icon: BookOutlined },
  '/employee/notifications':{ titleKey: 'nav.notifications', subtitleKey: 'nav.subtitle.notifications', Icon: BellOutlined },
};

export default function EmployeeLayout() {
  const { t, i18n } = useTranslation('common');
  const user = useAuthStore((s) => s.user);

  const navItems = useMemo(() => [
    { key: 'requests',      label: t('nav.myRequests'),    icon: <FileTextOutlined />, path: '/employee/requests'      },
    { type: 'separator',    key: 'sep1' },
    { key: 'workstation',   label: t('nav.myWorkstation'), icon: <LaptopOutlined />,   path: '/employee/workstation'   },
    { key: 'access',        label: t('nav.myAccess'),      icon: <SafetyOutlined />,   path: '/employee/access'        },
    { type: 'separator',    key: 'sep2' },
    { key: 'knowledge',     label: t('nav.knowledge'),     icon: <BookOutlined />,     path: '/employee/knowledge'     },
    { key: 'notifications', label: t('nav.notifications'), icon: <BellOutlined />,     path: '/employee/notifications' },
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
