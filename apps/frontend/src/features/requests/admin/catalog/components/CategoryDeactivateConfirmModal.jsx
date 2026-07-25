import { Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import ConfirmModal from '../../../../../components/ConfirmModal/ConfirmModal';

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
    <ConfirmModal
      open={open}
      title={t('catalog.confirmDeactivateTitle')}
      okText={t('catalog.deactivate')}
      danger
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <Paragraph style={{ marginBottom: 8 }}>
        {t('catalog.confirmDeactivateCategory', { name: category?.name ?? '—' })}
      </Paragraph>
      <Text type="secondary">
        {t('catalog.confirmDeactivateHint')}
      </Text>
    </ConfirmModal>
  );
}
