/**
 * MyRequestsPage — employee/manager list of own requests.
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Input, Modal, Select, Table, Tooltip } from 'antd';
import { PlusOutlined, EyeOutlined, SendOutlined, SearchOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';

import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { REQUEST_STATUS, FILTERABLE_REQUEST_STATUSES } from '../../../../constants/requestStatus';
import { isExemptFromLineManager } from '../../../../constants/requestRouting';
import { REQUEST_SORT_BY, DEFAULT_REQUEST_SORT, SORT_ORDER } from '../../../../constants/requestSortFields';
import { getRequests, submitRequest } from '../../../../services/requestsService';
import { saveSignature } from '../../../../services/signaturesService';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import SignaturePad from '../../../../components/SignaturePad/SignaturePad';
import RequestSortControl from '../../shared/RequestSortControl';
import { formatCategoryTitle } from '../../admin/utils/requestQueueUtils';
import { formatDate, formatAge } from '../../../../utils/format';

import '../../shared/RequestListPage.css';
import '../../../../components/SignaturePad/SignatureField.css';

const RequestDetailDrawer = lazy(() => import('../../shared/RequestDetailDrawer'));

function useRequestsBasePath() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/manager')) return '/manager/requests';
  if (pathname.startsWith('/admin')) return '/admin/my-requests';
  return '/employee/requests';
}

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
  const [submitTarget, setSubmitTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [signatureValue, setSignatureValue] = useState(null);
  const [signatureDirty, setSignatureDirty] = useState(false);
  const [signatureError, setSignatureError] = useState(false);

  useEffect(() => {
    if (submitTarget) {
      setSignatureValue(user?.signatureImage ?? null);
      setSignatureDirty(false);
      setSignatureError(false);
    }
  }, [submitTarget, user?.signatureImage]);

  const { data, meta, loading, search, setSearch, setQuery, refetch } = usePaginatedQuery(getRequests, {
    queryKey: queryKeys.requests.root,
    msgApi,
    errorMsg: t('error.loadFailed'),
    defaults: { mine: true },
  });

  const refreshRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
    // Submitting a draft changes the dashboard's total/byStatus/trend figures
    // — see the same note in RequestsQueuePage.jsx's refreshRequests.
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin });
  }, [queryClient]);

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

  const handleConfirmSubmit = useCallback(async () => {
    if (!signatureValue) {
      setSignatureError(true);
      return;
    }
    setSubmitting(true);
    try {
      if (signatureDirty) {
        const { url } = await saveSignature(signatureValue);
        updateUser({ signatureImage: url });
      }
      await run(() => submitRequest(submitTarget.id), {
        successMsg: t('new.submitted'),
        onSuccess: () => {
          setSubmitTarget(null);
          refreshRequests();
        },
      });
    } finally {
      setSubmitting(false);
    }
  }, [run, t, refreshRequests, submitTarget, signatureValue, signatureDirty, updateUser]);

  const statusOptions = useMemo(() => [
    { value: undefined, label: t('filters.allStatuses') },
    ...FILTERABLE_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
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
      title: t('columns.currentStep'),
      key: 'currentStep',
      width: 200,
      ellipsis: true,
      render: (_, r) => {
        const pending = (r.approvalSteps ?? []).find((s) => s.status === 'PENDING');
        if (!pending) return <span className="adt__never">—</span>;
        const stepLabel = t(`stepTypes.${pending.stepType}`, { defaultValue: pending.stepType });
        const approver = pending.approver?.fullName;
        const tip = approver ? `${stepLabel} · ${approver}` : stepLabel;
        return (
          <Tooltip title={tip}>
            <div className="adt__user-info">
              <span className="adt__date">{stepLabel}</span>
              {approver && <span className="adt__user-email">{approver}</span>}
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
      width: 96,
      render: (_, record) => (
        <div className="adt__actions">
          <ConfirmAction tooltip={t('actions.view')}>
            <button type="button" className="adt__icon-btn" onClick={() => setSelectedId(record.id)}>
              <EyeOutlined />
            </button>
          </ConfirmAction>

          {record.status === REQUEST_STATUS.DRAFT && canSubmit && (
            <Tooltip title={t('actions.submit')}>
              <button type="button" className="adt__icon-btn" onClick={() => setSubmitTarget(record)}>
                <SendOutlined />
              </button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ], [t, canSubmit]);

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

      <Modal
        title={submitTarget ? t('actions.confirmSubmit', { title: submitTarget.title }) : ''}
        open={Boolean(submitTarget)}
        onCancel={() => setSubmitTarget(null)}
        onOk={handleConfirmSubmit}
        okText={t('actions.submit')}
        confirmLoading={submitting}
        destroyOnHidden
      >
        <div className="signature-field">
          <label className="signature-field__label">
            {t('approvals.signature.label')}
            <span className="signature-field__required">*</span>
          </label>
          <SignaturePad
            value={signatureValue}
            onChange={(value) => {
              setSignatureValue(value);
              setSignatureDirty(true);
              setSignatureError(false);
            }}
          />
          {signatureError && (
            <div className="signature-field__error">{t('approvals.signature.required')}</div>
          )}
        </div>
      </Modal>
    </div>
  );
}
