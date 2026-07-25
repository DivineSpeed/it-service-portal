/**
 * PendingApprovalsPage — inbox for current-step approvers (manager, GD, IT leads).
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Input, Table, Tooltip, message } from 'antd';
import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { queryKeys } from '../../../../constants/queryKeys';
import { getPendingApprovals } from '../../../../services/requests/requestsService';
import { formatCategoryTitle, getApprovalTurnAt, getRequestAgeLevel } from '../../admin/queue/utils/requestQueueUtils';
import { formatDate, formatAge } from '../../../../utils/format';

import '../components/RequestListPage.css';

const RequestDetailDrawer = lazy(() => import('../RequestDetailDrawer'));

export default function PendingApprovalsPage() {
  const { t } = useTranslation('requests');
  const [msgApi, ctxHolder] = message.useMessage();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);

  const { data, meta, loading, search, setSearch, setQuery } = usePaginatedQuery(getPendingApprovals, {
    queryKey: queryKeys.requests.pendingApproval,
    msgApi,
    errorMsg: t('approvals.loadFailed'),
  });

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
      title: t('columns.submittedAt'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      width: 130,
      render: (v) => {
        if (!v) return <span className="adt__never">—</span>;
        return (
          <Tooltip title={t('queue.submittedTooltip', { date: formatDate(v) })}>
            <span className="adt__date">{formatAge(v)}</span>
          </Tooltip>
        );
      },
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 90,
      render: (_, record) => (
        <ConfirmAction tooltip={t('actions.review')}>
          <button type="button" className="adt__icon-btn" onClick={() => setSelectedId(record.id)}>
            <EyeOutlined />
          </button>
        </ConfirmAction>
      ),
    },
  ], [t]);

  const handleRow = useCallback((record) => {
    const level = getRequestAgeLevel(getApprovalTurnAt(record));
    if (!level) return {};
    return { className: `req-queue-row--aging-${level}` };
  }, []);

  function handleUpdated() {
    // A decision removes the item from this inbox and adds it to this
    // approver's own history; if it also completes the chain, the request's
    // fulfillment status changes too — worth refreshing the queue for an
    // AdminManager who might have it open in another tab of the same role.
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.pendingApproval });
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.approvalHistory });
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.queue });
    // Approve/reject changes the dashboard's byStatus/aging/total figures —
    // see the same note in RequestsQueuePage.jsx's refreshRequests.
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin });
  }

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <div className="admin-dashboard__toolbar">
        <h2 style={{ margin: 0 }}>{t('approvals.title')}</h2>
        <Input
          prefix={<SearchOutlined className="adt__search-icon" />}
          placeholder={t('filters.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          className="admin-dashboard__search"
        />
      </div>

      <div className="admin-dashboard__table-wrap">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={data}
          onRow={handleRow}
          locale={{ emptyText: t('approvals.empty') }}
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
          onUpdated={handleUpdated}
          msgApi={msgApi}
        />
      </Suspense>
    </div>
  );
}
