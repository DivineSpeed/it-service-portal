import { useTranslation } from 'react-i18next';
import { ROLES } from '../../constants/roles';
import './RoleBadge.css';

/** @type {Record<string, string>} */
const BADGE_CLASS = {
  [ROLES.EMPLOYEE]:         'role-badge--employee',
  [ROLES.MANAGER]:          'role-badge--manager',
  [ROLES.IT_ADMINISTRATOR]: 'role-badge--admin',
};

/**
 * RoleBadge — color-coded pill for displaying a user role.
 *
 * @param {{ role: string }} props
 */
export default function RoleBadge({ role }) {
  const { t } = useTranslation('users');
  const variantClass = BADGE_CLASS[role] ?? 'role-badge--employee';

  return (
    <span className={`role-badge ${variantClass}`}>
      {t(`roles.${role}`, role)}
    </span>
  );
}
