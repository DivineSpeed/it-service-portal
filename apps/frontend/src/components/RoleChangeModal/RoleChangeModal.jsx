import { useState } from 'react';
import { Modal, Select, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import RoleBadge from '../RoleBadge/RoleBadge';
import { updateUserRole } from '../../services/usersService';
import { useApiAction } from '../../hooks/useApiAction';
import { useRoleOptions } from '../../hooks/useRoleOptions';

const { Text } = Typography;

export default function RoleChangeModal({ open, user, onClose, onSuccess }) {
  const { t } = useTranslation('users');
  const [msgApi, contextHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const [newRole, setNewRole] = useState(null);
  const [loading, setLoading] = useState(false);

  const roleOptions = useRoleOptions({ excludeRole: user?.role });

  async function handleConfirm() {
    if (!newRole || !user) return;
    setLoading(true);
    await run(
      () => updateUserRole(user.id, newRole),
      {
        successMsg: t('success.roleChanged'),
        onSuccess: () => { setNewRole(null); onSuccess(); },
      },
    );
    setLoading(false);
  }

  function handleClose() {
    setNewRole(null);
    onClose();
  }

  return (
    <>
      {contextHolder}
      <Modal
        open={open}
        title={t('roleModal.title')}
        onCancel={handleClose}
        onOk={handleConfirm}
        okText={t('roleModal.confirm')}
        cancelText={t('roleModal.cancel')}
        okButtonProps={{ disabled: !newRole, loading }}
        destroyOnHidden
      >
        {user && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0' }}>
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                {t('roleModal.currentRole')}
              </Text>
              <RoleBadge role={user.role} />
            </div>
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                {t('roleModal.newRole')}
              </Text>
              <Select
                placeholder={t('roleModal.selectRole')}
                options={roleOptions}
                value={newRole}
                onChange={setNewRole}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
