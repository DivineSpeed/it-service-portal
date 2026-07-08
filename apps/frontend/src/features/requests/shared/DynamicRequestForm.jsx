/**
 * DynamicRequestForm — renders Ant Design fields from a request type formTemplate.
 */

import { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Checkbox, Button, Space } from 'antd';

const PREFILL_MAP = {
  fullName:   'fullName',
  department: 'department',
  service:    'department',
  jobTitle:   'jobTitle',
  email:      'email',
};

function buildInitialValues(fields, user, initialValues = {}) {
  const values = { ...initialValues };

  for (const field of fields) {
    if (values[field.name] !== undefined) continue;
    const userKey = field.prefill ? PREFILL_MAP[field.prefill] : null;
    if (userKey && user?.[userKey]) {
      values[field.name] = user[userKey];
    }
  }

  return values;
}

function serializeValues(values, fields) {
  return { ...values };
}

function renderField(field) {
  switch (field.type) {
    case 'textarea':
      return <Input.TextArea rows={field.rows ?? 4} placeholder={field.placeholder} />;
    case 'select':
      return (
        <Select
          placeholder={field.placeholder}
          options={(field.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
        />
      );
    case 'date':
      return <Input type="date" />;
    case 'number':
      return <InputNumber style={{ width: '100%' }} placeholder={field.placeholder} />;
    case 'checkbox':
      return <Checkbox>{field.label}</Checkbox>;
    default:
      return <Input placeholder={field.placeholder} />;
  }
}

export default function DynamicRequestForm({
  formTemplate,
  user,
  initialValues,
  onSaveDraft,
  onSubmit,
  submitting = false,
  canSubmit = true,
  labels = {},
}) {
  const [form] = Form.useForm();
  const fields = formTemplate?.fields ?? [];

  useEffect(() => {
    form.setFieldsValue(buildInitialValues(fields, user, initialValues));
  }, [form, fields, user, initialValues]);

  async function handleFinish(values) {
    const payload = serializeValues(values, fields);
    await onSubmit(payload);
  }

  async function handleDraft() {
    const values = await form.validateFields().catch(() => form.getFieldsValue());
    const payload = serializeValues(values, fields);
    await onSaveDraft(payload);
  }

  return (
    <Form form={form} layout="vertical" onFinish={handleFinish}>
      {fields.map((field) => (
        <Form.Item
          key={field.name}
          name={field.name}
          label={field.type === 'checkbox' ? undefined : field.label}
          valuePropName={field.type === 'checkbox' ? 'checked' : 'value'}
          rules={field.required ? [{ required: true, message: `${field.label} is required` }] : []}
        >
          {renderField(field)}
        </Form.Item>
      ))}

      <Space>
        <Button onClick={handleDraft} disabled={submitting}>
          {labels.saveDraft ?? 'Save draft'}
        </Button>
        <Button type="primary" htmlType="submit" loading={submitting} disabled={!canSubmit}>
          {labels.submit ?? 'Submit request'}
        </Button>
      </Space>
    </Form>
  );
}
