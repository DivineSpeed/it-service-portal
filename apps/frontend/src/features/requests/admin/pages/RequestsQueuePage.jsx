/**
 * RequestsQueuePage — IT admin / dispatcher request queue.
 */

import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

import useAuthStore from '../../../../store/authStore';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import { queryKeys } from '../../../../constants/queryKeys';
import { DISPATCHER_TITLE } from '../../../../constants/requestRouting';
import {
  DEFAULT_REQUEST_SORT,
  SORT_ORDER,
  DATE_PRESET_HOURS,
} from '../../../../constants/requestSortFields';
import {
  getRequests,
  assignRequest,
  startRequest,
  completeRequest,
} from '../../../../services/requestsService';
import { getUsers } from '../../../../services/usersService';
import { getRequestCatalog } from '../../../../services/requestCategoriesService';

import RequestsQueueToolbar from '../components/RequestsQueueToolbar';
import RequestsQueueTable from '../components/RequestsQueueTable';
import RequestBulkActionBar from '../components/RequestBulkActionBar';
import { useRequestsQueueColumns } from '../hooks/useRequestsQueueColumns';
import {
  useBulkRequestActions,
  getBulkEligibleCounts,
} from '../hooks/useBulkRequestActions';
import { getRequestAgeLevel } from '../utils/requestQueueUtils';

import '../../../users/admin/pages/UsersPage.css';
import '../requests-admin.css';

const RequestDetailDrawer = lazy(
  () => import('../../shared/RequestDetailDrawer'),
);
const AssignRequestModal = lazy(
  () => import('../components/AssignRequestModal'),
);
const BulkAssignModal = lazy(
  () => import('../components/BulkAssignModal'),
);

const DATE_DEBOUNCE_MS = 400;

