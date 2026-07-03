import { useState } from 'react';
import { Modal, Select, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import RoleBadge from '../RoleBadge/RoleBadge';
import { updateUserRole } from '../../services/usersService';
import { ROLES } from '../../constants/roles';

const { Text } = Typography;

/**
 * RoleChangeModal — confirmation modal for changing a user's role.
 *
 * @param {{ open: boolean, user: object|null, onClose: function, onSuccess: function }} props
 */
export default function RoleChangeModal({ open, user, onClose, onSuccess }) {
  const { t } = useTranslation('users');
  const [messageApi, contextHolder] = message.useMessage();
  const [newRole, setNewRole] = useState(null);
  const [loading, setLoading] = useState(false);

  const roleOptions = [
    { value: ROLES.EMPLOYEE,         label: t('roles.EMPLOYEE') },
    { value: ROLES.MANAGER,          label: t('roles.MANAGER') },
    { value: ROLES.IT_ADMINISTRATOR, label: t('roles.IT_ADMINISTRATOR') },
  ].filter((opt) => opt.value !== user?.role); // exclude current role

  async function handleConfirm() {
    if (!newRole || !user) return;
    setLoading(true);
    try {
      await updateUserRole(user.id, newRole);
      messageApi.success(t('success.roleChanged'));
      setNewRole(null);
      onSuccess();
    } catch (err) {
      messageApi.error(err.response?.data?.error?.message ?? t('error.updateFailed'));
    } finally {
      setLoading(false);
    }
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
