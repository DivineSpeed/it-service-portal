import { Modal, Select } from 'antd';
import { useTranslation } from 'react-i18next';

export default function BulkAssignModal({
  open,
  count,
  eligibleCount,
  assignTo,
  adminOptions,
  onAssignToChange,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation('requests');

  return (
    <Modal
      title={t('bulk.assignTitle', { count: eligibleCount })}
      open={open}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('queue.assign')}
      okButtonProps={{ disabled: !assignTo || !eligibleCount }}
      destroyOnHidden
    >
      <p className="req-bulk-bar__modal-hint">
        {t('bulk.assignHint', { selected: count, eligible: eligibleCount })}
      </p>
      <Select
        placeholder={t('queue.assignTo')}
        value={assignTo}
        onChange={onAssignToChange}
        options={adminOptions}
        showSearch
        optionFilterProp="label"
        style={{ width: '100%' }}
      />
    </Modal>
  );
}
