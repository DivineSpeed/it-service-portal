/**
 * PendingApprovalsPage — inbox for current-step approvers (manager, GD, IT leads).
 */

import { useMemo, useState } from 'react';
import { Button, Table, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import RequestDetailDrawer from './RequestDetailDrawer';
import RequestStatusBadge from '../../../components/RequestStatusBadge/RequestStatusBadge';
import { usePaginatedQuery } from '../../../hooks/usePaginatedQuery';
import { queryKeys } from '../../../constants/queryKeys';
import { getPendingApprovals } from '../../../services/requestsService';
import { formatDate } from '../../../utils/format';

export default function PendingApprovalsPage() {
  const { t } = useTranslation('requests');
  const [msgApi, ctxHolder] = message.useMessage();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);

  const { data, meta, loading, setQuery } = usePaginatedQuery(getPendingApprovals, {
    queryKey: queryKeys.requests.pendingApproval,
    msgApi,
    errorMsg: t('approvals.loadFailed'),
  });

  const columns = useMemo(() => [
    { title: t('columns.title'), dataIndex: 'title', key: 'title' },
    { title: t('columns.type'), key: 'type', render: (_, r) => r.requestType?.name },
    {
      title: t('approvals.requester'),
      key: 'requester',
      render: (_, r) => r.requester?.fullName,
    },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status) => <RequestStatusBadge status={status} />,
    },
    {
      title: t('columns.submittedAt'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      render: (v) => formatDate(v) ?? '—',
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      render: (_, record) => (
        <Button type="link" onClick={() => setSelectedId(record.id)}>
          {t('actions.review')}
        </Button>
      ),
    },
  ], [t]);

  function handleUpdated() {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.pendingApproval });
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
  }

  return (
    <div style={{ padding: 24 }}>
      {ctxHolder}
      <h2 style={{ marginBottom: 16 }}>{t('approvals.title')}</h2>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={data}
        locale={{ emptyText: t('approvals.empty') }}
        pagination={{
          current:  meta.page,
          pageSize: meta.limit,
          total:    meta.total,
          onChange: (page, limit) => setQuery((q) => ({ ...q, page, limit })),
        }}
      />

      <RequestDetailDrawer
        requestId={selectedId}
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        onUpdated={handleUpdated}
        msgApi={msgApi}
      />
    </div>
  );
}
