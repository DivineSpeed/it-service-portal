import { useTranslation } from 'react-i18next';
import './RequestStatusBadge.css';

const VARIANT_CLASS = {
  DRAFT:          'request-status-badge--draft',
  SUBMITTED:      'request-status-badge--submitted',
  APPROVED:       'request-status-badge--approved',
  IN_PROGRESS:    'request-status-badge--in_progress',
  COMPLETED:      'request-status-badge--completed',
  REJECTED:       'request-status-badge--rejected',
  EXPIRED:        'request-status-badge--expired',
  UNASSIGNED:     'request-status-badge--unassigned',
  AGING_WARNING:  'request-status-badge--aging-warning',
  AGING_CRITICAL: 'request-status-badge--aging-critical',
};

/**
 * RequestStatusBadge — pill badge aligned with RoleBadge styling.
 */
export default function RequestStatusBadge({ status, label }) {
  const { t } = useTranslation('requests');
  const variant = VARIANT_CLASS[status] ?? VARIANT_CLASS.DRAFT;
  const text = label ?? t(`status.${status}`, status);

  return (
    <span className={`request-status-badge ${variant}`}>
      {text}
    </span>
  );
}
