/**
 * VariableConfigModal — insert/edit dialog for a template's Variable node.
 * Used both by the toolbar's "Insert Variable" button (create) and by
 * clicking an existing variable chip in the editor (edit, via VariableNodeView).
 */

import { useEffect, useState } from 'react';
import { Modal, Input, InputNumber, Select, Switch, Button, Space, Alert } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import { VARIABLE_TYPES, FIELD_OWNERS } from '../../../../constants/requests/requestVariables';
import { CHAIN_STEP_SEQUENCES } from '../../../../constants/requests/approvalChain';
import { prefillOptionsForType } from './prefillOptions';

const EMPTY_FORM = {
  name: '', label: '', type: VARIABLE_TYPES.TEXT, required: false,
  owner: FIELD_OWNERS.REQUESTER, prefill: null, options: [],
  maxLength: null, min: null, max: null, disallowPast: false, compareField: null,
};

function labelToName(label) {
  const words = (label ?? '').trim().split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (!words.length) return '';
  return words
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join('');
}

export default function VariableConfigModal({
  open, editing, chainPreset, existingVariables = [], onSubmit, onCancel, onDelete,
}) {
  const { t } = useTranslation('requests');
  const [form, setForm] = useState(EMPTY_FORM);
  const [nameTouched, setNameTouched] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setForm(editing ? { ...EMPTY_FORM, ...editing, options: editing.options ?? [] } : EMPTY_FORM);
    setNameTouched(Boolean(editing));
    setError(null);
  }, [open, editing]);

  // Other DATE variables in the doc — the only valid `compareField` targets.
  // Excludes this variable itself (editing?.name) to prevent a self-reference.
  const dateFieldOptions = existingVariables
    .filter((v) => v.type === VARIABLE_TYPES.DATE && v.name !== editing?.name)
    .map((v) => ({ value: v.name, label: v.label ?? v.name }));

  const ownerOptions = [
    { value: FIELD_OWNERS.REQUESTER, label: t('stepTypes.REQUESTER') },
    ...(CHAIN_STEP_SEQUENCES[chainPreset] ?? []).map((step) => ({ value: step, label: t(`stepTypes.${step}`) })),
  ];

  const typeOptions = Object.values(VARIABLE_TYPES).map((type) => ({
    value: type,
    label: t(`catalog.template.variableTypes.${type}`),
  }));

  const prefillOptions = [
    { value: null, label: t('catalog.template.prefillNone') },
    ...prefillOptionsForType(form.type).map((p) => ({ value: p, label: t(`catalog.template.prefillLabels.${p}`) })),
  ];

  function updateField(patch) {
    setForm((s) => ({ ...s, ...patch }));
  }

  function handleTypeChange(type) {
    const stillValid = prefillOptionsForType(type).includes(form.prefill);
    updateField({
      type,
      prefill: stillValid ? form.prefill : null,
      // Constraint fields are type-specific — carrying one over to a
      // newly-selected, unrelated type would silently smuggle in a
      // meaningless constraint (e.g. a NUMBER's `max` surviving onto a
      // TEXT field switch).
      maxLength: null, min: null, max: null, disallowPast: false, compareField: null,
    });
  }

  function handleLabelChange(label) {
    setForm((s) => ({ ...s, label, name: nameTouched ? s.name : labelToName(label) }));
  }

  function handleNameChange(name) {
    setNameTouched(true);
    updateField({ name });
  }

  function addOption() {
    updateField({ options: [...form.options, { value: '', label: '' }] });
  }

  function updateOption(index, patch) {
    updateField({
      options: form.options.map((o, i) => (i === index ? { ...o, ...patch } : o)),
    });
  }

  function removeOption(index) {
    updateField({ options: form.options.filter((_, i) => i !== index) });
  }

  function handleSave() {
    const name = form.name.trim();
    const label = form.label.trim();

    if (!label) return setError(t('catalog.template.variableLabelRequired'));
    if (!name) return setError(t('catalog.template.variableNameRequired'));

    const otherNames = existingVariables.map((v) => v.name).filter((n) => n !== editing?.name);
    if (otherNames.includes(name)) return setError(t('catalog.template.variableNameDuplicate'));

    const cleanOptions = form.options.filter((o) => o.value.trim() && o.label.trim());
    if (form.type === VARIABLE_TYPES.DROPDOWN && cleanOptions.length === 0) {
      return setError(t('catalog.template.variableOptionsRequired'));
    }

    if (form.type === VARIABLE_TYPES.NUMBER && form.min != null && form.max != null && form.min > form.max) {
      return setError(t('catalog.template.variableMinGreaterThanMax'));
    }

    setError(null);
    onSubmit({
      name,
      label,
      type: form.type,
      required: form.required,
      owner: form.owner,
      prefill: form.prefill || null,
      options: form.type === VARIABLE_TYPES.DROPDOWN ? cleanOptions : null,
      maxLength: [VARIABLE_TYPES.TEXT, VARIABLE_TYPES.MULTILINE].includes(form.type) ? form.maxLength : null,
      min: form.type === VARIABLE_TYPES.NUMBER ? form.min : null,
      max: form.type === VARIABLE_TYPES.NUMBER ? form.max : null,
      disallowPast: form.type === VARIABLE_TYPES.DATE ? form.disallowPast : false,
      compareField: form.type === VARIABLE_TYPES.DATE ? form.compareField : null,
    });
  }

  return (
    <Modal
      title={editing ? t('catalog.template.editVariable') : t('catalog.template.insertVariable')}
      open={open}
      onCancel={onCancel}
      onOk={handleSave}
      okText={editing ? t('catalog.save') : t('catalog.template.insert')}
      destroyOnHidden
    >
      <div className="req-catalog__form">
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

        <label className="req-catalog__label">{t('catalog.template.variableLabel')}</label>
        <Input value={form.label} onChange={(e) => handleLabelChange(e.target.value)} autoFocus />

        <label className="req-catalog__label">{t('catalog.template.variableName')}</label>
        <Input value={form.name} onChange={(e) => handleNameChange(e.target.value)} />

        <div className="req-catalog__row">
          <div style={{ flex: 1 }}>
            <label className="req-catalog__label">{t('catalog.template.variableType')}</label>
            <Select
              style={{ width: '100%' }}
              value={form.type}
              onChange={handleTypeChange}
              options={typeOptions}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label className="req-catalog__label">{t('catalog.template.variablePrefill')}</label>
            <Select
              style={{ width: '100%' }}
              value={form.prefill}
              onChange={(prefill) => updateField({ prefill })}
              options={prefillOptions}
            />
          </div>
        </div>

        <div className="req-catalog__row">
          <div style={{ flex: 1 }}>
            <label className="req-catalog__label">{t('catalog.template.variableOwner')}</label>
            <Select
              style={{ width: '100%' }}
              value={form.owner}
              onChange={(owner) => updateField({ owner })}
              options={ownerOptions}
            />
          </div>
          <div className="req-catalog__active-wrap">
            <label className="req-catalog__label">{t('catalog.template.variableRequired')}</label>
            <Switch checked={form.required} onChange={(required) => updateField({ required })} />
          </div>
        </div>

        {(form.type === VARIABLE_TYPES.TEXT || form.type === VARIABLE_TYPES.MULTILINE) && (
          <>
            <label className="req-catalog__label">{t('catalog.template.variableMaxLength')}</label>
            <InputNumber
              style={{ width: '100%' }}
              min={1}
              value={form.maxLength}
              onChange={(maxLength) => updateField({ maxLength })}
            />
          </>
        )}

        {form.type === VARIABLE_TYPES.NUMBER && (
          <div className="req-catalog__row">
            <div style={{ flex: 1 }}>
              <label className="req-catalog__label">{t('catalog.template.variableMin')}</label>
              <InputNumber style={{ width: '100%' }} value={form.min} onChange={(min) => updateField({ min })} />
            </div>
            <div style={{ flex: 1 }}>
              <label className="req-catalog__label">{t('catalog.template.variableMax')}</label>
              <InputNumber style={{ width: '100%' }} value={form.max} onChange={(max) => updateField({ max })} />
            </div>
          </div>
        )}

        {form.type === VARIABLE_TYPES.DATE && (
          <div className="req-catalog__row">
            <div style={{ flex: 1 }}>
              <label className="req-catalog__label">{t('catalog.template.variableCompareField')}</label>
              <Select
                style={{ width: '100%' }}
                allowClear
                value={form.compareField}
                onChange={(compareField) => updateField({ compareField: compareField ?? null })}
                options={dateFieldOptions}
                placeholder={t('catalog.template.variableCompareFieldNone')}
              />
            </div>
            <div className="req-catalog__active-wrap">
              <label className="req-catalog__label">{t('catalog.template.variableDisallowPast')}</label>
              <Switch checked={form.disallowPast} onChange={(disallowPast) => updateField({ disallowPast })} />
            </div>
          </div>
        )}

        {form.type === VARIABLE_TYPES.DROPDOWN && (
          <>
            <label className="req-catalog__label">{t('catalog.template.variableOptions')}</label>
            <Space direction="vertical" style={{ width: '100%' }} size={6}>
              {form.options.map((option, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <Space key={i} style={{ width: '100%' }}>
                  <Input
                    placeholder={t('catalog.template.optionValue')}
                    value={option.value}
                    onChange={(e) => updateOption(i, { value: e.target.value })}
                  />
                  <Input
                    placeholder={t('catalog.template.optionLabel')}
                    value={option.label}
                    onChange={(e) => updateOption(i, { label: e.target.value })}
                  />
                  <Button danger type="text" icon={<DeleteOutlined />} onClick={() => removeOption(i)} />
                </Space>
              ))}
              <Button onClick={addOption}>{t('catalog.template.addOption')}</Button>
            </Space>
          </>
        )}

        {editing && (
          <Button danger type="text" icon={<DeleteOutlined />} onClick={onDelete} style={{ marginTop: 16, paddingLeft: 0 }}>
            {t('catalog.template.deleteVariable')}
          </Button>
        )}
      </div>
    </Modal>
  );
}
