import { Modal, Space, Segmented, Input } from 'antd';
import { useTranslation } from 'react-i18next';

export default function CompleteRequestModal({
  open,
  request,
  outcome,
  comment,
  onOutcomeChange,
  onCommentChange,
  onCancel,
  onConfirm,
  confirmLoading,
}) {
  const { t } = useTranslation('requests');
  const isFailed = outcome === 'FAILED';

  return (
    <Modal
      title={t('queue.completeTitle')}
      open={open}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('queue.complete')}
      confirmLoading={confirmLoading}
      okButtonProps={{ disabled: isFailed && !comment.trim() }}
      destroyOnHidden
    >
      {request && (
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <div className="adt__user-name">{request.title}</div>

          <Segmented
            block
            value={outcome}
            onChange={onOutcomeChange}
            options={[
              { label: t('queue.outcomeSuccess'), value: 'SUCCESS' },
              { label: t('queue.outcomeFailed'), value: 'FAILED' },
            ]}
          />

          <Input.TextArea
            rows={3}
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder={isFailed ? t('queue.completionCommentRequired') : t('queue.completionCommentOptional')}
            maxLength={2000}
          />
        </Space>
      )}
    </Modal>
  );
}
