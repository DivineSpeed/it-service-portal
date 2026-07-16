/**
 * RootTemplateEditorPage — dispatcher-only editor for the singleton starter
 * template new request types are created from (e.g. swapping the letterhead
 * logo once instead of re-adding it to every new type). Editing it only
 * affects types created afterward — existing types already snapshot their
 * own formTemplate independently.
 */

import { useEffect, useState } from 'react';
import { Alert, Button, message } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../../../../constants/queryKeys';
import { extractVariables } from '../../shared/tiptap/template';
import { getRootTemplate, updateRootTemplate } from '../../../../services/rootTemplateService';
import TemplateEditor from '../components/TemplateEditor';
import './RequestTypeEditorPage.css';

export default function RootTemplateEditorPage() {
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [msgApi, ctxHolder] = message.useMessage();

  const [doc, setDoc] = useState(null);
  const [fieldErrors, setFieldErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const { data: rootTemplate } = useQuery({
    queryKey: queryKeys.rootTemplate,
    queryFn:  getRootTemplate,
  });

  useEffect(() => {
    if (rootTemplate) setDoc(rootTemplate);
  }, [rootTemplate]);

  async function handleSave() {
    setSaving(true);
    setFieldErrors([]);
    try {
      await updateRootTemplate(doc);
      msgApi.success(t('catalog.rootTemplate.saved'));
      queryClient.invalidateQueries({ queryKey: queryKeys.rootTemplate });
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
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/request-catalog')}>
          {t('catalog.template.back')}
        </Button>

        <span className="req-type-editor__name">{t('catalog.rootTemplate.title')}</span>

        <Button type="primary" loading={saving} onClick={handleSave}>
          {t('catalog.save')}
        </Button>
      </div>

      <Alert type="info" showIcon message={t('catalog.rootTemplate.hint')} />

      {fieldErrors.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="req-type-editor__errors"
          message={t('catalog.template.validationIssues')}
          description={
            <ul>
              {fieldErrors.map((f) => {
                const code = f.code ?? f.message;
                const message = t(`catalog.template.validationCodes.${code}`, { defaultValue: code });
                if (f.field === '__document__') {
                  return <li key={code}>{message}</li>;
                }
                const variableLabel = doc ? extractVariables(doc).find((v) => v.name === f.field)?.label : null;
                return <li key={`${f.field}-${code}`}>{variableLabel ?? f.field}: {message}</li>;
              })}
            </ul>
          }
        />
      )}

      {doc && (
        <TemplateEditor content={doc} onChange={setDoc} chainPreset="NONE" />
      )}
    </div>
  );
}
