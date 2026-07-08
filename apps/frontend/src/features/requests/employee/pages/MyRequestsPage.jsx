/**
 * MyRequestsPage — employee/manager list of own requests.
 */

import { useCallback, useMemo, useState } from 'react';
import { Alert, Button, Drawer, Descriptions, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';

import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { getRequests, submitRequest } from '../../../../services/requestsService';

const STATUS_COLORS = {
  DRAFT:       'default',
  SUBMITTED:   'processing',
  APPROVED:    'success',
  REJECTED:    'error',
  IN_PROGRESS: 'warning',
  COMPLETED:   'success',
  EXPIRED:     'default',
};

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
  const [detail, setDetail] = useState(null);

  const { data, meta, loading, setQuery, refetch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.root,
    msgApi,
    errorMsg: t('error.loadFailed'),
    defaults: {},
  });

  const handleStatusFilter = useCallback((value) => {
    setStatusFilter(value);
    setQuery((q) => ({ ...q, page: 1, status: value || undefined }));
  }, [setQuery]);

  const handleSubmitDraft = useCallback(async (record) => {
    await run(() => submitRequest(record.id), {
      successMsg: t('new.submitted'),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
      },
    });
  }, [run, t, queryClient]);

  const statusOptions = useMemo(() => [
    { value: undefined, label: t('filters.allStatuses') },
    ...Object.keys(STATUS_COLORS).map((s) => ({ value: s, label: t(`status.${s}`) })),
  ], [t]);

  const columns = useMemo(() => [
    { title: t('columns.title'), dataIndex: 'title', key: 'title' },
    { title: t('columns.type'), key: 'type', render: (_, r) => r.requestType?.name },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color={STATUS_COLORS[status]}>{t(`status.${status}`)}</Tag>,
    },
    {
      title: t('columns.submittedAt'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '—'),
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button type="link" onClick={() => setDetail(record)}>{t('actions.view')}</Button>
          {record.status === 'DRAFT' && canSubmit && (
            <Button type="link" onClick={() => handleSubmitDraft(record)}>
              {t('actions.submit')}
            </Button>
          )}
        </Space>
      ),
    },
  ], [t, canSubmit, handleSubmitDraft]);

  return (
    <div style={{ padding: 24 }}>
      {ctxHolder}

      {!canSubmit && (
        <Alert type="warning" message={t('noManagerBanner')} showIcon style={{ marginBottom: 16 }} />
      )}

      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{t('title')}</h2>
        <Space>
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
        </Space>
      </Space>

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
          onChange: (page, limit) => setQuery((q) => ({ ...q, page, limit })),
        }}
      />

      <Drawer
        title={t('detail.title')}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        width={520}
      >
        {detail && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t('columns.title')}>{detail.title}</Descriptions.Item>
            <Descriptions.Item label={t('columns.type')}>{detail.requestType?.name}</Descriptions.Item>
            <Descriptions.Item label={t('columns.status')}>
              <Tag color={STATUS_COLORS[detail.status]}>{t(`status.${detail.status}`)}</Tag>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
