import { Modal } from 'antd';
import { useTranslation } from 'react-i18next';

import AssigneeSelect from './AssigneeSelect';
import './RequestBulkActionBar.css';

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
      <AssigneeSelect
        value={assignTo}
        options={adminOptions}
        onChange={onAssignToChange}
      />
    </Modal>
  );
}
