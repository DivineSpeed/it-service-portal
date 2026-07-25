/**
 * AssignmentRulesPage — dispatcher routing rules management.
 */

import { useCallback, useMemo } from 'react';
import { message } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import useAuthStore from '../../../../../store/authStore';
import { useApiAction } from '../../../../../hooks/useApiAction';
import { useAssignableItAdmins } from '../../../../../hooks/useAssignableItAdmins';
import { queryKeys } from '../../../../../constants/queryKeys';
import { isAdminManager as checkIsAdminManager } from '../../../../../constants/roles';
import {
  getAssignmentRules,
  deleteAssignmentRule,
} from '../../../../../services/requests/assignmentRulesService';
import { getSubsidiarySites } from '../../../../../services/usersService';

import AssignmentRulesSummary from '../components/AssignmentRulesSummary';
import AssignmentRulesToolbar from '../components/AssignmentRulesToolbar';
import AssignmentRulesTable from '../components/AssignmentRulesTable';
import AddAssignmentRuleModal from '../components/AddAssignmentRuleModal';
import OverwriteRuleConfirmModal from '../components/OverwriteRuleConfirmModal';
import { useAssignmentRulesColumns } from '../hooks/useAssignmentRulesColumns';
import { useAssignmentRulesFilters } from '../hooks/useAssignmentRulesFilters';
import { useAssignmentRuleSubmission } from '../hooks/useAssignmentRuleSubmission';

import '../../../../users/admin/pages/UsersPage.css';

export default function AssignmentRulesPage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const { data: rules = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.assignmentRules.root,
    queryFn: getAssignmentRules,
    enabled: isAdminManager,
  });

  const { adminOptions } = useAssignableItAdmins({ enabled: isAdminManager });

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

  const {
    search, subsidiaryFilter, paginatedRules, meta, setPage,
    handleSearchChange, handleSubsidiaryFilter,
  } = useAssignmentRulesFilters(rules);

  const refreshRules = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.assignmentRules.root });
  }, [queryClient]);

  const {
    addOpen, openAdd, closeAdd,
    overwriteOpen, pendingRule, overwriteLoading, closeOverwrite,
    handleSubmitRule, handleOverwriteConfirm,
  } = useAssignmentRuleSubmission({ rules, run, t, msgApi, refreshRules });

  const columns = useAssignmentRulesColumns({
    run,
    refreshRules: refetch,
    onDelete: deleteAssignmentRule,
  });

  const overwriteAssigneeName = pendingRule
    ? adminOptions.find((o) => o.value === pendingRule.assigneeUserId)?.label ?? ''
    : '';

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
        onAdd={openAdd}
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
        onCancel={closeAdd}
        onSubmit={handleSubmitRule}
      />

      <OverwriteRuleConfirmModal
        open={overwriteOpen}
        subsidiary={pendingRule?.subsidiary}
        site={pendingRule?.site}
        assigneeName={overwriteAssigneeName}
        loading={overwriteLoading}
        onCancel={closeOverwrite}
        onConfirm={handleOverwriteConfirm}
      />
    </div>
  );
}
