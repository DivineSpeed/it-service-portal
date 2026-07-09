/**
 * MyRequestsPage — employee/manager list of own requests.
 */

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Alert, Button, Select, Table, Tooltip } from 'antd';
import { PlusOutlined, EyeOutlined, SendOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';

import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { REQUEST_STATUS, REQUEST_STATUSES } from '../../../../constants/requestStatus';
import { getRequests, submitRequest } from '../../../../services/requestsService';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import { formatDate } from '../../../../utils/format';

import '../../../users/admin/pages/UsersPage.css';

const RequestDetailDrawer = lazy(() => import('../../shared/RequestDetailDrawer'));

function useBasePath() {
  const { pathname } = useLocation();
  return pathname.startsWith('/manager') ? '/manager' : '/employee';
}

export default function MyRequestsPage() {
  const { t } = useTranslation('requests');
  const basePath = useBasePath();
  const user = useAuthStore((s) => s.user);
  const canSubmit = Boolean(user?.managerId);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState(undefined);
  const [selectedId, setSelectedId] = useState(null);

  const { data, meta, loading, setQuery, refetch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.root,
    msgApi,
    errorMsg: t('error.loadFailed'),
    defaults: {},
  });

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
  }, [queryClient]);

  const handleStatusFilter = useCallback((value) => {
    setStatusFilter(value);
    setQuery((q) => ({ ...q, page: 1, status: value || undefined }));
  }, [setQuery]);

  const handleSubmitDraft = useCallback(async (record) => {
    await run(() => submitRequest(record.id), {
      successMsg: t('new.submitted'),
      onSuccess: refreshRequests,
    });
  }, [run, t, refreshRequests]);

  const statusOptions = useMemo(() => [
    { value: undefined, label: t('filters.allStatuses') },
    ...REQUEST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
  ], [t]);

  const columns = useMemo(() => [
    {
      title: t('columns.title'),
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (title) => (
        <Tooltip title={title}>
          <span className="adt__user-name">{title}</span>
        </Tooltip>
      ),
    },
    {
      title: t('columns.type'),
      key: 'type',
      width: 200,
      ellipsis: true,
      render: (_, r) => <span className="adt__muted">{r.requestType?.name}</span>,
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
      width: 150,
      render: (v) => <span className="adt__date">{v ? formatDate(v) : '—'}</span>,
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 96,
      render: (_, record) => (
        <div className="adt__actions">
          <ConfirmAction tooltip={t('actions.view')}>
            <button type="button" className="adt__icon-btn" onClick={() => setSelectedId(record.id)}>
              <EyeOutlined />
            </button>
          </ConfirmAction>

          {record.status === REQUEST_STATUS.DRAFT && canSubmit && (
            <ConfirmAction
              tooltip={t('actions.submit')}
              confirm={t('actions.confirmSubmit', { title: record.title })}
              onConfirm={() => handleSubmitDraft(record)}
            >
              <button type="button" className="adt__icon-btn">
                <SendOutlined />
              </button>
            </ConfirmAction>
          )}
        </div>
      ),
    },
  ], [t, canSubmit, handleSubmitDraft]);

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      {!canSubmit && (
        <Alert type="warning" message={t('noManagerBanner')} showIcon />
      )}

      <div className="admin-dashboard__toolbar">
        <h2 style={{ margin: 0 }}>{t('title')}</h2>
        <div className="admin-dashboard__filters">
          <Select
            style={{ width: 180 }}
            value={statusFilter}
            onChange={handleStatusFilter}
            options={statusOptions}
            placeholder={t('filters.status')}
            allowClear
          />
          <Link to={`${basePath}/requests/new`}>
            <Button type="primary" icon={<PlusOutlined />} disabled={!canSubmit}>
              {t('newRequest')}
            </Button>
          </Link>
        </div>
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
    </div>
  );
}
