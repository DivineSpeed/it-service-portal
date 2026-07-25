/**
 * AppSidebar — shared navigation sidebar primitive.
 *
 * Props:
 *   navItems   — array of { key, label, icon, path } | { type: 'separator', key }
 *   user       — { fullName, role } from authStore
 *   storageKey — localStorage key for collapse preference (uncontrolled mode)
 *
 * Collapse state is kept inside the sidebar so parent layouts (and <Outlet />)
 * do not re-render when the user toggles expand/collapse.
 */

import { useState, useCallback } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Tooltip }              from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import UserAvatar  from '../components/UserAvatar/UserAvatar';
import ProfileModal from '../components/ProfileModal/ProfileModal';
import dickLogo   from '../assets/dick.png';
import './AppSidebar.css';

// ─── Header: brand + Gemini-style collapse ────────────────────────────────────
function SidebarHeader({ collapsed, onToggle, t }) {
  if (collapsed) {
    // Collapsed: logo shown by default; hover swaps it to expand button (CSS-driven)
    return (
      <div className="sidebar__header">
        <div className="sidebar__brand-collapse-area">
          <img src={dickLogo} alt="DPG Connect" className="sidebar__brand-logo" />
          <button
            className="sidebar__toggle--expand"
            onClick={onToggle}
            aria-label={t('sidebar.expand')}
          >
            <MenuUnfoldOutlined />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar__header">
      <div className="sidebar__brand">
        <img src={dickLogo} alt="DPG Connect" className="sidebar__brand-logo" />
        <div className="sidebar__brand-text">
          <span className="sidebar__brand-name">DPG Connect</span>
          <span className="sidebar__brand-sub">Dick Group</span>
        </div>
      </div>
      {/* Only this icon triggers collapse */}
      <button
        className="sidebar__toggle"
        onClick={onToggle}
        aria-label={t('sidebar.collapse')}
        title={t('sidebar.collapse')}
      >
        <MenuFoldOutlined />
      </button>
    </div>
  );
}

// ─── Single nav item ──────────────────────────────────────────────────────────
function NavItem({ item, collapsed }) {
  const location = useLocation();
  const isActive = location.pathname.startsWith(item.path);

  const link = (
    <NavLink
      to={item.path}
      className={['sidebar__nav-item', isActive ? 'sidebar__nav-item--active' : ''].join(' ')}
      aria-label={item.label}
    >
      <span className="sidebar__nav-icon">{item.icon}</span>
      {!collapsed && <span className="sidebar__nav-label">{item.label}</span>}
    </NavLink>
  );

  return collapsed
    ? <Tooltip title={item.label} placement="right">{link}</Tooltip>
    : link;
}

// ─── User section at sidebar bottom ──────────────────────────────────────────
function SidebarUser({ user, collapsed, t, onOpenProfile }) {
  const settingsButton = (
    <button
      type="button"
      className="sidebar__user-settings"
      aria-label={t('nav.settings')}
      onClick={onOpenProfile}
    >
      <SettingOutlined />
    </button>
  );

  const avatar = (
    <UserAvatar name={user?.fullName} role={user?.role} size="md" />
  );

  if (collapsed) {
    return (
      <div className="sidebar__user sidebar__user--collapsed">
        <Tooltip title={t('nav.settings')} placement="right">
          {settingsButton}
        </Tooltip>
        <Tooltip title={user?.fullName} placement="right">
          {avatar}
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="sidebar__user">
      {avatar}
      <span className="sidebar__user-name">{user?.fullName}</span>
      <Tooltip title={t('nav.settings')} placement="right">
        {settingsButton}
      </Tooltip>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
export default function AppSidebar({
  navItems = [],
  user,
  storageKey = 'app-sidebar-collapsed',
}) {
  const { t } = useTranslation('common');

  const [collapsed, setCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey)) ?? false; }
    catch { return false; }
  });

  const [profileOpen, setProfileOpen] = useState(false);

  const onToggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [storageKey]);

  return (
    <aside className={['sidebar', collapsed ? 'sidebar--collapsed' : ''].join(' ')}>
      <SidebarHeader collapsed={collapsed} onToggle={onToggle} t={t} />

      <div className="sidebar__divider" />

      <nav className="sidebar__nav" aria-label="Main navigation">
        {navItems.map((item) =>
          item.type === 'separator'
            ? <hr key={item.key} className="sidebar__separator" />
            : <NavItem key={item.key} item={item} collapsed={collapsed} />
        )}
      </nav>

      <div className="sidebar__spacer" />

      <SidebarUser
        user={user}
        collapsed={collapsed}
        t={t}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </aside>
  );
}
