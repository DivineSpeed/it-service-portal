/**
 * AdminLayout — shell for all IT Administrator pages.
 *
 * To add a new module:
 *   1. Add its route to router/index.jsx
 *   2. Add a nav item to navItems below
 */

import { useState }    from 'react';
import { Outlet }      from 'react-router-dom';
import {
  DashboardOutlined,
  TeamOutlined,
  FileTextOutlined,
  BookOutlined,
  BellOutlined,
  LaptopOutlined,
  SafetyOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import AppSidebar   from '../../../../layouts/AppSidebar';
import AppTopbar    from '../../../../layouts/AppTopbar';
import useAuthStore from '../../../../store/authStore';
import './AdminLayout.css';

const COLLAPSE_KEY = 'admin-sidebar-collapsed';

const ROUTE_TITLES = {
  '/admin/dashboard':     'nav.dashboard',
  '/admin/users':         'nav.users',
  '/admin/requests':      'nav.requests',
  '/admin/workstations':  'nav.workstations',
  '/admin/access':        'nav.access',
  '/admin/knowledge':     'nav.knowledge',
  '/admin/notifications': 'nav.notifications',
  '/admin/settings':      'nav.settings',
};

export default function AdminLayout() {
  const { t } = useTranslation('common');
  const user  = useAuthStore((s) => s.user);

  const [collapsed, setCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY)) ?? false; }
    catch { return false; }
  });

  function handleToggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  const navItems = [
    { key: 'dashboard',    label: t('nav.dashboard'),    icon: <DashboardOutlined />, path: '/admin/dashboard'    },
    { key: 'users',        label: t('nav.users'),        icon: <TeamOutlined />,      path: '/admin/users'        },
    { type: 'separator',   key: 'sep1' },
    { key: 'requests',     label: t('nav.requests'),     icon: <FileTextOutlined />,  path: '/admin/requests'     },
    { key: 'workstations', label: t('nav.workstations'), icon: <LaptopOutlined />,    path: '/admin/workstations' },
    { key: 'access',       label: t('nav.access'),       icon: <SafetyOutlined />,    path: '/admin/access'       },
    { type: 'separator',   key: 'sep2' },
    { key: 'knowledge',    label: t('nav.knowledge'),    icon: <BookOutlined />,      path: '/admin/knowledge'    },
    { key: 'notifications',label: t('nav.notifications'),icon: <BellOutlined />,      path: '/admin/notifications'},
  ];

  return (
    <div className={['admin-layout', collapsed ? 'admin-layout--collapsed' : ''].join(' ')}>
      <AppSidebar
        navItems={navItems}
        collapsed={collapsed}
        onToggle={handleToggle}
        user={user}
      />
      <div className="admin-layout__body">
        <AppTopbar routeTitles={ROUTE_TITLES} />
        <main className="admin-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
