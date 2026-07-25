/**
 * RequestsQueuePage — IT admin / dispatcher request queue.
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { message } from 'antd';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import useAuthStore from '../../../../../store/authStore';
import { usePaginatedQuery } from '../../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../../hooks/useApiAction';
import { queryKeys } from '../../../../../constants/queryKeys';
import { isAdminManager as checkIsAdminManager } from '../../../../../constants/roles';
import { REQUEST_STATUS } from '../../../../../constants/requests/requestStatus';
import { DEFAULT_REQUEST_SORT } from '../../../../../constants/requests/requestSortFields';
import { getRequests, startRequest } from '../../../../../services/requests/requestsService';

import RequestsQueueToolbar from '../components/RequestsQueueToolbar';
import RequestsQueueTable from '../components/RequestsQueueTable';
import RequestBulkActionBar from '../components/RequestBulkActionBar';
import { useRequestsQueueColumns } from '../hooks/useRequestsQueueColumns';
import { useRequestsQueueFilters } from '../hooks/useRequestsQueueFilters';
import { useRequestsQueueReferenceData } from '../hooks/useRequestsQueueReferenceData';
import { useAssignRequestFlow } from '../hooks/useAssignRequestFlow';
import { useBulkAssignFlow } from '../hooks/useBulkAssignFlow';
import { useCompleteRequestFlow } from '../hooks/useCompleteRequestFlow';
import {
  useBulkRequestActions,
  getBulkEligibleCounts,
} from '../hooks/useBulkRequestActions';
import { getRequestAgeLevel } from '../utils/requestQueueUtils';

import '../../../../users/admin/pages/UsersPage.css';
import '../../../shared/components/RequestListPage.css';

const RequestDetailDrawer = lazy(
  () => import('../../../shared/RequestDetailDrawer'),
);
const AssignRequestModal = lazy(
  () => import('../components/AssignRequestModal'),
);
const BulkAssignModal = lazy(
  () => import('../components/BulkAssignModal'),
);
const CompleteRequestModal = lazy(
  () => import('../components/CompleteRequestModal'),
);

export default function RequestsQueuePage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);

  const { data, meta, loading, setQuery, search, setSearch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.queue,
    msgApi,
    errorMsg: t('queue.loadFailed'),
    defaults: {
      sortBy:    DEFAULT_REQUEST_SORT.sortBy,
      sortOrder: DEFAULT_REQUEST_SORT.sortOrder,
    },
  });

  const {
    statuses,
    categorySlug,
    requestTypeId,
    assigneeFilter,
    subsidiaryFilter,
    siteFilter,
    sortBy,
    sortOrder,
    dateRange,
    datePreset,
    hasActiveFilters,
    handleStatusesChange,
    handleCategoryChange,
    handleTypeChange,
    handleAssigneeChange,
    handleSubsidiaryChange,
    handleSiteChange,
    handleSortBy,
    toggleSortOrder,
    handleDateRangeChange,
    handleDatePreset,
    handleClearFilters,
  } = useRequestsQueueFilters({ setQuery, setSearch });

  const { adminOptions, categoryOptions, typeOptions, subsidiaryOptions, siteOptions } =
    useRequestsQueueReferenceData(categorySlug);

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.queue });
    // Assign/reassign/start/complete all change the dashboard's request
    // stats (unassigned count, aging buckets, byStatus) — the dashboard's
    // own 60s staleTime otherwise shows numbers from before this action
    // until a hard reload.
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin });
  }, [queryClient]);

  const clearSelection = useCallback(() => setSelectedKeys([]), []);

  const handleBulkAction = useBulkRequestActions({
    selectedKeys,
    records: data,
    currentUserId: user?.id,
    isDispatcher: isAdminManager,
    msgApi,
    t,
    onClear: clearSelection,
    onSuccess: refreshRequests,
  });

  const eligible = useMemo(
    () => getBulkEligibleCounts(data, selectedKeys, user?.id, isAdminManager),
    [data, selectedKeys, user?.id, isAdminManager],
  );

  const assignFlow = useAssignRequestFlow({ run, t, refreshRequests });
  const bulkAssignFlow = useBulkAssignFlow(handleBulkAction);
  const completeFlow = useCompleteRequestFlow({ run, t, refreshRequests });

  const handleView = useCallback((record) => {
    setSelectedId(record.id);
  }, []);

  const handleStart = useCallback(
    (id) => startRequest(id),
    [],
  );

  const handlePageChange = useCallback((page) => {
    setQuery((q) => ({ ...q, page }));
  }, [setQuery]);

  const handleBulkStart = useCallback(() => handleBulkAction('start'), [handleBulkAction]);
  const handleBulkComplete = useCallback(() => handleBulkAction('complete'), [handleBulkAction]);

  const columns = useRequestsQueueColumns({
    isDispatcher: isAdminManager,
    currentUserId: user?.id,
    run,
    refreshRequests,
    onView: handleView,
    onAssign: assignFlow.openModal,
    onStart: handleStart,
    onComplete: completeFlow.openModal,
  });

  const rowSelection = useMemo(() => ({
    selectedRowKeys: selectedKeys,
    onChange: setSelectedKeys,
  }), [selectedKeys]);

  const handleRow = useCallback((record) => {
    const isFinished = record.status === REQUEST_STATUS.COMPLETED || record.status === REQUEST_STATUS.REJECTED;
    if (isFinished || !record.submittedAt) return {};
    const level = getRequestAgeLevel(record.submittedAt);
    if (!level) return {};
    return { className: `req-queue-row--aging-${level}` };
  }, []);

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <RequestsQueueToolbar
        search={search}
        onSearchChange={setSearch}
        statuses={statuses}
        categorySlug={categorySlug}
        requestTypeId={requestTypeId}
        assigneeFilter={assigneeFilter}
        subsidiaryFilter={subsidiaryFilter}
        siteFilter={siteFilter}
        categoryOptions={categoryOptions}
        typeOptions={typeOptions}
        assigneeOptions={adminOptions}
        subsidiaryOptions={subsidiaryOptions}
        siteOptions={siteOptions}
        isDispatcher={isAdminManager}
        sortBy={sortBy}
        sortOrder={sortOrder}
        dateRange={dateRange}
        datePreset={datePreset}
        hasActiveFilters={hasActiveFilters}
        onStatusesChange={handleStatusesChange}
        onCategoryChange={handleCategoryChange}
        onTypeChange={handleTypeChange}
        onAssigneeChange={handleAssigneeChange}
        onSubsidiaryChange={handleSubsidiaryChange}
        onSiteChange={handleSiteChange}
        onSortBy={handleSortBy}
        onToggleSortOrder={toggleSortOrder}
        onDateRangeChange={handleDateRangeChange}
        onDatePreset={handleDatePreset}
        onClearFilters={handleClearFilters}
      />

      <RequestBulkActionBar
        count={selectedKeys.length}
        eligible={eligible}
        isDispatcher={isAdminManager}
        onClear={clearSelection}
        onAssignOpen={bulkAssignFlow.openModal}
        onBulkStart={handleBulkStart}
        onBulkComplete={handleBulkComplete}
      />

      <RequestsQueueTable
        data={data}
        columns={columns}
        loading={loading}
        meta={meta}
        isDispatcher={isAdminManager}
        rowSelection={rowSelection}
        onPageChange={handlePageChange}
        onRow={handleRow}
      />

      {selectedId && (
        <Suspense fallback={null}>
          <RequestDetailDrawer
            requestId={selectedId}
            open
            onClose={() => setSelectedId(null)}
            onUpdated={refreshRequests}
            msgApi={msgApi}
            showApprovalActions={false}
            showFulfillmentContext
          />
        </Suspense>
      )}

      {assignFlow.open && (
        <Suspense fallback={null}>
          <AssignRequestModal
            open
            request={assignFlow.request}
            assignTo={assignFlow.assignTo}
            adminOptions={adminOptions}
            onAssignToChange={assignFlow.setAssignTo}
            onCancel={assignFlow.closeModal}
            onConfirm={assignFlow.confirm}
          />
        </Suspense>
      )}

      {bulkAssignFlow.open && (
        <Suspense fallback={null}>
          <BulkAssignModal
            open
            count={selectedKeys.length}
            eligibleCount={eligible.assign}
            assignTo={bulkAssignFlow.assignTo}
            adminOptions={adminOptions}
            onAssignToChange={bulkAssignFlow.setAssignTo}
            onCancel={bulkAssignFlow.closeModal}
            onConfirm={bulkAssignFlow.confirm}
          />
        </Suspense>
      )}

      {completeFlow.open && (
        <Suspense fallback={null}>
          <CompleteRequestModal
            open
            request={completeFlow.request}
            outcome={completeFlow.outcome}
            comment={completeFlow.comment}
            onOutcomeChange={completeFlow.setOutcome}
            onCommentChange={completeFlow.setComment}
            onCancel={completeFlow.closeModal}
            onConfirm={completeFlow.confirm}
            confirmLoading={completeFlow.confirmLoading}
          />
        </Suspense>
      )}
    </div>
  );
}