export default function RequestsQueuePage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isDispatcher = user?.jobTitle === DISPATCHER_TITLE;
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();
  const dateDebounceRef = useRef(null);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [assignTo, setAssignTo] = useState(undefined);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkAssignTo, setBulkAssignTo] = useState(undefined);

  const [statuses, setStatuses] = useState([]);
  const [categorySlug, setCategorySlug] = useState(undefined);
  const [requestTypeId, setRequestTypeId] = useState(undefined);
  const [assigneeFilter, setAssigneeFilter] = useState(undefined);
  const [subsidiaryFilter, setSubsidiaryFilter] = useState(undefined);
  const [siteFilter, setSiteFilter] = useState(undefined);
  const [sortBy, setSortBy] = useState(DEFAULT_REQUEST_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(DEFAULT_REQUEST_SORT.sortOrder);
  const [dateRange, setDateRange] = useState(null);
  const [datePreset, setDatePreset] = useState(undefined);

  const { data, meta, loading, setQuery, search, setSearch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.root,
    msgApi,
    errorMsg: t('queue.loadFailed'),
    defaults: {
      sortBy:    DEFAULT_REQUEST_SORT.sortBy,
      sortOrder: DEFAULT_REQUEST_SORT.sortOrder,
    },
  });

  const { data: adminUsers = [] } = useQuery({
    queryKey: ['users', 'it-admins-queue'],
    queryFn: async () => {
      const result = await getUsers({ role: 'IT_ADMINISTRATOR', limit: 100 });
      return result.data.filter((u) => u.jobTitle !== DISPATCHER_TITLE);
    },
    staleTime: 60_000,
  });

  const { data: catalog = [] } = useQuery({
    queryKey: queryKeys.requestCategories.catalog,
    queryFn: getRequestCatalog,
    staleTime: 60_000,
  });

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

  const hasActiveFilters = Boolean(
    statuses.length
    || categorySlug
    || requestTypeId
    || assigneeFilter
    || subsidiaryFilter
    || siteFilter
    || dateRange
    || datePreset,
  );

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
  }, [queryClient]);

  const clearSelection = useCallback(() => setSelectedKeys([]), []);

  const handleBulkAction = useBulkRequestActions({
    selectedKeys,
    records: data,
    currentUserId: user?.id,
    isDispatcher,
    msgApi,
    t,
    onClear: clearSelection,
    onSuccess: refreshRequests,
  });

  const eligible = useMemo(
    () => getBulkEligibleCounts(data, selectedKeys, user?.id, isDispatcher),
    [data, selectedKeys, user?.id, isDispatcher],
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

  const handleComplete = useCallback(
    (id) => completeRequest(id),
    [],
  );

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

  const handleStatusesChange = useCallback((values) => {
    setStatuses(values ?? []);
    setQuery((q) => ({ ...q, page: 1, statuses: values?.length ? values : undefined }));
  }, [setQuery]);

  const handleCategoryChange = useCallback((value) => {
    setCategorySlug(value);
    setRequestTypeId(undefined);
    setQuery((q) => ({
      ...q,
      page: 1,
      categorySlug: value || undefined,
      requestTypeId: undefined,
    }));
  }, [setQuery]);

  const handleTypeChange = useCallback((value) => {
    setRequestTypeId(value);
    setQuery((q) => ({ ...q, page: 1, requestTypeId: value || undefined }));
  }, [setQuery]);

  const handleAssigneeChange = useCallback((value) => {
    setAssigneeFilter(value);
    setQuery((q) => {
      if (value === '__UNASSIGNED__') {
        return { ...q, page: 1, unassigned: true, assigneeId: undefined };
      }
      return {
        ...q,
        page: 1,
        unassigned: undefined,
        assigneeId: value || undefined,
      };
    });
  }, [setQuery]);

  const handleSubsidiaryChange = useCallback((value) => {
    setSubsidiaryFilter(value);
    setQuery((q) => ({ ...q, page: 1, subsidiary: value || undefined }));
  }, [setQuery]);

  const handleSiteChange = useCallback((value) => {
    setSiteFilter(value);
    setQuery((q) => ({ ...q, page: 1, site: value || undefined }));
  }, [setQuery]);

  const handleSortBy = useCallback((val) => {
    setSortBy(val);
    setQuery((q) => ({ ...q, page: 1, sortBy: val, sortOrder }));
  }, [setQuery, sortOrder]);

  const toggleSortOrder = useCallback(() => {
    const next = sortOrder === SORT_ORDER.ASC ? SORT_ORDER.DESC : SORT_ORDER.ASC;
    setSortOrder(next);
    setQuery((q) => ({ ...q, page: 1, sortOrder: next }));
  }, [setQuery, sortOrder]);

  const applyDateQuery = useCallback((from, to) => {
    setQuery((q) => ({
      ...q,
      page: 1,
      submittedFrom: from ?? undefined,
      submittedTo: to ?? undefined,
    }));
  }, [setQuery]);

  const handleDateRangeChange = useCallback((range) => {
    setDateRange(range);
    setDatePreset(undefined);
    clearTimeout(dateDebounceRef.current);
    dateDebounceRef.current = setTimeout(() => {
      if (!range || (!range[0] && !range[1])) {
        applyDateQuery(undefined, undefined);
        return;
      }
      const from = range[0]?.startOf('day').toISOString();
      const to = range[1]?.endOf('day').toISOString();
      applyDateQuery(from, to);
    }, DATE_DEBOUNCE_MS);
  }, [applyDateQuery]);

  const handleDatePreset = useCallback((preset) => {
    const hours = DATE_PRESET_HOURS[preset];
    if (!hours) return;
    const from = new Date(Date.now() - hours * 3600000).toISOString();
    setDatePreset(preset);
    setDateRange([dayjs(from), dayjs()]);
    applyDateQuery(from, undefined);
  }, [applyDateQuery]);

  const handleClearFilters = useCallback(() => {
    setStatuses([]);
    setCategorySlug(undefined);
    setRequestTypeId(undefined);
    setAssigneeFilter(undefined);
    setSubsidiaryFilter(undefined);
    setSiteFilter(undefined);
    setDateRange(null);
    setDatePreset(undefined);
    setSearch('');
    setQuery((q) => ({
      ...q,
      page: 1,
      statuses: undefined,
      categorySlug: undefined,
      requestTypeId: undefined,
      unassigned: undefined,
      assigneeId: undefined,
      subsidiary: undefined,
      site: undefined,
      submittedFrom: undefined,
      submittedTo: undefined,
      search: undefined,
    }));
  }, [setQuery, setSearch]);

  const handlePageChange = useCallback((page) => {
    setQuery((q) => ({ ...q, page }));
  }, [setQuery]);

  const handleBulkStart = useCallback(() => handleBulkAction('start'), [handleBulkAction]);
  const handleBulkComplete = useCallback(() => handleBulkAction('complete'), [handleBulkAction]);

  const columns = useRequestsQueueColumns({
    isDispatcher,
    currentUserId: user?.id,
    run,
    refreshRequests,
    onView: handleView,
    onAssign: handleAssignOpen,
    onStart: handleStart,
    onComplete: handleComplete,
  });

  const rowSelection = useMemo(() => ({
    selectedRowKeys: selectedKeys,
    onChange: setSelectedKeys,
  }), [selectedKeys]);

  const handleRow = useCallback((record) => {
    if (record.status === 'COMPLETED' || !record.submittedAt) return {};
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
        isDispatcher={isDispatcher}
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
        isDispatcher={isDispatcher}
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
        isDispatcher={isDispatcher}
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
    </div>
  );
}
