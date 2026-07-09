/**
 * RequestTypeEditorPage — full-page Template Creator for a RequestType.
 * Handles both create (`/types/new`) and edit (`/types/:typeId/edit`).
 */

import { useEffect, useState } from 'react';
import { Alert, Button, Card, Input, Select, Switch, message } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../../../../constants/queryKeys';
import { getRequestCategoryById } from '../../../../services/requestCategoriesService';
import {
  getRequestTypeById,
  createRequestType,
  updateRequestType,
} from '../../../../services/requestTypesService';
import { useApprovalPresetLabels } from '../../shared/approvalPresets';
import { ROOT_TEMPLATE_DOC } from '../../shared/tiptap/template';
import TemplateEditor from '../components/TemplateEditor';
import './RequestTypeEditorPage.css';

export default function RequestTypeEditorPage({ readOnly = false }) {
  const { categoryId, typeId } = useParams();
  const isEditMode = Boolean(typeId);
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [msgApi, ctxHolder] = message.useMessage();
  const { presets, getLabel } = useApprovalPresetLabels();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [approvalChainPreset, setApprovalChainPreset] = useState(presets[1] ?? presets[0]);
  const [isActive, setIsActive] = useState(true);
  const [doc, setDoc] = useState(() => (isEditMode ? null : ROOT_TEMPLATE_DOC));
  const [fieldErrors, setFieldErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const { data: category } = useQuery({
    queryKey: queryKeys.requestCategories.detail(categoryId),
    queryFn:  () => getRequestCategoryById(categoryId),
    enabled:  Boolean(categoryId),
  });

  const { data: existingType } = useQuery({
    queryKey: queryKeys.requestTypes.detail(typeId),
    queryFn:  () => getRequestTypeById(typeId),
    enabled:  isEditMode,
  });

  useEffect(() => {
    if (!existingType) return;
    setName(existingType.name);
    setDescription(existingType.description ?? '');
    setApprovalChainPreset(existingType.approvalChainPreset);
    setIsActive(existingType.isActive);
    setDoc(existingType.formTemplate);
  }, [existingType]);

  const presetOptions = presets.map((p) => ({ value: p, label: getLabel(p) }));

  async function handleSave() {
    setSaving(true);
    setFieldErrors([]);
    try {
      const payload = {
        name:                name.trim(),
        description:         description.trim() ? description.trim() : null,
        approvalChainPreset,
        isActive,
        formTemplate:        doc,
        ...(!isEditMode && { categoryId }),
      };

      if (isEditMode) {
        await updateRequestType(typeId, payload);
      } else {
        await createRequestType(payload);
      }

      msgApi.success(isEditMode ? t('catalog.typeUpdated') : t('catalog.typeCreated'));
      queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.detail(categoryId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.catalog });
      queryClient.invalidateQueries({ queryKey: queryKeys.requestTypes.root });
      navigate(`/admin/request-catalog/${categoryId}`);
    } catch (err) {
      const fields = err?.response?.data?.error?.fields;
      if (fields?.length) {
        setFieldErrors(fields);
      } else {
        msgApi.error(err?.response?.data?.error?.message ?? t('error.saveTypeFailed'));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="req-type-editor">
      {ctxHolder}

      <div className="req-type-editor__topbar">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/admin/request-catalog/${categoryId}`)}>
          {t('catalog.template.back')}
        </Button>

        <Input
          className="req-type-editor__name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('catalog.template.typeNamePlaceholder')}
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
            onClick={() => navigate(`/admin/request-catalog/${categoryId}/types/${typeId}/edit`)}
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
          disabled={readOnly}
        />
      </div>

      {fieldErrors.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="req-type-editor__errors"
          message={t('catalog.template.validationIssues')}
          description={
            <ul>
              {fieldErrors.map((f) => (
                <li key={f.field}>{f.field}: {f.message}</li>
              ))}
            </ul>
          }
        />
      )}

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
