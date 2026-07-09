/**
 * RequestDetailDrawer — rich detail panel for requests.
 */

import { memo, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Drawer,
  Form,
  Input,
  Modal,
  Space,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { DISPATCHER_TITLE } from '../../../../constants/requestRouting';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import { formatDate } from '../../../../utils/format';
import {
  getRequestById,
  approveRequest,
  rejectRequest,
} from '../../../../services/requestsService';

import RequestDrawerHeader from './RequestDrawerHeader';
import RequestApprovalTimeline from './RequestApprovalTimeline';
import './RequestDetailDrawer.css';

function formatFieldValue(value, type) {
  if (value === undefined || value === null || value === '') return '—';
  if (type === 'checkbox') return value ? '✓' : '—';
  return String(value);
}

function RequestDetailDrawer({
  requestId,
  open,
  onClose,
  onUpdated,
  msgApi,
  showApprovalActions = true,
  showFulfillmentContext = false,
}) {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isDispatcher = user?.jobTitle === DISPATCHER_TITLE;
  const run = useApiAction(msgApi);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectForm] = Form.useForm();
  const [approveForm] = Form.useForm();

  const { data: request, isLoading, refetch } = useQuery({
    queryKey: queryKeys.requests.detail(requestId),
    queryFn:  () => getRequestById(requestId),
    enabled:  open && Boolean(requestId),
  });

  useEffect(() => {
    if (!open) {
      setRejectOpen(false);
      setApproveOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (approveOpen) approveForm.resetFields();
  }, [approveOpen, approveForm]);

  useEffect(() => {
    if (rejectOpen) rejectForm.resetFields();
  }, [rejectOpen, rejectForm]);

  const pendingStep = useMemo(
    () => request?.approvalSteps?.find((s) => s.status === 'PENDING'),
    [request],
  );

  const canAct = showApprovalActions
    && request?.status === 'SUBMITTED'
    && pendingStep?.approver?.id === user?.id;

  const formFields = request?.requestType?.formTemplate?.fields ?? [];
  const formData = request?.formData ?? {};

  const fulfillmentHint = useMemo(() => {
    if (!showFulfillmentContext || !request) return null;

    const { status, assignee, requester } = request;
    const isAssignee = assignee?.id === user?.id;
    const routing = requester?.subsidiary && requester?.site
      ? `${requester.subsidiary} / ${requester.site}`
      : null;

    if (status === 'SUBMITTED') return t('detail.fulfillmentHint.pendingApproval');
    if (status === 'APPROVED' && !assignee) {
      return routing
        ? t('detail.fulfillmentHint.awaitingAssignmentRoute', { routing })
        : t('detail.fulfillmentHint.awaitingAssignment');
    }
    if (status === 'APPROVED' && assignee && !isAssignee && !isDispatcher) {
      return t('detail.fulfillmentHint.assignedToOther', { name: assignee.fullName });
    }
    if (status === 'APPROVED' && assignee && isAssignee) return t('detail.fulfillmentHint.canStart');
    if (status === 'IN_PROGRESS' && assignee && !isAssignee && !isDispatcher) {
      return t('detail.fulfillmentHint.inProgressOther', { name: assignee.fullName });
    }
    if (status === 'IN_PROGRESS' && assignee && isAssignee) return t('detail.fulfillmentHint.canComplete');
    if (status === 'COMPLETED') return t('detail.fulfillmentHint.completed');
    if (status === 'REJECTED') return t('detail.fulfillmentHint.rejected');
    return null;
  }, [showFulfillmentContext, request, user?.id, isDispatcher, t]);

  const currentStepLabel = useMemo(() => {
    const pending = request?.approvalSteps?.find((s) => s.status === 'PENDING');
    if (!pending) return '—';
    const step = t(`stepTypes.${pending.stepType}`, { defaultValue: pending.stepType });
    return pending.approver?.fullName ? `${step} · ${pending.approver.fullName}` : step;
  }, [request, t]);

  async function handleApprove() {
    const values = await approveForm.validateFields();
    await run(
      () => approveRequest(requestId, { comment: values.comment || null }),
      {
        successMsg: t('approvals.approved'),
        onSuccess:  () => {
          setApproveOpen(false);
          refetch();
          onUpdated?.();
        },
      },
    );
  }

  async function handleReject() {
    const values = await rejectForm.validateFields();
    await run(
      () => rejectRequest(requestId, { comment: values.comment }),
      {
        successMsg: t('approvals.rejected'),
        onSuccess:  () => {
          setRejectOpen(false);
          refetch();
          onUpdated?.();
        },
      },
    );
  }

  return (
    <>
      <Drawer
        title={t('detail.title')}
        open={open}
        onClose={onClose}
        size={580}
        loading={isLoading}
        destroyOnHidden
        extra={canAct && (
          <Space>
            <Button danger onClick={() => setRejectOpen(true)}>
              {t('approvals.reject')}
            </Button>
            <Button type="primary" onClick={() => setApproveOpen(true)}>
              {t('approvals.approve')}
            </Button>
          </Space>
        )}
      >
        {request && (
          <>
            <RequestDrawerHeader request={request} t={t} />

            <div className="rdd__requester">
              <span className="rdd__requester-name">{request.requester?.fullName}</span>
              <span className="rdd__requester-meta">
                {request.requester?.department}
                {request.requester?.subsidiary && (
                  <> · {request.requester.subsidiary} / {request.requester.site}</>
                )}
              </span>
            </div>

            {fulfillmentHint && (
              <div className="rdd__callout">{fulfillmentHint}</div>
            )}

            <RequestApprovalTimeline request={request} t={t} />

            <div className="rdd__section">
              <h3 className="rdd__section-title">{t('detail.overview')}</h3>
              <div className="rdd__stats">
                <div className="rdd__stat">
                  <span className="rdd__stat-label">{t('columns.submittedAt')}</span>
                  <span className="rdd__stat-value">
                    {request.submittedAt ? formatDate(request.submittedAt) : '—'}
                  </span>
                </div>
                <div className="rdd__stat">
                  <span className="rdd__stat-label">{t('detail.currentStep')}</span>
                  <span className="rdd__stat-value">{currentStepLabel}</span>
                </div>
                {showFulfillmentContext && (
                  <div className="rdd__stat">
                    <span className="rdd__stat-label">{t('detail.assignee')}</span>
                    <span className="rdd__stat-value">
                      {request.assignee?.fullName ?? (
                        <RequestStatusBadge status="UNASSIGNED" label={t('queue.unassigned')} />
                      )}
                    </span>
                  </div>
                )}
                <div className="rdd__stat">
                  <span className="rdd__stat-label">{t('columns.status')}</span>
                  <span className="rdd__stat-value">
                    <RequestStatusBadge status={request.status} />
                  </span>
                </div>
              </div>
            </div>

            {formFields.length > 0 && (
              <div className="rdd__section">
                <h3 className="rdd__section-title">{t('detail.formData')}</h3>
                <div className="rdd__field-list">
                  {formFields.map((field) => (
                    <div key={field.name} className="rdd__field">
                      <span className="rdd__field-label">{field.label}</span>
                      <span className="rdd__field-value">
                        {formatFieldValue(formData[field.name], field.type)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </>
        )}
      </Drawer>

      <Modal
        title={t('approvals.approveTitle')}
        open={approveOpen}
        onCancel={() => setApproveOpen(false)}
        onOk={handleApprove}
        okText={t('approvals.approve')}
        destroyOnHidden
      >
        {approveOpen && (
          <Form form={approveForm} layout="vertical">
            <Form.Item name="comment" label={t('approvals.commentOptional')}>
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        )}
      </Modal>

      <Modal
        title={t('approvals.rejectTitle')}
        open={rejectOpen}
        onCancel={() => setRejectOpen(false)}
        onOk={handleReject}
        okText={t('approvals.reject')}
        okButtonProps={{ danger: true }}
        destroyOnHidden
      >
        {rejectOpen && (
          <Form form={rejectForm} layout="vertical">
            <Form.Item
              name="comment"
              label={t('approvals.commentRequired')}
              rules={[{ required: true, message: t('approvals.commentRequired') }]}
            >
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}

export default memo(RequestDetailDrawer);
