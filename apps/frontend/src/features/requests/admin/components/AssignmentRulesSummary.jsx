import { useTranslation } from 'react-i18next';

import './AssignmentRulesSummary.css';

export default function AssignmentRulesSummary({ rules }) {
  const { t } = useTranslation('requests');

  const subsidiaries = new Set(rules.map((r) => r.subsidiary)).size;
  const sites = new Set(rules.map((r) => r.site)).size;

  return (
    <div className="req-admin__summary">
      <div className="req-admin__summary-card">
        <span className="req-admin__summary-value">{rules.length}</span>
        <span className="req-admin__summary-label">{t('rules.summary.total')}</span>
      </div>
      <div className="req-admin__summary-card">
        <span className="req-admin__summary-value">{subsidiaries}</span>
        <span className="req-admin__summary-label">{t('rules.summary.subsidiaries')}</span>
      </div>
      <div className="req-admin__summary-card">
        <span className="req-admin__summary-value">{sites}</span>
        <span className="req-admin__summary-label">{t('rules.summary.sites')}</span>
      </div>
    </div>
  );
}
