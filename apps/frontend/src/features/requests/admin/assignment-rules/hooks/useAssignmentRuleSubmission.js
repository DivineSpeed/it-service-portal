import { useCallback, useState } from 'react';
import { createAssignmentRule } from '../../../../../services/requests/assignmentRulesService';

/**
 * Add-rule modal's local state + the single-vs-bulk-vs-overwrite submission
 * logic — split out of AssignmentRulesPage; the three modals themselves
 * stay presentational.
 */
export function useAssignmentRuleSubmission({ rules, run, t, msgApi, refreshRules }) {
  const [addOpen, setAddOpen] = useState(false);
  const [overwriteOpen, setOverwriteOpen] = useState(false);
  const [pendingRule, setPendingRule] = useState(null);
  const [overwriteLoading, setOverwriteLoading] = useState(false);

  const openAdd = useCallback(() => setAddOpen(true), []);
  const closeAdd = useCallback(() => setAddOpen(false), []);
  const closeOverwrite = useCallback(() => {
    setOverwriteOpen(false);
    setPendingRule(null);
  }, []);

  const persistRule = useCallback(async (values) => {
    await run(() => createAssignmentRule(values), {
      successMsg: t('queue.ruleCreated'),
      onSuccess: () => {
        setAddOpen(false);
        setOverwriteOpen(false);
        setPendingRule(null);
        refreshRules();
      },
    });
  }, [run, t, refreshRules]);

  // Creates one rule per selected site, same assignee — partial-success
  // reporting (not a blocking per-site confirm) matches how every other bulk
  // action in this app reports "N succeeded, N failed" after the fact.
  const persistBulkRules = useCallback(async ({ subsidiary, sites, assigneeUserId }) => {
    let succeeded = 0;
    for (const site of sites) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await createAssignmentRule({ subsidiary, site, assigneeUserId });
        succeeded += 1;
      } catch {
        // counted via total - succeeded below; individual failures don't
        // stop the rest of the batch.
      }
    }
    const failed = sites.length - succeeded;
    msgApi[failed > 0 ? 'warning' : 'success'](
      t('rules.bulkCreated', { succeeded, failed, total: sites.length }),
    );
    setAddOpen(false);
    refreshRules();
  }, [msgApi, t, refreshRules]);

  const handleSubmitRule = useCallback((values) => {
    const { subsidiary, sites, assigneeUserId } = values;

    // A single selected site keeps today's exact UX (client-side overwrite
    // warning before touching an existing rule) — only a genuine multi-site
    // batch goes through the new bulk path, where a per-site blocking
    // confirm would be tedious against the whole point of picking several.
    if (sites.length === 1) {
      const singleValues = { subsidiary, site: sites[0], assigneeUserId };
      const existing = rules.find(
        (r) => r.subsidiary === subsidiary && r.site === sites[0],
      );

      if (existing) {
        setPendingRule(singleValues);
        setOverwriteOpen(true);
        return;
      }

      persistRule(singleValues);
      return;
    }

    persistBulkRules({ subsidiary, sites, assigneeUserId });
  }, [rules, persistRule, persistBulkRules]);

  const handleOverwriteConfirm = useCallback(async () => {
    if (!pendingRule) return;
    setOverwriteLoading(true);
    await persistRule(pendingRule);
    setOverwriteLoading(false);
  }, [pendingRule, persistRule]);

  return {
    addOpen, openAdd, closeAdd,
    overwriteOpen, pendingRule, overwriteLoading, closeOverwrite,
    handleSubmitRule, handleOverwriteConfirm,
  };
}
