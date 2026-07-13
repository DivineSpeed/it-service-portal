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
import { useApiAction } from '../../../../hooks/useApiAction';
import useAuthStore from '../../../../store/authStore';
import { queryKeys } from '../../../../constants/queryKeys';
import { getRequestCatalog } from '../../../../services/requestCategoriesService';
import { getRequestTypeById } from '../../../../services/requestTypesService';
import { createRequest } from '../../../../services/requestsService';
import { saveSignature } from '../../../../services/signaturesService';
import '../../../../components/SignaturePad/SignatureField.css';

const { Title, Paragraph } = Typography;

function useBasePath() {
  const { pathname } = useLocation();
  return pathname.startsWith('/manager') ? '/manager' : '/employee';
}

export default function NewRequestPage() {
  const { typeId } = useParams();
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const basePath = useBasePath();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const canSubmit = Boolean(user?.managerId);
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

  const flatTypes = useMemo(
    () => catalog.flatMap((cat) => (cat.requestTypes ?? []).map((rt) => ({ ...rt, categoryName: cat.name }))),
    [catalog],
  );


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
            navigate(`${basePath}/requests`);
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
        <Alert type="warning" message={t('noManagerBanner')} showIcon />
        <Link to={`${basePath}/requests`} style={{ display: 'inline-block', marginTop: 16 }}>
          <Button icon={<ArrowLeftOutlined />}>{t('new.back')}</Button>
        </Link>
      </div>
    );
  }

  if (!typeId) {
    return (
      <div style={{ padding: 24 }}>
        {ctxHolder}
        <SpaceBetweenHeader title={t('new.pickType')} backTo={`${basePath}/requests`} t={t} />
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {flatTypes.map((rt) => (
            <Col key={rt.id} xs={24} sm={12} lg={8}>
              <Card
                hoverable
                loading={catalogLoading}
                onClick={() => navigate(`${basePath}/requests/new/${rt.id}`)}
              >
                <Title level={5}>{rt.name}</Title>
                <Paragraph type="secondary">{rt.categoryName}</Paragraph>
                {rt.description && <Paragraph ellipsis={{ rows: 2 }}>{rt.description}</Paragraph>}
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      {ctxHolder}
      <SpaceBetweenHeader title={requestType?.name ?? t('new.fillForm')} backTo={`${basePath}/requests/new`} t={t} />
      {typeLoading || !requestType ? (
        <Card loading style={{ marginTop: 16 }} />
      ) : (
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={24} lg={12}>
            <Card>
              {requestType.description && <Paragraph>{requestType.description}</Paragraph>}
              <DynamicRequestForm
                formTemplate={requestType.formTemplate}
                activeOwner="REQUESTER"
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
          <Col xs={24} lg={12}>
            <Card title={t('new.preview')}>
              <DocumentPreview
                formTemplate={requestType.formTemplate}
                formData={liveFormData}
                chainPreset={requestType.approvalChainPreset}
                requesterName={user?.fullName}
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

function SpaceBetweenHeader({ title, backTo, t }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Link to={backTo}>
        <Button icon={<ArrowLeftOutlined />}>{t('new.back')}</Button>
      </Link>
      <Title level={3} style={{ margin: 0 }}>{title}</Title>
    </div>
  );
}
