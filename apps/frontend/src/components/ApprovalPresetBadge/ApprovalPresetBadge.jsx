import { useTranslation } from 'react-i18next';
import './ApprovalPresetBadge.css';

const BADGE_CLASS = {
  NONE:             'approval-preset-badge--none',
  STANDARD:         'approval-preset-badge--standard',
  STANDARD_WITH_IT: 'approval-preset-badge--standard_with_it',
  EXTENDED:         'approval-preset-badge--extended',
  EXECUTIVE_ONLY:   'approval-preset-badge--executive_only',
};

/**
 * ApprovalPresetBadge — color-coded pill for displaying an approval chain preset.
 *
 * @param {{ preset: string }} props
 */
export default function ApprovalPresetBadge({ preset }) {
  const { t } = useTranslation('requests');
  const variantClass = BADGE_CLASS[preset] ?? 'approval-preset-badge--none';

  return (
    <span className={`approval-preset-badge ${variantClass}`}>
      {t(`catalog.presets.${preset}`, preset)}
    </span>
  );
}
