/**
 * MyRequestsPage — employee/manager list of own requests.
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Alert, Button, Input, Select, Table } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';

import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import { useRequestsBasePath } from '../../../../hooks/useRequestsBasePath';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { FILTERABLE_REQUEST_STATUSES } from '../../../../constants/requests/requestStatus';
import { isExemptFromLineManager } from '../../../../constants/requests/requestRouting';
import { REQUEST_SORT_BY, DEFAULT_REQUEST_SORT, SORT_ORDER } from '../../../../constants/requests/requestSortFields';
import { getRequests } from '../../../../services/requests/requestsService';
import RequestSortControl from '../../shared/components/RequestSortControl';
import { useMyRequestsColumns } from '../hooks/useMyRequestsColumns';
import { useSubmitRequestFlow } from '../hooks/useSubmitRequestFlow';
import SubmitRequestModal from '../components/SubmitRequestModal';

import '../../shared/components/RequestListPage.css';

const RequestDetailDrawer = lazy(() => import('../../shared/RequestDetailDrawer'));

export default function MyRequestsPage() {
  const { t } = useTranslation('requests');
  const basePath = useRequestsBasePath();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  // Deactivating a manager deliberately doesn't clear managerId (temporary),
  // but a requester whose manager is currently deactivated is blocked the
  // same as having no manager at all (mirrors the backend's MANAGER_INACTIVE
  // guard) — distinct banner so the employee knows to chase IT, not fix
  // something on their own end.
  const managerInactive = Boolean(user?.managerId) && user?.manager?.isActive === false;
  const canSubmit = (Boolean(user?.managerId) && !managerInactive) || isExemptFromLineManager(user?.jobTitle);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState(undefined);
  const [sortBy, setSortBy] = useState(DEFAULT_REQUEST_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(DEFAULT_REQUEST_SORT.sortOrder);
  const [selectedId, setSelectedId] = useState(null);

  const { data, meta, loading, search, setSearch, setQuery, refetch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.myRequests,
    msgApi,
    errorMsg: t('error.loadFailed'),
    defaults: { mine: true },
  });

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.myRequests });
    // Submitting a draft changes the dashboard's total/byStatus/trend figures
    // — see the same note in RequestsQueuePage.jsx's refreshRequests.
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin });
  }, [queryClient]);

  const submitFlow = useSubmitRequestFlow({ run, t, refreshRequests, user, updateUser });

  const handleStatusFilter = useCallback((value) => {
    setStatusFilter(value);
    setQuery((q) => ({ ...q, page: 1, status: value || undefined }));
  }, [setQuery]);

  const handleSortBy = useCallback((value) => {
    setSortBy(value);
    setQuery((q) => ({ ...q, page: 1, sortBy: value, sortOrder }));
  }, [setQuery, sortOrder]);

  const handleToggleSortOrder = useCallback(() => {
    const next = sortOrder === SORT_ORDER.ASC ? SORT_ORDER.DESC : SORT_ORDER.ASC;
    setSortOrder(next);
    setQuery((q) => ({ ...q, page: 1, sortOrder: next }));
  }, [setQuery, sortOrder]);

  const statusOptions = useMemo(() => [
    { value: undefined, label: t('filters.allStatuses') },
    ...FILTERABLE_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
  ], [t]);

  const columns = useMyRequestsColumns({
    t,
    canSubmit,
    onView: (record) => setSelectedId(record.id),
    onSubmit: submitFlow.openModal,
  });

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      {!canSubmit && (
        <Alert
          type="warning"
          title={managerInactive ? t('managerInactiveBanner') : t('noManagerBanner')}
          showIcon
        />
      )}

      <div className="admin-dashboard__toolbar">
        <h2 style={{ margin: 0 }}>{t('title')}</h2>
        <Input
          prefix={<SearchOutlined className="adt__search-icon" />}
          placeholder={t('filters.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          className="admin-dashboard__search"
        />
        <div className="admin-dashboard__filters">
          <Select
            style={{ width: 180 }}
            value={statusFilter}
            onChange={handleStatusFilter}
            options={statusOptions}
            placeholder={t('filters.status')}
            allowClear
          />
          <Link to={`${basePath}/new`}>
            <Button type="primary" icon={<PlusOutlined />} disabled={!canSubmit}>
              {t('newRequest')}
            </Button>
          </Link>
        </div>

        <RequestSortControl
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortBy={handleSortBy}
          onToggleSortOrder={handleToggleSortOrder}
          options={[
            { value: REQUEST_SORT_BY.SUBMITTED_AT, label: t('sort.submittedAt') },
            { value: REQUEST_SORT_BY.STATUS,       label: t('sort.status') },
            { value: REQUEST_SORT_BY.TITLE,         label: t('sort.title') },
            { value: REQUEST_SORT_BY.CREATED_AT,    label: t('sort.createdAt') },
          ]}
        />
      </div>

      <div className="admin-dashboard__table-wrap">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={data}
          locale={{ emptyText: t('empty') }}
          pagination={{
            current:  meta.page,
            pageSize: meta.limit,
            total:    meta.total,
            showSizeChanger: false,
            showTotal: (total, range) => t('common:table.totalRange', {
              from: range[0], to: range[1], total, noun: t('common:table.nouns.requests'),
            }),
            onChange: (page, limit) => setQuery((q) => ({ ...q, page, limit })),
          }}
        />
      </div>

      {selectedId && (
        <Suspense fallback={null}>
          <RequestDetailDrawer
            requestId={selectedId}
            open
            onClose={() => setSelectedId(null)}
            onUpdated={() => { refetch(); refreshRequests(); }}
            msgApi={msgApi}
            showApprovalActions={false}
            showFulfillmentContext
          />
        </Suspense>
      )}

      <SubmitRequestModal
        target={submitFlow.target}
        submitting={submitFlow.submitting}
        signatureValue={submitFlow.signatureValue}
        signatureError={submitFlow.signatureError}
        onSignatureChange={submitFlow.onSignatureChange}
        onCancel={submitFlow.closeModal}
        onConfirm={submitFlow.confirm}
      />
    </div>
  );
}
