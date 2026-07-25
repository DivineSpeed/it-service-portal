import { useEffect, useState } from 'react';
import { Input, Modal, Switch } from 'antd';
import { useTranslation } from 'react-i18next';

import { slugify } from '../utils/slugify';
import { CATEGORY_NAME_MAX_LENGTH, CATALOG_DESCRIPTION_MAX_LENGTH } from '../../../../../constants/fieldLimits';

const EMPTY_FORM = { name: '', description: '', isActive: true };

export default function CategoryFormModal({ open, editing, onSubmit, onCancel }) {
  const { t } = useTranslation('requests');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(editing
      ? { name: editing.name, description: editing.description ?? '', isActive: Boolean(editing.isActive) }
      : EMPTY_FORM);
  }, [open, editing]);

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        name:        form.name.trim(),
        description: form.description?.trim() ? form.description.trim() : null,
        isActive:    Boolean(form.isActive),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={editing ? t('catalog.editCategory') : t('catalog.addCategory')}
      open={open}
      onCancel={onCancel}
      onOk={handleSave}
      okText={editing ? t('catalog.save') : t('catalog.create')}
      confirmLoading={saving}
      destroyOnHidden
    >
      <div className="req-catalog__form">
        <label className="req-catalog__label">{t('catalog.name')}</label>
        <Input
          value={form.name}
          onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
          placeholder={t('catalog.namePlaceholder')}
          maxLength={CATEGORY_NAME_MAX_LENGTH}
          autoFocus
        />

        {!editing && (
          <div className="req-catalog__hint">
            {t('catalog.slugAutoHint', { slug: slugify(form.name) || '—' })}
          </div>
        )}

        <label className="req-catalog__label">{t('catalog.description')}</label>
        <Input.TextArea
          rows={4}
          value={form.description}
          onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
          placeholder={t('catalog.descriptionPlaceholder')}
          maxLength={CATALOG_DESCRIPTION_MAX_LENGTH}
        />

        <div className="req-catalog__row">
          <div className="req-catalog__active-wrap">
            <label className="req-catalog__label">{t('catalog.active')}</label>
            <Switch
              checked={form.isActive}
              onChange={(v) => setForm((s) => ({ ...s, isActive: v }))}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
