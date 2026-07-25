import { useTranslation } from 'react-i18next';

import './AssignmentRulesSummary.css';

export default function AssignmentRulesSummary({ rules, subsidiarySites }) {
  const { t } = useTranslation('requests');

  const subsidiaries = new Set(rules.map((r) => r.subsidiary)).size;

  // Site codes (ST-1..ST-6) are deliberately reused across every subsidiary,
  // so "distinct site string" is a real but useless number (always capped at
  // 6 regardless of how many subsidiary/site combinations actually exist).
  // "Combinations covered" is the metric that's actually actionable: real
  // combos come from GET /users/subsidiary-sites (who's actually at each
  // site), covered combos are the distinct (subsidiary, site) pairs a rule
  // already exists for — filtered against the real combo set so a stale rule
  // pointing at a site nobody's at anymore doesn't inflate the count.
  const realCombos = new Set(
    subsidiarySites.flatMap((s) => s.sites.map((site) => `${s.subsidiary}|${site}`)),
  );
  const coveredCombos = new Set(
    rules
      .map((r) => `${r.subsidiary}|${r.site}`)
      .filter((combo) => realCombos.has(combo)),
  );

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
        <span className="req-admin__summary-value">
          {coveredCombos.size} / {realCombos.size}
        </span>
        <span className="req-admin__summary-label">{t('rules.summary.siteCoverage')}</span>
      </div>
    </div>
  );
}
