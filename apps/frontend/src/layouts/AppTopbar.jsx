/**
 * AppTopbar — shared top navigation bar.
 *
 * Shows: page title (derived from route) | language toggle | sign-out button.
 * User info lives in AppSidebar bottom section.
 *
 * Props:
 *   routeTitles — { [pathPrefix]: i18nKey }
 */

import { useNavigate, useLocation } from 'react-router-dom';
import { Tooltip, Popconfirm }      from 'antd';
import { LogoutOutlined }           from '@ant-design/icons';
import { useTranslation }           from 'react-i18next';

import useAuthStore   from '../store/authStore';
import LanguageToggle from '../components/LanguageToggle/LanguageToggle';
import { logout as apiLogout } from '../services/authService';
import './AppTopbar.css';

export default function AppTopbar({ routeTitles = {} }) {
  const { t }    = useTranslation('common');
  const navigate = useNavigate();
  const location = useLocation();
  const logout   = useAuthStore((s) => s.logout);

  const pageTitle = (() => {
    const match = Object.keys(routeTitles)
      .filter((prefix) => location.pathname.startsWith(prefix))
      .sort((a, b) => b.length - a.length)[0];
    return match ? t(routeTitles[match]) : '';
  })();

  async function handleLogout() {
    try { await apiLogout(); } catch { /* ignore */ }
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar__left">
        {pageTitle && <h1 className="topbar__title">{pageTitle}</h1>}
      </div>

      <div className="topbar__right">
        <LanguageToggle />

        <div className="topbar__divider" />

        <Popconfirm
          title={t('nav.logoutConfirm')}
          onConfirm={handleLogout}
          okText={t('nav.logoutYes')}
          cancelText={t('actions.cancel')}
          placement="bottomRight"
          okType="danger"
        >
          <Tooltip title={t('nav.logout')} placement="bottom">
            <button className="topbar__logout-btn" aria-label={t('nav.logout')}>
              <LogoutOutlined />
            </button>
          </Tooltip>
        </Popconfirm>
      </div>
    </header>
  );
}
