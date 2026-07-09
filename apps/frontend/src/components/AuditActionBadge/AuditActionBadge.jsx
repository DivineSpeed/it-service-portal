import { useTranslation } from 'react-i18next';
import './AuditActionBadge.css';

/**
 * AuditActionBadge — pill badge for audit log entries.
 * Uses custom CSS (not Ant Tag) so every action type matches the LOGIN style.
 */
export default function AuditActionBadge({ action }) {
  const { t } = useTranslation('users');
  const variant = `audit-action-badge--${action?.toLowerCase() ?? 'default'}`;
  const label = t(`audit.actions.${action}`, { defaultValue: action });

  return (
    <span className={`audit-action-badge ${variant}`}>
      {label}
    </span>
  );
}
