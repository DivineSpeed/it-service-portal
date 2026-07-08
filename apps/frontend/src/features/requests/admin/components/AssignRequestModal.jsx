import { Modal, Select, Space, Tag } from 'antd';
import { useTranslation } from 'react-i18next';

export default function AssignRequestModal({
  open,
  request,
  assignTo,
  adminOptions,
  onAssignToChange,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation('requests');

  return (
    <Modal
      title={t('queue.assignTitle')}
      open={open}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('queue.assign')}
      destroyOnHidden
    >
      {request && (
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <div className="adt__user-name">{request.title}</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag>{t('queue.routing')}</Tag>
            <span className="adt__muted">
              {request.requester?.subsidiary ?? '—'} / {request.requester?.site ?? '—'}
            </span>
          </div>

          <Select
            placeholder={t('queue.assignTo')}
            value={assignTo}
            onChange={onAssignToChange}
            options={adminOptions}
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
          />
        </Space>
      )}
    </Modal>
  );
}
