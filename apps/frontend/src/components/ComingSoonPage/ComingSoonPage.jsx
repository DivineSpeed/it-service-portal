/**
 * ComingSoonPage — generic in-layout placeholder for nav items that exist so
 * a role's sidebar shows its full intended shape, but have no real content
 * built yet. Renders inside the normal sidebar/topbar shell (unlike
 * NotFoundPage/ForbiddenPage, which are full-viewport standalone screens).
 *
 * Icon per titleKey mirrors the icon each layout already uses for that same
 * nav item — kept here as one lookup instead of threading an icon prop
 * through every router registration.
 */

import {
  BookOutlined, BellOutlined, TeamOutlined, LaptopOutlined, SafetyOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import './ComingSoonPage.css';

const TITLE_ICON = {
  'nav.knowledge':      <BookOutlined />,
  'nav.notifications':  <BellOutlined />,
  'nav.myTeam':          <TeamOutlined />,
  'nav.workstations':    <LaptopOutlined />,
  'nav.myWorkstation':   <LaptopOutlined />,
  'nav.access':          <SafetyOutlined />,
  'nav.myAccess':        <SafetyOutlined />,
};

export default function ComingSoonPage({ titleKey }) {
  const { t } = useTranslation('common');

  return (
    <div className="coming-soon-page">
      <span className="coming-soon-page__icon">{TITLE_ICON[titleKey]}</span>
      <div className="coming-soon-page__title">{t(titleKey)}</div>
      <div className="coming-soon-page__message">{t('comingSoon.message')}</div>
    </div>
  );
}
