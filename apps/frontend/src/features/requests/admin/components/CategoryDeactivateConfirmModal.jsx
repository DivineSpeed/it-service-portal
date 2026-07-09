import { Modal, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

const { Text, Paragraph } = Typography;

export default function CategoryDeactivateConfirmModal({
  open,
  category,
  loading,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation('requests');

  return (
    <Modal
      title={t('catalog.confirmDeactivateTitle')}
      open={open}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('catalog.deactivate')}
      okType="danger"
      okButtonProps={{ loading }}
      destroyOnHidden
    >
      <Paragraph style={{ marginBottom: 8 }}>
        {t('catalog.confirmDeactivateCategory', { name: category?.name ?? '—' })}
      </Paragraph>
      <Text type="secondary">
        {t('catalog.confirmDeactivateHint')}
      </Text>
    </Modal>
  );
}
