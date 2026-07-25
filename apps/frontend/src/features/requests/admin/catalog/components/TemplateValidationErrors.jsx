import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import { extractVariables } from '../../../shared/tiptap/template';

/** Maps a schema field path to a translated label for the error list. */
const FIELD_LABEL_KEYS = {
  name:                'catalog.name',
  description:         'catalog.description',
  categoryId:          'catalog.template.fieldCategory',
  approvalChainPreset: 'catalog.preset',
  formTemplate:        'catalog.template.fieldTemplate',
};

/** TemplateValidationErrors — inline field-error list for RequestTypeEditorPage's save flow. */
export default function TemplateValidationErrors({ fieldErrors, doc }) {
  const { t } = useTranslation('requests');

  if (fieldErrors.length === 0) return null;

  return (
    <Alert
      type="error"
      showIcon
      className="req-type-editor__errors"
      title={t('catalog.template.validationIssues')}
      description={
        <ul>
          {fieldErrors.map((f) => {
            const code = f.code ?? f.message;
            const message = t(`catalog.template.validationCodes.${code}`, { defaultValue: code });
            // Doc-level issues (no variable exists yet to inspect) render
            // as a plain sentence, not "{field}: {message}".
            if (f.field === '__document__') {
              return <li key={code}>{message}</li>;
            }
            // Schema-level fields (name/description/etc.) resolve via the static
            // map; a template variable's own name isn't in there, so fall back to
            // looking it up in the doc the admin is actively editing.
            const variableLabel = doc ? extractVariables(doc).find((v) => v.name === f.field)?.label : null;
            const fieldLabel = variableLabel ?? t(FIELD_LABEL_KEYS[f.field] ?? '', { defaultValue: f.field });
            return <li key={`${f.field}-${code}`}>{fieldLabel}: {message}</li>;
          })}
        </ul>
      }
    />
  );
}
