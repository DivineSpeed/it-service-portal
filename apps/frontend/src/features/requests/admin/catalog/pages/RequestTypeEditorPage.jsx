/**
 * RequestTypeEditorPage — full-page Template Creator for a RequestType.
 * Handles both create (`/types/new`) and edit (`/types/:typeId/edit`).
 */

import { Button, Card, Input, Select, Switch, message } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { useApiAction } from '../../../../../hooks/useApiAction';
import { ROUTES } from '../../../../../constants/routes';
import { REQUEST_TYPE_NAME_MAX_LENGTH, CATALOG_DESCRIPTION_MAX_LENGTH } from '../../../../../constants/fieldLimits';
import { useRequestTypeEditorForm } from '../hooks/useRequestTypeEditorForm';
import TemplateEditor from '../components/TemplateEditor';
import TemplateValidationErrors from '../components/TemplateValidationErrors';
import '../pages/RequestCatalog.css';
import './RequestTypeEditorPage.css';

export default function RequestTypeEditorPage({ readOnly = false }) {
  const { categoryId, typeId } = useParams();
  const isEditMode = Boolean(typeId);
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);

  const {
    category,
    name, setName,
    description, setDescription,
    approvalChainPreset, setApprovalChainPreset,
    isActive, setIsActive,
    doc, setDoc,
    fieldErrors, saving,
    presetOptions,
    handleSave,
  } = useRequestTypeEditorForm({ categoryId, typeId, isEditMode, run, t });

  return (
    <div className="req-type-editor">
      {ctxHolder}

      <div className="req-type-editor__topbar">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.admin.requestCatalog.category(categoryId))}>
          {t('catalog.template.back')}
        </Button>

        <Input
          className="req-type-editor__name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('catalog.template.typeNamePlaceholder')}
          maxLength={REQUEST_TYPE_NAME_MAX_LENGTH}
          disabled={readOnly}
        />

        <Select
          className="req-type-editor__preset"
          value={approvalChainPreset}
          onChange={setApprovalChainPreset}
          options={presetOptions}
          disabled={readOnly}
        />

        <div className="req-type-editor__active">
          <span>{t('catalog.active')}</span>
          <Switch checked={isActive} onChange={setIsActive} disabled={readOnly} />
        </div>

        {readOnly ? (
          <Button
            type="primary"
            onClick={() => navigate(ROUTES.admin.requestCatalog.editType(categoryId, typeId))}
          >
            {t('catalog.edit')}
          </Button>
        ) : (
          <Button type="primary" loading={saving} onClick={handleSave}>
            {isEditMode ? t('catalog.save') : t('catalog.create')}
          </Button>
        )}
      </div>

      <div className="req-type-editor__meta">
        <span className="adt__muted">{category?.name}</span>
        <Input.TextArea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('catalog.descriptionPlaceholder')}
          maxLength={CATALOG_DESCRIPTION_MAX_LENGTH}
          disabled={readOnly}
        />
      </div>

      <TemplateValidationErrors fieldErrors={fieldErrors} doc={doc} />

      {doc ? (
        <TemplateEditor
          content={doc}
          onChange={setDoc}
          chainPreset={approvalChainPreset}
          editable={!readOnly}
        />
      ) : (
        <Card loading />
      )}
    </div>
  );
}
