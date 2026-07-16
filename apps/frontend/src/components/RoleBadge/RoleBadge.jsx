import { Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { resolvePrimaryRole } from '../../constants/roles';
import { AVATAR_BG, hexToRgba } from '../../utils/avatar';
import './RoleBadge.css';

/**
 * RoleBadge — color-coded pill for displaying a user's role(s).
 *
 * Colors are derived directly from AVATAR_BG (the same source the user's
 * avatar background reads from) rather than a separately maintained palette,
 * so the badge and avatar for a given role can never drift apart again —
 * that drift is exactly what made the Employee/Manager badges look nearly
 * identical despite their avatars already being visually distinct.
 *
 * User.role is a real multi-role set — a single-role user renders exactly as
 * before; a multi-role holder (e.g. a Head of IT) gets one pill colored by
 * their primary role with a "+N" suffix, and a hover Tooltip spelling out
 * every held role.
 *
 * @param {{ role: string|string[] }} props
 */
export default function RoleBadge({ role }) {
  const { t } = useTranslation('users');
  const roles = Array.isArray(role) ? role : [role];
  const primary = resolvePrimaryRole(roles);
  const color = AVATAR_BG[primary] ?? AVATAR_BG._default;
  const extraCount = roles.length - 1;

  const badge = (
    <span
      className="role-badge"
      style={{
        color,
        background: hexToRgba(color, 0.1),
        borderColor: hexToRgba(color, 0.3),
      }}
    >
      {t(`roles.${primary}`, primary)}
      {extraCount > 0 && <span className="role-badge__extra">+{extraCount}</span>}
    </span>
  );

  if (extraCount === 0) return badge;

  const fullLabel = roles.map((r) => t(`roles.${r}`, r)).join(', ');
  return <Tooltip title={fullLabel}>{badge}</Tooltip>;
}
