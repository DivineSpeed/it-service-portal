import { Modal, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

export default function OverwriteRuleConfirmModal({
  open,
  subsidiary,
  site,
  assigneeName,
  loading,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation('requests');

  return (
    <Modal
      open={open}
      title={t('rules.confirmOverwriteTitle')}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('rules.overwrite')}
      cancelText={t('rules.cancel')}
      okButtonProps={{ loading }}
      destroyOnHidden
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 0' }}>
        <Text>
          {t('rules.confirmOverwrite', {
            subsidiary,
            site,
            assignee: assigneeName,
          })}
        </Text>
      </div>
    </Modal>
  );
}
