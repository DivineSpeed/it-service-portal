/**
 * DynamicRequestForm — renders an Ant Design form by walking a request
 * type's TipTap template for its Variable nodes. Only fields owned by
 * `activeOwner` (the current filler's role) render as active inputs; every
 * other Variable renders read-only, for context — same as a physical form
 * passed hand to hand, anyone in the chain can see the whole page but only
 * fills their own section (ownership is enforced server-side regardless).
 */

import { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Checkbox, Button, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import SignaturePad from '../../../components/SignaturePad/SignaturePad';
import { extractVariables, formatVariableValue } from './tiptap/template';
import './DynamicRequestForm.css';

const PREFILL_MAP = {
  fullName:   'fullName',
  department: 'department',
  service:    'department',
  jobTitle:   'jobTitle',
  email:      'email',
  subsidiary: 'subsidiary',
};

/** Prefill sources that are computed by the server at submit time — never a
 * client-editable input, just an informational preview client-side. */
const COMPUTED_PREFILLS = new Set(['submissionDate']);

function computedPreviewValue(prefill) {
  if (prefill === 'submissionDate') return new Date().toISOString().slice(0, 10);
  return null;
}

function buildInitialValues(variables, user, initialValues = {}) {
  const values = { ...initialValues };

  for (const v of variables) {
    if (values[v.name] !== undefined) continue;
    const userKey = v.prefill ? PREFILL_MAP[v.prefill] : null;
    if (userKey && user?.[userKey]) {
      values[v.name] = user[userKey];
    }
  }

  return values;
}

function renderField(variable) {
  switch (variable.type) {
    case 'multiline':
      return <Input.TextArea rows={4} />;
    case 'dropdown':
      return (
        <Select options={(variable.options ?? []).map((o) => ({ value: o.value, label: o.label }))} />
      );
    case 'date':
      return <Input type="date" />;
    case 'number':
      return <InputNumber style={{ width: '100%' }} />;
    case 'checkbox':
      return <Checkbox>{variable.label}</Checkbox>;
    case 'signature':
      return <SignaturePad />;
    default:
      return <Input />;
  }
}

function formatReadOnlyValue(value, variable) {
  if (variable.type === 'signature') return value ? '✓' : null;
  return formatVariableValue(variable, value);
}

export default function DynamicRequestForm({
  formTemplate,
  activeOwner = 'REQUESTER',
  formData = {},
  user,
  initialValues,
  onValuesChange,
  onSaveDraft,
  onSubmit,
  submitting = false,
  canSubmit = true,
  labels = {},
  form: externalForm,
}) {
  const { t } = useTranslation('requests');
  const [internalForm] = Form.useForm();
  const form = externalForm ?? internalForm;
  const variables = extractVariables(formTemplate);

  useEffect(() => {
    const values = buildInitialValues(variables, user, initialValues);
    form.setFieldsValue(values);

    const previewValues = { ...values };
    for (const v of variables) {
      if (COMPUTED_PREFILLS.has(v.prefill)) previewValues[v.name] = computedPreviewValue(v.prefill);
    }
    onValuesChange?.(previewValues);
    // Re-seed only when the template or the signed-in user actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, formTemplate, user]);

  async function handleFinish(values) {
    await onSubmit?.(values);
  }

  async function handleDraft() {
    const values = await form.validateFields().catch(() => form.getFieldsValue());
    await onSaveDraft?.(values);
  }

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleFinish}
      onValuesChange={(_, all) => onValuesChange?.(all)}
    >
      {variables.map((variable) => {
        if (COMPUTED_PREFILLS.has(variable.prefill)) {
          return (
            <div key={variable.name} className="dyn-form__readonly dyn-form__readonly--computed">
              <span className="dyn-form__readonly-label">{variable.label}</span>
              <span className="dyn-form__readonly-value">
                {computedPreviewValue(variable.prefill)} · {t('new.autoSetAtSubmit')}
              </span>
            </div>
          );
        }

        if (variable.owner !== activeOwner) {
          const value = formatReadOnlyValue(formData?.[variable.name], variable);
          return (
            <div key={variable.name} className="dyn-form__readonly">
              <span className="dyn-form__readonly-label">{variable.label}</span>
              <span className="dyn-form__readonly-value">
                {value ?? t('new.notYetFilled', { role: t(`stepTypes.${variable.owner}`) })}
              </span>
            </div>
          );
        }

        return (
          <Form.Item
            key={variable.name}
            name={variable.name}
            label={variable.type === 'checkbox' ? undefined : variable.label}
            valuePropName={variable.type === 'checkbox' ? 'checked' : 'value'}
            rules={variable.required ? [{ required: true, message: t('new.fieldRequired', { label: variable.label }) }] : []}
          >
            {renderField(variable)}
          </Form.Item>
        );
      })}

      {(onSaveDraft || onSubmit) && (
        <Space>
          {onSaveDraft && (
            <Button onClick={handleDraft} disabled={submitting}>
              {labels.saveDraft ?? 'Save draft'}
            </Button>
          )}
          {onSubmit && (
            <Button type="primary" htmlType="submit" loading={submitting} disabled={!canSubmit}>
              {labels.submit ?? 'Submit request'}
            </Button>
          )}
        </Space>
      )}
    </Form>
  );
}
