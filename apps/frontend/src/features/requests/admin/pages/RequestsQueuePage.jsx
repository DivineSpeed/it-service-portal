/**
 * RequestsQueuePage — IT admin / dispatcher request queue.
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { message } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import useAuthStore from '../../../../store/authStore';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import { queryKeys } from '../../../../constants/queryKeys';
import { isAdminManager as checkIsAdminManager } from '../../../../constants/roles';
import { REQUEST_STATUS } from '../../../../constants/requestStatus';
import { DEFAULT_REQUEST_SORT } from '../../../../constants/requestSortFields';
import {
  getRequests,
  assignRequest,
  startRequest,
  completeRequest,
} from '../../../../services/requestsService';
import { getUsers, getSubsidiaries, getSites } from '../../../../services/usersService';
import { getRequestCatalog } from '../../../../services/requestCategoriesService';

import RequestsQueueToolbar from '../components/RequestsQueueToolbar';
import RequestsQueueTable from '../components/RequestsQueueTable';
import RequestBulkActionBar from '../components/RequestBulkActionBar';
import { useRequestsQueueColumns } from '../hooks/useRequestsQueueColumns';
import { useRequestsQueueFilters } from '../hooks/useRequestsQueueFilters';
import {
  useBulkRequestActions,
  getBulkEligibleCounts,
} from '../hooks/useBulkRequestActions';
import { getRequestAgeLevel } from '../utils/requestQueueUtils';

import '../../../users/admin/pages/UsersPage.css';
import './RequestsQueuePage.css';

const RequestDetailDrawer = lazy(
  () => import('../../shared/RequestDetailDrawer'),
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
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [assignTo, setAssignTo] = useState(undefined);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkAssignTo, setBulkAssignTo] = useState(undefined);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completing, setCompleting] = useState(null);
  const [completeOutcome, setCompleteOutcome] = useState('SUCCESS');
  const [completeComment, setCompleteComment] = useState('');
  const [completeLoading, setCompleteLoading] = useState(false);

  const { data, meta, loading, setQuery, search, setSearch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.root,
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

  const { data: adminUsers = [] } = useQuery({
    queryKey: ['users', 'it-admins-queue'],
    queryFn: async () => {
      const result = await getUsers({ role: 'IT_ADMINISTRATOR', limit: 100 });
      // Assignable pool is single-role IT_ADMINISTRATOR only — a dual-role
      // holder (Head of IT) routes/assigns work but never processes it
      // themselves (mirrors the backend's requireItAdminAssignee gate).
      return result.data.filter((u) => !checkIsAdminManager(u.role));
    },
    staleTime: 60_000,
  });

  const { data: catalog = [] } = useQuery({
    queryKey: queryKeys.requestCategories.catalog,
    queryFn: getRequestCatalog,
    staleTime: 60_000,
  });

  const { data: subsidiaries = [] } = useQuery({
    queryKey: queryKeys.users.subsidiaries,
    queryFn: getSubsidiaries,
    staleTime: 60_000,
  });

  const { data: sites = [] } = useQuery({
    queryKey: queryKeys.users.sites,
    queryFn: getSites,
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

  const adminOptions = useMemo(
    () => adminUsers.map((u) => ({
      value: u.id,
      label: `${u.fullName} (${u.jobTitle || u.email})`,
    })),
    [adminUsers],
  );

  const categoryOptions = useMemo(
    () => catalog.map((c) => ({ value: c.slug, label: c.name })),
    [catalog],
  );

  const typeOptions = useMemo(() => {
    const items = [];
    for (const cat of catalog) {
      for (const type of (cat.requestTypes ?? [])) {
        if (categorySlug && cat.slug !== categorySlug) continue;
        items.push({ value: type.id, label: `${cat.name} — ${type.name}` });
      }
    }
    return items;
  }, [catalog, categorySlug]);

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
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

  const handleView = useCallback((record) => {
    setSelectedId(record.id);
  }, []);

  const handleAssignOpen = useCallback((record) => {
    setAssigning(record);
    setAssignTo(record.assignee?.id ?? undefined);
    setAssignOpen(true);
  }, []);

  const handleBulkAssignOpen = useCallback(() => {
    setBulkAssignTo(undefined);
    setBulkAssignOpen(true);
  }, []);

  const handleStart = useCallback(
    (id) => startRequest(id),
    [],
  );

  const handleCompleteOpen = useCallback((record) => {
    setCompleting(record);
    setCompleteOutcome('SUCCESS');
    setCompleteComment('');
    setCompleteOpen(true);
  }, []);

  const handleCompleteConfirm = useCallback(async () => {
    if (!completing) return;
    setCompleteLoading(true);
    await run(
      () => completeRequest(completing.id, { outcome: completeOutcome, comment: completeComment.trim() || undefined }),
      {
        successMsg: t('queue.completed'),
        onSuccess: () => {
          setCompleteOpen(false);
          setCompleting(null);
          refreshRequests();
        },
      },
    );
    setCompleteLoading(false);
  }, [completing, completeOutcome, completeComment, run, t, refreshRequests]);

  const handleAssignConfirm = useCallback(async () => {
    if (!assigning) return;
    await run(() => assignRequest(assigning.id, assignTo ?? null), {
      successMsg: t('queue.assigned'),
      onSuccess: () => {
        setAssignOpen(false);
        setAssigning(null);
        refreshRequests();
      },
    });
  }, [assigning, assignTo, run, t, refreshRequests]);

  const handleBulkAssignConfirm = useCallback(async () => {
    await handleBulkAction('assign', { assigneeUserId: bulkAssignTo });
    setBulkAssignOpen(false);
    setBulkAssignTo(undefined);
  }, [handleBulkAction, bulkAssignTo]);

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
    onAssign: handleAssignOpen,
    onStart: handleStart,
    onComplete: handleCompleteOpen,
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
        onAssignOpen={handleBulkAssignOpen}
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

      {assignOpen && (
        <Suspense fallback={null}>
          <AssignRequestModal
            open
            request={assigning}
            assignTo={assignTo}
            adminOptions={adminOptions}
            onAssignToChange={setAssignTo}
            onCancel={() => { setAssignOpen(false); setAssigning(null); }}
            onConfirm={handleAssignConfirm}
          />
        </Suspense>
      )}

      {bulkAssignOpen && (
        <Suspense fallback={null}>
          <BulkAssignModal
            open
            count={selectedKeys.length}
            eligibleCount={eligible.assign}
            assignTo={bulkAssignTo}
            adminOptions={adminOptions}
            onAssignToChange={setBulkAssignTo}
            onCancel={() => { setBulkAssignOpen(false); setBulkAssignTo(undefined); }}
            onConfirm={handleBulkAssignConfirm}
          />
        </Suspense>
      )}

      {completeOpen && (
        <Suspense fallback={null}>
          <CompleteRequestModal
            open
            request={completing}
            outcome={completeOutcome}
            comment={completeComment}
            onOutcomeChange={setCompleteOutcome}
            onCommentChange={setCompleteComment}
            onCancel={() => { setCompleteOpen(false); setCompleting(null); }}
            onConfirm={handleCompleteConfirm}
            confirmLoading={completeLoading}
          />
        </Suspense>
      )}
    </div>
  );
}
