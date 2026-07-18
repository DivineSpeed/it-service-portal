/**
 * AssignmentRulesPage — dispatcher routing rules management.
 */

import { useCallback, useMemo, useState } from 'react';
import { message } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';

import useAuthStore from '../../../../store/authStore';
import { useApiAction } from '../../../../hooks/useApiAction';
import { queryKeys } from '../../../../constants/queryKeys';
import { isAdminManager as checkIsAdminManager } from '../../../../constants/roles';
import {
  getAssignmentRules,
  createAssignmentRule,
  deleteAssignmentRule,
} from '../../../../services/assignmentRulesService';
import { getUsers, getSubsidiarySites } from '../../../../services/usersService';

import AssignmentRulesSummary from '../components/AssignmentRulesSummary';
import AssignmentRulesToolbar from '../components/AssignmentRulesToolbar';
import AssignmentRulesTable from '../components/AssignmentRulesTable';
import AddAssignmentRuleModal from '../components/AddAssignmentRuleModal';
import OverwriteRuleConfirmModal from '../components/OverwriteRuleConfirmModal';
import { useAssignmentRulesColumns } from '../hooks/useAssignmentRulesColumns';

import '../../../users/admin/pages/UsersPage.css';

const PAGE_SIZE = 10;

export default function AssignmentRulesPage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [subsidiaryFilter, setSubsidiaryFilter] = useState(undefined);
  const [page, setPage] = useState(1);
  const [overwriteOpen, setOverwriteOpen] = useState(false);
  const [pendingRule, setPendingRule] = useState(null);
  const [overwriteLoading, setOverwriteLoading] = useState(false);

  const { data: rules = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.assignmentRules.root,
    queryFn: getAssignmentRules,
    enabled: isAdminManager,
  });

  const { data: adminUsers = [] } = useQuery({
    queryKey: ['users', 'it-admins-rules'],
    queryFn: async () => {
      const result = await getUsers({ role: 'IT_ADMINISTRATOR', limit: 100 });
      // Assignable pool is single-role IT_ADMINISTRATOR only — matches the
      // backend's requireAssigneeUser gate (assignment-rules.service.js).
      return result.data.filter((u) => !checkIsAdminManager(u.role));
    },
    enabled: isAdminManager,
  });

  const adminOptions = useMemo(
    () => adminUsers.map((u) => ({
      value: u.id,
      label: `${u.fullName} (${u.jobTitle || u.email})`,
    })),
    [adminUsers],
  );

  const { data: subsidiarySites = [] } = useQuery({
    queryKey: queryKeys.users.subsidiarySites,
    queryFn:  getSubsidiarySites,
    enabled:  isAdminManager,
    staleTime: 60_000,
  });

  const subsidiaryOptions = useMemo(
    () => subsidiarySites.map((s) => ({ value: s.subsidiary, label: s.subsidiary })),
    [subsidiarySites],
  );

  const filteredRules = useMemo(() => {
    let list = rules;
    const q = search.trim().toLowerCase();

    if (q) {
      list = list.filter((r) =>
        r.subsidiary.toLowerCase().includes(q)
        || r.site.toLowerCase().includes(q)
        || r.assignee?.fullName?.toLowerCase().includes(q),
      );
    }

    if (subsidiaryFilter) {
      list = list.filter((r) => r.subsidiary === subsidiaryFilter);
    }

    return list;
  }, [rules, search, subsidiaryFilter]);

  const paginatedRules = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRules.slice(start, start + PAGE_SIZE);
  }, [filteredRules, page]);

  const meta = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    total: filteredRules.length,
  }), [page, filteredRules.length]);

  const refreshRules = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.assignmentRules.root });
  }, [queryClient]);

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

  const handleSearchChange = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSubsidiaryFilter = useCallback((value) => {
    setSubsidiaryFilter(value);
    setPage(1);
  }, []);

  const columns = useAssignmentRulesColumns({
    run,
    refreshRules: refetch,
    onDelete: deleteAssignmentRule,
  });

  const overwriteAssigneeName = pendingRule
    ? adminOptions.find((o) => o.value === pendingRule.assigneeUserId)?.label ?? ''
    : '';

  if (!isAdminManager) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <AssignmentRulesSummary rules={rules} subsidiarySites={subsidiarySites} />

      <AssignmentRulesToolbar
        search={search}
        onSearchChange={handleSearchChange}
        subsidiaryFilter={subsidiaryFilter}
        subsidiaryOptions={subsidiaryOptions}
        onSubsidiaryFilter={handleSubsidiaryFilter}
        onAdd={() => setAddOpen(true)}
      />

      <AssignmentRulesTable
        data={paginatedRules}
        columns={columns}
        loading={isLoading}
        meta={meta}
        onPageChange={setPage}
      />

      <AddAssignmentRuleModal
        open={addOpen}
        adminOptions={adminOptions}
        subsidiaryOptions={subsidiaryOptions}
        subsidiarySites={subsidiarySites}
        onCancel={() => setAddOpen(false)}
        onSubmit={handleSubmitRule}
      />

      <OverwriteRuleConfirmModal
        open={overwriteOpen}
        subsidiary={pendingRule?.subsidiary}
        site={pendingRule?.site}
        assigneeName={overwriteAssigneeName}
        loading={overwriteLoading}
        onCancel={() => {
          setOverwriteOpen(false);
          setPendingRule(null);
        }}
        onConfirm={handleOverwriteConfirm}
      />
    </div>
  );
}
