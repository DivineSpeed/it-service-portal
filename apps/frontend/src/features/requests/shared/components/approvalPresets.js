import { useTranslation } from 'react-i18next';

/** Mirrors backend APPROVAL_CHAIN_PRESETS in lib/constants.js. */
export const APPROVAL_CHAIN_PRESETS = Object.freeze({
  NONE:             'NONE',
  STANDARD:         'STANDARD',
  EXTENDED:         'EXTENDED',
  STANDARD_WITH_IT: 'STANDARD_WITH_IT',
  EXECUTIVE_ONLY:   'EXECUTIVE_ONLY',
});

/**
 * Hook wrapper to access i18n in a component-friendly way.
 * Returns a stable list + resolver so callers don't duplicate key logic.
 */
export function useApprovalPresetLabels() {
  const { t } = useTranslation('requests');

  const getLabel = (preset) => {
    const key = `catalog.presets.${preset}`;
    const resolved = t(key);
    return resolved !== key ? resolved : preset ?? '—';
  };

  return { presets: Object.values(APPROVAL_CHAIN_PRESETS), getLabel };
}

