/**
 * ApprovalHistoryPage — requests this user has personally approved or
 * rejected at their own step, regardless of what happened to the request
 * afterward. Distinct from PendingApprovalsPage (still-open inbox).
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Input, Select, Table, Tooltip, message } from 'antd';
import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import RequestSortControl from '../components/RequestSortControl';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { NON_DRAFT_REQUEST_STATUSES } from '../../../../constants/requests/requestStatus';
import { DEFAULT_APPROVAL_HISTORY_SORT, APPROVAL_HISTORY_SORT_BY, SORT_ORDER } from '../../../../constants/requests/requestSortFields';
import { getApprovalHistory } from '../../../../services/requests/requestsService';
import { formatCategoryTitle } from '../../admin/queue/utils/requestQueueUtils';
import { formatDate } from '../../../../utils/format';

import '../components/RequestListPage.css';

const RequestDetailDrawer = lazy(() => import('../RequestDetailDrawer'));

export default function ApprovalHistoryPage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const [msgApi, ctxHolder] = message.useMessage();
  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState(undefined);
  const [sortBy, setSortBy] = useState(DEFAULT_APPROVAL_HISTORY_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(DEFAULT_APPROVAL_HISTORY_SORT.sortOrder);

  const { data, meta, loading, search, setSearch, setQuery } = usePaginatedQuery(getApprovalHistory, {
    queryKey: queryKeys.requests.approvalHistory,
    msgApi,
    errorMsg: t('history.loadFailed'),
  });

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

  // Only statuses a decided request could ever actually have — a DRAFT can
  // never carry a decided approval step, so it can never show up here.
  const statusOptions = useMemo(() => [
    { value: undefined, label: t('filters.allStatuses') },
    ...NON_DRAFT_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
  ], [t]);

  const columns = useMemo(() => [
    {
      title: t('columns.title'),
      key: 'title',
      ellipsis: true,
      render: (_, r) => {
        const label = formatCategoryTitle(r);
        return (
          <Tooltip title={label}>
            <span className="adt__user-name">{label}</span>
          </Tooltip>
        );
      },
    },
    {
      title: t('approvals.requester'),
      key: 'requester',
      width: 200,
      ellipsis: true,
      render: (_, r) => {
        const name = r.requester?.fullName ?? '—';
        const routing = r.requester?.subsidiary && r.requester?.site
          ? `${r.requester.subsidiary} / ${r.requester.site}`
          : null;
        return (
          <Tooltip title={routing ? `${name} · ${routing}` : name}>
            <div className="adt__user-info">
              <span className="adt__user-name">{name}</span>
              {routing && <span className="adt__user-email">{routing}</span>}
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status) => <RequestStatusBadge status={status} />,
    },
    {
      title: t('columns.decidedAt'),
      key: 'decidedAt',
      width: 150,
      render: (_, r) => {
        const myStep = (r.approvalSteps ?? []).find((s) => s.approver?.id === user?.id);
        return <span className="adt__date">{myStep?.decidedAt ? formatDate(myStep.decidedAt) : '—'}</span>;
      },
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 90,
      render: (_, record) => (
        <ConfirmAction tooltip={t('actions.view')}>
          <button type="button" className="adt__icon-btn" onClick={() => setSelectedId(record.id)}>
            <EyeOutlined />
          </button>
        </ConfirmAction>
      ),
    },
  ], [t, user?.id]);

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <div className="admin-dashboard__toolbar">
        <h2 style={{ margin: 0 }}>{t('history.title')}</h2>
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
        </div>

        <RequestSortControl
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortBy={handleSortBy}
          onToggleSortOrder={handleToggleSortOrder}
          options={[
            { value: APPROVAL_HISTORY_SORT_BY.DECIDED_AT, label: t('sort.decidedAt') },
          ]}
        />
      </div>

      <div className="admin-dashboard__table-wrap">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={data}
          locale={{ emptyText: t('history.empty') }}
          pagination={{
            current:  meta.page,
            pageSize: meta.limit,
            total:    meta.total,
            showSizeChanger: false,
            showTotal: (total, range) => t('common:table.totalRange', {
              from: range[0], to: range[1], total, noun: t('common:table.nouns.approvals'),
            }),
            onChange: (page, limit) => setQuery((q) => ({ ...q, page, limit })),
          }}
        />
      </div>

      <Suspense fallback={null}>
        <RequestDetailDrawer
          requestId={selectedId}
          open={Boolean(selectedId)}
          onClose={() => setSelectedId(null)}
          msgApi={msgApi}
          showApprovalActions={false}
          showFulfillmentContext
        />
      </Suspense>
    </div>
  );
}
