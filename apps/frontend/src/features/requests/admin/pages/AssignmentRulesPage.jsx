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
import { getUsers, getSubsidiaries, getSites } from '../../../../services/usersService';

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

  const { data: subsidiaries = [] } = useQuery({
    queryKey: queryKeys.users.subsidiaries,
    queryFn:  getSubsidiaries,
    enabled:  isAdminManager,
    staleTime: 60_000,
  });

  const { data: sites = [] } = useQuery({
    queryKey: queryKeys.users.sites,
    queryFn:  getSites,
    enabled:  isAdminManager,
    staleTime: 60_000,
  });

  const subsidiaryOptions = useMemo(
    () => subsidiaries.map((s) => ({ value: s, label: s })),
    [subsidiaries],
  );

  const siteOptions = useMemo(
    () => sites.map((s) => ({ value: s, label: s })),
    [sites],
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

  const handleSubmitRule = useCallback((values) => {
    const existing = rules.find(
      (r) => r.subsidiary === values.subsidiary && r.site === values.site,
    );

    if (existing) {
      setPendingRule(values);
      setOverwriteOpen(true);
      return;
    }

    persistRule(values);
  }, [rules, persistRule]);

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

      <AssignmentRulesSummary rules={rules} />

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
        siteOptions={siteOptions}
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
