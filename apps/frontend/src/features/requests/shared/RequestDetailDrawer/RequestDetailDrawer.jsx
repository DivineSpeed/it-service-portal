/**
 * RequestDetailDrawer — rich detail panel for requests.
 */

import { memo, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Drawer,
  Form,
  Input,
  Modal,
  Row,
  Space,
  Typography,
} from 'antd';
import { FilePdfOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { isAdminManager as checkIsAdminManager, hasRole, ROLES } from '../../../../constants/roles';
import { REQUEST_STATUS } from '../../../../constants/requests/requestStatus';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import SignaturePad from '../../../../components/SignaturePad/SignaturePad';
import { formatDate } from '../../../../utils/format';
import {
  getRequestById,
  approveRequest,
  rejectRequest,
  getRequestPdfBlob,
} from '../../../../services/requests/requestsService';
import { saveSignature } from '../../../../services/signaturesService';
import DocumentPreview from '../components/DocumentPreview';
import DynamicRequestForm from '../components/DynamicRequestForm';

import RequestDrawerHeader from './RequestDrawerHeader';
import RequestApprovalTimeline from './RequestApprovalTimeline';
import '../../../../components/SignaturePad/SignatureField.css';
import '../components/SplitScreenPreview.css';
import './RequestDetailDrawer.css';

// Mirrors the backend's PDF_ELIGIBLE_STATUSES (requests.service.js) — a PDF
// only ever exists once a request has actually been approved.
const PDF_ELIGIBLE_STATUSES = [
  REQUEST_STATUS.APPROVED, REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED, REQUEST_STATUS.REJECTED,
];

// Stable reference for the `request?.formData` fallback — a fresh `{}`
// literal on every render would give `previewFormData`'s useMemo a
// dependency that "changes every render", defeating the memoization.
const EMPTY_FORM_DATA = {};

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
  const updateUser = useAuthStore((s) => s.updateUser);
  const isAdminManager = checkIsAdminManager(user?.role);
  // Whether "the queue" means anything to this viewer — a plain IT admin or
  // an AdminManager both have queue access; an employee/manager viewing
  // their own request (MyRequestsPage) or a decided approval (History)
  // never does, so fulfillmentHint below picks neutral wording for them
  // instead of queue-specific phrasing they can't act on anyway.
  const hasQueueAccess = hasRole(user?.role, ROLES.IT_ADMINISTRATOR);
  const run = useApiAction(msgApi);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectForm] = Form.useForm();
  const [approveForm] = Form.useForm();
  const [approveDynForm] = Form.useForm();
  const [approveFieldValues, setApproveFieldValues] = useState({});
  const [signatureValue, setSignatureValue] = useState(null);
  const [signatureDirty, setSignatureDirty] = useState(false);
  const [signatureError, setSignatureError] = useState(false);
  const [rejectSignatureValue, setRejectSignatureValue] = useState(null);
  const [rejectSignatureDirty, setRejectSignatureDirty] = useState(false);
  const [rejectSignatureError, setRejectSignatureError] = useState(false);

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
    if (approveOpen) {
      approveForm.resetFields();
      setApproveFieldValues({});
      // Pre-fill from the approver's saved default signature — they can keep
      // it as-is or redraw, which updates their default for next time.
      setSignatureValue(user?.signatureImage ?? null);
      setSignatureDirty(false);
      setSignatureError(false);
    }
  }, [approveOpen, approveForm, user?.signatureImage]);

  useEffect(() => {
    if (rejectOpen) {
      rejectForm.resetFields();
      setRejectSignatureValue(user?.signatureImage ?? null);
      setRejectSignatureDirty(false);
      setRejectSignatureError(false);
    }
  }, [rejectOpen, rejectForm, user?.signatureImage]);

  const pendingStep = useMemo(
    () => request?.approvalSteps?.find((s) => s.status === 'PENDING'),
    [request],
  );

  const canAct = showApprovalActions
    && request?.status === REQUEST_STATUS.SUBMITTED
    && pendingStep?.approver?.id === user?.id;

  const templateDoc = request?.templateSnapshot ?? request?.requestType?.formTemplate;
  const formData = request?.formData ?? EMPTY_FORM_DATA;
  // Legacy (pre-6B) request types still carry the old flat `{ fields: [...] }`
  // shape — guard against generateHTML() choking on a non-TipTap document.
  const hasTiptapDoc = templateDoc?.type === 'doc';

  const previewFormData = useMemo(
    () => ({ ...formData, ...approveFieldValues }),
    [formData, approveFieldValues],
  );

  const fulfillmentHint = useMemo(() => {
    if (!showFulfillmentContext || !request) return null;

    const { status, assignee, requester } = request;
    const isAssignee = assignee?.id === user?.id;
    const routing = requester?.subsidiary && requester?.site
      ? `${requester.subsidiary} / ${requester.site}`
      : null;

    if (status === REQUEST_STATUS.SUBMITTED) return t('detail.fulfillmentHint.pendingApproval');
    if (status === REQUEST_STATUS.APPROVED && !assignee) {
      if (!hasQueueAccess) return t('detail.fulfillmentHint.awaitingAssignmentGeneric');
      return routing
        ? t('detail.fulfillmentHint.awaitingAssignmentRoute', { routing })
        : t('detail.fulfillmentHint.awaitingAssignment');
    }
    if (status === REQUEST_STATUS.APPROVED && assignee && !isAssignee && !isAdminManager) {
      return hasQueueAccess
        ? t('detail.fulfillmentHint.assignedToOther', { name: assignee.fullName })
        : t('detail.fulfillmentHint.assignedToOtherGeneric', { name: assignee.fullName });
    }
    if (status === REQUEST_STATUS.APPROVED && assignee && isAssignee) return t('detail.fulfillmentHint.canStart');
    if (status === REQUEST_STATUS.IN_PROGRESS && assignee && !isAssignee && !isAdminManager) {
      return hasQueueAccess
        ? t('detail.fulfillmentHint.inProgressOther', { name: assignee.fullName })
        : t('detail.fulfillmentHint.inProgressOtherGeneric', { name: assignee.fullName });
    }
    if (status === REQUEST_STATUS.IN_PROGRESS && assignee && isAssignee) return t('detail.fulfillmentHint.canComplete');
    if (status === REQUEST_STATUS.COMPLETED) return t('detail.fulfillmentHint.completed');
    if (status === REQUEST_STATUS.REJECTED) return t('detail.fulfillmentHint.rejected');
    return null;
  }, [showFulfillmentContext, request, user?.id, isAdminManager, hasQueueAccess, t]);

  const currentStepLabel = useMemo(() => {
    const pending = request?.approvalSteps?.find((s) => s.status === 'PENDING');
    if (!pending) return '—';
    const step = t(`stepTypes.${pending.stepType}`, { defaultValue: pending.stepType });
    return pending.approver?.fullName ? `${step} · ${pending.approver.fullName}` : step;
  }, [request, t]);

  async function handleApprove() {
    if (!signatureValue) {
      setSignatureError(true);
      return;
    }
    const [values, ownedFieldValues] = await Promise.all([
      approveForm.validateFields(),
      hasTiptapDoc ? approveDynForm.validateFields() : Promise.resolve({}),
    ]);

    // Redrawing updates the saved default first — the actual approve call
    // never carries a signature itself, the backend snapshots the current
    // default server-side at the moment of approval.
    if (signatureDirty) {
      const { url } = await saveSignature(signatureValue);
      updateUser({ signatureImage: url });
    }

    await run(
      () => approveRequest(requestId, {
        comment:  values.comment || null,
        formData: ownedFieldValues,
      }),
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
    if (!rejectSignatureValue) {
      setRejectSignatureError(true);
      return;
    }
    const values = await rejectForm.validateFields();

    // Same as approve: redrawing updates the saved default first, the actual
    // reject call never carries a signature itself — the backend snapshots
    // the current default server-side at the moment of rejection.
    if (rejectSignatureDirty) {
      const { url } = await saveSignature(rejectSignatureValue);
      updateUser({ signatureImage: url });
    }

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

  async function handleDownloadPdf() {
    if (!request) return;
    try {
      const blob = await getRequestPdfBlob(request.id);
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
      // Give the new tab time to actually load the object URL before revoking it.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      await refetch();
    } catch {
      msgApi?.error(t('detail.pdfFailed'));
    }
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
        extra={(
          <Space>
            {request && PDF_ELIGIBLE_STATUSES.includes(request.status) && (
              // Always reads "Download PDF" — clicking is safe even before
              // pdfGeneratedAt is set, since the lazy GET path generates it
              // on the spot (also the retry mechanism if a background
              // generation attempt is still running or already gave up).
              <Button icon={<FilePdfOutlined />} onClick={handleDownloadPdf}>
                {t('detail.downloadPdf')}
              </Button>
            )}
            {canAct && (
              <>
                <Button danger onClick={() => setRejectOpen(true)}>
                  {t('approvals.reject')}
                </Button>
                <Button type="primary" onClick={() => setApproveOpen(true)}>
                  {t('approvals.approve')}
                </Button>
              </>
            )}
          </Space>
        )}
      >
        {request && (
          <>
            <RequestDrawerHeader request={request} t={t} />

            <div className="rdd__requester">
              <span className="rdd__requester-name">{request.requester?.fullName}</span>
              <span className="rdd__requester-meta">
                {[
                  request.requester?.department,
                  request.requester?.subsidiary && request.requester?.site
                    ? `${request.requester.subsidiary} / ${request.requester.site}`
                    : null,
                ].filter(Boolean).join(' · ')}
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

            {hasTiptapDoc && (
              <div className="rdd__section">
                <h3 className="rdd__section-title">{t('detail.formData')}</h3>
                <DocumentPreview
                  formTemplate={templateDoc}
                  formData={formData}
                  approvalSteps={request.approvalSteps}
                  chainPreset={request.requestType?.approvalChainPreset}
                  requesterName={request.requester?.fullName}
                  requesterJobTitle={request.requester?.jobTitle}
                  requesterCin={request.requester?.cin}
                  submittedAt={request.submittedAt}
                  employeeSignatureImage={request.employeeSignatureImage}
                  requestId={request.id}
                  requestStatus={request.status}
                />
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
        width="min(1440px, 94vw)"
        style={{ top: 24 }}
        className="rdd__approve-modal"
        destroyOnHidden
      >
        {approveOpen && pendingStep && (
          <Row gutter={20}>
            <Col xs={24} lg={9}>
              <Card size="small" className="rdd__approve-card">
                {hasTiptapDoc && (
                  <>
                    <Typography.Title level={5} className="rdd__approve-subheading">
                      {t('approvals.yourResponse')}
                    </Typography.Title>
                    <DynamicRequestForm
                      formTemplate={templateDoc}
                      activeOwner={pendingStep.stepType}
                      showSelfApprovalBanner={false}
                      formData={formData}
                      user={user}
                      initialValues={formData}
                      onValuesChange={setApproveFieldValues}
                      form={approveDynForm}
                    />
                    <div className="rdd__approve-divider" />
                  </>
                )}
                <Typography.Title level={5} className="rdd__approve-subheading">
                  {t('approvals.signOff')}
                </Typography.Title>
                <Form form={approveForm} layout="vertical">
                  <Form.Item name="comment" label={t('approvals.commentOptional')}>
                    <Input.TextArea rows={3} />
                  </Form.Item>
                </Form>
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
              </Card>
            </Col>
            <Col xs={24} lg={15} className="req-preview-col--sticky">
              <Card size="small" title={t('new.preview')} className="rdd__approve-card">
                {hasTiptapDoc && (
                  <DocumentPreview
                    formTemplate={templateDoc}
                    formData={previewFormData}
                    approvalSteps={request.approvalSteps}
                    chainPreset={request.requestType?.approvalChainPreset}
                    requesterName={request.requester?.fullName}
                    requesterJobTitle={request.requester?.jobTitle}
                    requesterCin={request.requester?.cin}
                    submittedAt={request.submittedAt}
                    employeeSignatureImage={request.employeeSignatureImage}
                    requestId={request.id}
                    requestStatus={request.status}
                  />
                )}
              </Card>
            </Col>
          </Row>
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
          <>
            <Form form={rejectForm} layout="vertical">
              <Form.Item
                name="comment"
                label={t('approvals.commentRequired')}
                rules={[{ required: true, message: t('approvals.commentRequired') }]}
              >
                <Input.TextArea rows={3} />
              </Form.Item>
            </Form>
            <div className="signature-field">
              <label className="signature-field__label">
                {t('approvals.signature.label')}
                <span className="signature-field__required">*</span>
              </label>
              <SignaturePad
                value={rejectSignatureValue}
                onChange={(value) => {
                  setRejectSignatureValue(value);
                  setRejectSignatureDirty(true);
                  setRejectSignatureError(false);
                }}
              />
              {rejectSignatureError && (
                <div className="signature-field__error">{t('approvals.signature.required')}</div>
              )}
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

export default memo(RequestDetailDrawer);
