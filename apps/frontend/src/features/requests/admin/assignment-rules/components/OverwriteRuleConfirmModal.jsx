import { Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import ConfirmModal from '../../../../../components/ConfirmModal/ConfirmModal';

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
    <ConfirmModal
      open={open}
      title={t('rules.confirmOverwriteTitle')}
      okText={t('rules.overwrite')}
      cancelText={t('rules.cancel')}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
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
    </ConfirmModal>
  );
}
