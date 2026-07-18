/**
 * NewRequestPage — pick a type, fill dynamic form, save draft or submit.
 */

import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Row, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';

import DynamicRequestForm from '../../shared/DynamicRequestForm';
import DocumentPreview from '../../shared/DocumentPreview';
import SignaturePad from '../../../../components/SignaturePad/SignaturePad';
import RequestCategoryCards from '../../admin/components/RequestCategoryCards';
import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { getRequestCatalog } from '../../../../services/requestCategoriesService';
import { getRequestTypeById } from '../../../../services/requestTypesService';
import { createRequest } from '../../../../services/requestsService';
import { saveSignature } from '../../../../services/signaturesService';
import { isExemptFromLineManager } from '../../../../constants/requestRouting';
import '../../admin/pages/RequestCatalog.css';
import '../../../../components/SignaturePad/SignatureField.css';
import '../../shared/SplitScreenPreview.css';

const { Title, Paragraph } = Typography;

function useRequestsBasePath() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/manager')) return '/manager/requests';
  if (pathname.startsWith('/admin')) return '/admin/my-requests';
  return '/employee/requests';
}

export default function NewRequestPage() {
  const { categoryId, typeId } = useParams();
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const basePath = useRequestsBasePath();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  // Mirrors MyRequestsPage.jsx's guard — a deactivated manager blocks
  // submission the same as no manager at all (backend's MANAGER_INACTIVE).
  const managerInactive = Boolean(user?.managerId) && user?.manager?.isActive === false;
  const canSubmit = (Boolean(user?.managerId) && !managerInactive) || isExemptFromLineManager(user?.jobTitle);
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [liveFormData, setLiveFormData] = useState({});
  const [signatureValue, setSignatureValue] = useState(null);
  const [signatureDirty, setSignatureDirty] = useState(false);
  const [signatureError, setSignatureError] = useState(false);

  useEffect(() => {
    setSignatureValue(user?.signatureImage ?? null);
    setSignatureDirty(false);
  }, [user?.signatureImage]);

  const { data: catalog = [], isLoading: catalogLoading } = useQuery({
    queryKey: queryKeys.requestCategories.catalog,
    queryFn:  getRequestCatalog,
    enabled:  !typeId,
  });

  const { data: requestType, isLoading: typeLoading } = useQuery({
    queryKey: queryKeys.requestTypes.detail(typeId),
    queryFn:  () => getRequestTypeById(typeId),
    enabled:  Boolean(typeId),
  });

  const selectedCategory = useMemo(
    () => catalog.find((cat) => cat.id === categoryId),
    [catalog, categoryId],
  );
  const typesInCategory = selectedCategory?.requestTypes ?? [];


  async function persist(formData, submit) {
    if (submit && !signatureValue) {
      setSignatureError(true);
      return;
    }

    setSubmitting(true);
    try {
      // Signing only happens at actual submission — a draft save never
      // requires or touches the signature. Redrawing updates the saved
      // default first; the create/submit call itself never carries a
      // signature payload, the backend snapshots the current default.
      if (submit && signatureDirty) {
        const { url } = await saveSignature(signatureValue);
        updateUser({ signatureImage: url });
      }

      await run(
        () => createRequest({ requestTypeId: typeId, formData, submit }),
        {
          successMsg: submit ? t('new.submitted') : t('new.draftSaved'),
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.requests.root });
            // A real submission changes the dashboard's total/byStatus/trend
            // figures — see the same note in RequestsQueuePage.jsx's refreshRequests.
            if (submit) queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin });
            navigate(basePath);
          },
        },
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!canSubmit) {
    return (
      <div style={{ padding: 24 }}>
        {ctxHolder}
        <Alert
          type="warning"
          title={managerInactive ? t('managerInactiveBanner') : t('noManagerBanner')}
          showIcon
        />
        <Link to={basePath} style={{ display: 'inline-block', marginTop: 16 }}>
          <Button icon={<ArrowLeftOutlined />}>{t('new.back')}</Button>
        </Link>
      </div>
    );
  }

  if (!categoryId) {
    return (
      <div style={{ padding: 24 }}>
        {ctxHolder}
        <SpaceBetweenHeader title={t('new.pickCategory')} backTo={basePath} t={t} />
        <div style={{ marginTop: 16 }}>
          <RequestCategoryCards
            categories={catalog}
            loading={catalogLoading}
            onNavigate={(catId) => navigate(`${basePath}/new/${catId}`)}
          />
        </div>
      </div>
    );
  }

  if (!typeId) {
    return (
      <div style={{ padding: 24 }}>
        {ctxHolder}
        <SpaceBetweenHeader
          title={selectedCategory?.name ?? t('new.pickType')}
          backTo={`${basePath}/new`}
          backLabelKey="new.backToCategories"
          t={t}
        />
        <div className="req-catalog__cards" style={{ marginTop: 16 }}>
          {typesInCategory.map((rt) => (
            <Card
              key={rt.id}
              className="req-catalog__card"
              hoverable
              loading={catalogLoading}
              onClick={() => navigate(`${basePath}/new/${categoryId}/${rt.id}`)}
            >
              <Title level={5}>{rt.name}</Title>
              {rt.description && <Paragraph ellipsis={{ rows: 2 }} type="secondary">{rt.description}</Paragraph>}
            </Card>
          ))}
        </div>
        {!catalogLoading && typesInCategory.length === 0 && (
          <Paragraph type="secondary" style={{ marginTop: 16 }}>{t('new.noTypesInCategory')}</Paragraph>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      {ctxHolder}
      <SpaceBetweenHeader
        title={requestType?.name ?? t('new.fillForm')}
        backTo={`${basePath}/new/${categoryId}`}
        t={t}
      />
      {typeLoading || !requestType ? (
        <Card loading style={{ marginTop: 16 }} />
      ) : (
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={24} lg={12}>
            <Card>
              {requestType.description && <Paragraph>{requestType.description}</Paragraph>}
              <DynamicRequestForm
                formTemplate={requestType.formTemplate}
                activeOwners={['REQUESTER', ...(requestType.selfMatchedOwners ?? [])]}
                formData={liveFormData}
                user={user}
                onValuesChange={setLiveFormData}
                submitting={submitting}
                canSubmit={canSubmit}
                onSaveDraft={(formData) => persist(formData, false)}
                onSubmit={(formData) => persist(formData, true)}
                labels={{
                  saveDraft:    t('actions.saveDraft'),
                  submit:       t('actions.submitRequest'),
                }}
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
              </DynamicRequestForm>
            </Card>
          </Col>
          <Col xs={24} lg={12} className="req-preview-col--sticky">
            <Card title={t('new.preview')}>
              <DocumentPreview
                formTemplate={requestType.formTemplate}
                formData={liveFormData}
                chainPreset={requestType.approvalChainPreset}
                requesterName={user?.fullName}
                requesterJobTitle={user?.jobTitle}
                requesterCin={user?.cin}
                employeeSignatureImage={signatureValue}
                showEmployeeRow
              />
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}

function SpaceBetweenHeader({ title, backTo, backLabelKey = 'new.back', t }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Link to={backTo}>
        <Button icon={<ArrowLeftOutlined />}>{t(backLabelKey)}</Button>
      </Link>
      <Title level={3} style={{ margin: 0 }}>{title}</Title>
    </div>
  );
}
