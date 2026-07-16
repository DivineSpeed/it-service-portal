import { useEffect, useState } from 'react';
import { Modal, Checkbox, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import RoleBadge from '../RoleBadge/RoleBadge';
import { updateUserRole } from '../../services/usersService';
import { useApiAction } from '../../hooks/useApiAction';
import { useRoleOptions } from '../../hooks/useRoleOptions';

const { Text } = Typography;

/**
 * RoleChangeModal — User.role is a real multi-role set (e.g. a Head of IT
 * holds both IT_ADMINISTRATOR and MANAGER), so this is a genuine multi-select
 * (any combination technically choosable), not a single dropdown.
 */
export default function RoleChangeModal({ open, user, onClose, onSuccess }) {
  const { t } = useTranslation('users');
  const [msgApi, contextHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [loading, setLoading] = useState(false);

  const roleOptions = useRoleOptions();

  useEffect(() => {
    if (open && user) setSelectedRoles(user.role ?? []);
  }, [open, user]);

  async function handleConfirm() {
    if (!selectedRoles.length || !user) return;
    setLoading(true);
    await run(
      () => updateUserRole(user.id, selectedRoles),
      {
        successMsg: t('success.roleChanged'),
        onSuccess: () => onSuccess(),
      },
    );
    setLoading(false);
  }

  function handleClose() {
    setSelectedRoles([]);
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
        okButtonProps={{ disabled: selectedRoles.length === 0, loading }}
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
              <Checkbox.Group
                options={roleOptions}
                value={selectedRoles}
                onChange={setSelectedRoles}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
