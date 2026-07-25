/**
 * AppTopbar — shared top navigation bar.
 *
 * Props:
 *   routeMeta — { [pathPrefix]: { titleKey, subtitleKey?, Icon? } }
 */

import { useNavigate, useLocation } from 'react-router-dom';
import { Tooltip, Popconfirm }      from 'antd';
import { LogoutOutlined }           from '@ant-design/icons';
import { useTranslation }           from 'react-i18next';

import useAuthStore   from '../store/authStore';
import LanguageToggle from '../components/LanguageToggle/LanguageToggle';
import { logout as apiLogout } from '../services/authService';
import { ROUTES } from '../constants/routes';
import './AppTopbar.css';

export default function AppTopbar({ routeMeta = {}, routeTitles }) {
  const { t }    = useTranslation('common');
  const navigate = useNavigate();
  const location = useLocation();
  const logout   = useAuthStore((s) => s.logout);

  const metaMap = routeTitles && !Object.keys(routeMeta).length
    ? Object.fromEntries(
      Object.entries(routeTitles).map(([path, titleKey]) => [path, { titleKey }]),
    )
    : routeMeta;

  const matchPath = Object.keys(metaMap)
    .filter((prefix) => location.pathname.startsWith(prefix))
    .sort((a, b) => b.length - a.length)[0];

  const meta = matchPath ? metaMap[matchPath] : null;
  const Icon = meta?.Icon;
  const pageTitle = meta?.titleKey ? t(meta.titleKey) : '';
  const subtitle = meta?.subtitleKey ? t(meta.subtitleKey) : '';

  async function handleLogout() {
    try { await apiLogout(); } catch { /* ignore */ }
    logout();
    navigate(ROUTES.login, { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar__left">
        {pageTitle && (
          <div className="topbar__title-block">
            {Icon && (
              <span className="topbar__icon" aria-hidden>
                <Icon />
              </span>
            )}
            <div className="topbar__titles">
              <h1 className="topbar__title">{pageTitle}</h1>
              {subtitle && <p className="topbar__subtitle">{subtitle}</p>}
            </div>
          </div>
        )}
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
