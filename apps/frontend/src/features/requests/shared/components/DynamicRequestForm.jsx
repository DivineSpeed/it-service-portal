/**
 * DynamicRequestForm — renders an Ant Design form by walking a request
 * type's TipTap template for its Variable nodes. Only fields owned by
 * `activeOwner` (the current filler's role) render as active inputs; every
 * other Variable renders read-only, for context — same as a physical form
 * passed hand to hand, anyone in the chain can see the whole page but only
 * fills their own section (ownership is enforced server-side regardless).
 */

import { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Checkbox, DatePicker, Button, Space, Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import SignaturePad from '../../../../components/SignaturePad/SignaturePad';
import { VARIABLE_TYPES } from '../../../../constants/requests/requestVariables';
import { extractVariables, formatVariableValue } from '../tiptap/template';
import { USER_PREFILL_MAP, COMPUTED_PREFILLS, computedPreviewValue, todayDateString } from '../tiptap/prefillOptions';
import './DynamicRequestForm.css';

// DATE variable values are always plain `YYYY-MM-DD` strings in form state
// (matches the backend's storage shape) — dayjs only ever exists at the
// DatePicker's own props boundary, via Form.Item's getValueProps/normalize
// below, so it never leaks into the values the caller actually submits.
const DATE_VALUE_FORMAT = 'YYYY-MM-DD';

function buildInitialValues(variables, user, initialValues = {}) {
  const values = { ...initialValues };

  for (const v of variables) {
    if (values[v.name] !== undefined) continue;
    const userKey = v.prefill ? USER_PREFILL_MAP[v.prefill] : null;
    if (userKey && user?.[userKey]) {
      values[v.name] = user[userKey];
    }
  }

  return values;
}

/** A computed-prefill field (e.g. `submissionDate`) is never a registered
 * `Form.Item` (it's not editable), so it's never part of AntD's own
 * `onValuesChange` payload — merge its live preview value back in on every
 * emission, or it silently drops out of the parent's tracked form data the
 * moment any other field changes. */
function withComputedPreviewValues(variables, values) {
  const next = { ...values };
  for (const v of variables) {
    if (COMPUTED_PREFILLS.has(v.prefill)) next[v.name] = computedPreviewValue(v.prefill);
  }
  return next;
}

function renderField(variable, form) {
  switch (variable.type) {
    case VARIABLE_TYPES.MULTILINE:
      return <Input.TextArea rows={4} maxLength={variable.maxLength ?? undefined} showCount={variable.maxLength != null} />;
    case VARIABLE_TYPES.DROPDOWN:
      return (
        <Select options={(variable.options ?? []).map((o) => ({ value: o.value, label: o.label }))} />
      );
    case VARIABLE_TYPES.DATE:
      return (
        <DatePicker
          style={{ width: '100%' }}
          format={DATE_VALUE_FORMAT}
          disabledDate={(current) => {
            if (!current) return false;
            if (variable.disallowPast && current.isBefore(dayjs(), 'day')) return true;
            if (variable.compareField) {
              const compareValue = form.getFieldValue(variable.compareField);
              if (compareValue && current.isBefore(dayjs(compareValue, DATE_VALUE_FORMAT), 'day')) return true;
            }
            return false;
          }}
        />
      );
    case VARIABLE_TYPES.NUMBER:
      return <InputNumber style={{ width: '100%' }} min={variable.min ?? undefined} max={variable.max ?? undefined} />;
    case VARIABLE_TYPES.CHECKBOX:
      return <Checkbox>{variable.label}</Checkbox>;
    case VARIABLE_TYPES.SIGNATURE:
      return <SignaturePad />;
    default:
      return <Input maxLength={variable.maxLength ?? undefined} />;
  }
}

/** Required + type-specific rules for a variable's Form.Item — the NUMBER
 * min/max rule is explicit (not just InputNumber's own min/max props) so a
 * value already out of range on load (e.g. an admin tightened a bound after
 * a draft was saved) still surfaces a validation message. */
function buildFieldRules(variable, t, form) {
  const rules = [];

  if (variable.required) {
    rules.push({ required: true, message: t('new.fieldRequired', { label: variable.label }) });
  }

  if (variable.type === VARIABLE_TYPES.NUMBER && (variable.min != null || variable.max != null)) {
    rules.push({
      type: 'number',
      ...(variable.min != null && { min: variable.min }),
      ...(variable.max != null && { max: variable.max }),
      message: t('new.fieldOutOfRange', { label: variable.label }),
    });
  }

  if ((variable.type === VARIABLE_TYPES.TEXT || variable.type === VARIABLE_TYPES.MULTILINE) && variable.maxLength != null) {
    rules.push({
      max: variable.maxLength,
      message: t('new.fieldTooLong', { label: variable.label, maxLength: variable.maxLength }),
    });
  }

  if (variable.type === VARIABLE_TYPES.DATE && (variable.disallowPast || variable.compareField)) {
    rules.push({
      validator: (_, value) => {
        if (!value) return Promise.resolve();
        if (variable.disallowPast && value < todayDateString()) {
          return Promise.reject(new Error(t('new.fieldDisallowPast', { label: variable.label })));
        }
        if (variable.compareField) {
          const compareValue = form.getFieldValue(variable.compareField);
          if (compareValue && value < compareValue) {
            return Promise.reject(new Error(t('new.fieldMustBeOnOrAfter', { label: variable.label })));
          }
        }
        return Promise.resolve();
      },
    });
  }

  return rules;
}

function formatReadOnlyValue(value, variable) {
  if (variable.type === VARIABLE_TYPES.SIGNATURE) return value ? '✓' : null;
  return formatVariableValue(variable, value);
}

export default function DynamicRequestForm({
  formTemplate,
  activeOwner = 'REQUESTER',
  activeOwners,
  showSelfApprovalBanner = true,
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
  children,
}) {
  const { t } = useTranslation('requests');
  const [internalForm] = Form.useForm();
  const form = externalForm ?? internalForm;
  const variables = extractVariables(formTemplate);
  // `activeOwners` (plural) supports a requester who also self-matches a
  // later approval step (F12) — the approve modal still only ever passes a
  // single `activeOwner` (its own step type), so that keeps working as-is.
  const owners = activeOwners ?? [activeOwner];
  const shownBanners = new Set();

  useEffect(() => {
    const values = buildInitialValues(variables, user, initialValues);
    form.setFieldsValue(values);
    onValuesChange?.(withComputedPreviewValues(variables, values));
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
      className="dyn-form"
      onFinish={handleFinish}
      onValuesChange={(_, all) => onValuesChange?.(withComputedPreviewValues(variables, all))}
    >
      {variables.map((variable) => {
        const hasStoredValue = formData?.[variable.name] != null;

        if (COMPUTED_PREFILLS.has(variable.prefill) && !hasStoredValue) {
          return (
            <div key={variable.name} className="dyn-form__readonly dyn-form__readonly--computed">
              <span className="dyn-form__readonly-label">{variable.label}</span>
              <span className="dyn-form__readonly-value">
                {computedPreviewValue(variable.prefill)} · {t('new.autoSetAtSubmit')}
              </span>
            </div>
          );
        }

        if (!owners.includes(variable.owner) || COMPUTED_PREFILLS.has(variable.prefill)) {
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

        // Self-matched extra owner (F12): the requester also resolves as the
        // approver for this variable's step, so its fields are active here
        // too — one plain banner per distinct extra role, shown just once
        // above the first field it introduces. Structurally impossible in the
        // approve-modal context — a step where the approver self-matches the
        // requester auto-approves at submission and is never left PENDING for
        // a manual approve action to reach — so that caller opts out entirely
        // via `showSelfApprovalBanner={false}` rather than this ever needing
        // an identity check.
        const showBanner = showSelfApprovalBanner
          && variable.owner !== 'REQUESTER'
          && !shownBanners.has(variable.owner);
        if (showBanner) shownBanners.add(variable.owner);

        return (
          <div key={variable.name} className="dyn-form__field">
            {showBanner && (
              <Alert
                type="info"
                showIcon
                className="dyn-form__self-approval-banner"
                title={t('new.selfApprovalBanner', { role: t(`stepTypes.${variable.owner}`) })}
              />
            )}
            <Form.Item
              name={variable.name}
              label={variable.type === 'checkbox' ? undefined : variable.label}
              valuePropName={variable.type === 'checkbox' ? 'checked' : 'value'}
              rules={buildFieldRules(variable, t, form)}
              {...(variable.type === VARIABLE_TYPES.DATE && {
                getValueProps: (value) => ({ value: value ? dayjs(value, DATE_VALUE_FORMAT) : undefined }),
                normalize: (value) => (value ? value.format(DATE_VALUE_FORMAT) : null),
              })}
            >
              {renderField(variable, form)}
            </Form.Item>
          </div>
        );
      })}

      {children}

      {(onSaveDraft || onSubmit) && (
        <Space className="dyn-form__actions">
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
