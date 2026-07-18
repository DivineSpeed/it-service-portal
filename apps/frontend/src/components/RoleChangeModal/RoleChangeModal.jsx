import { useEffect, useState } from 'react';
import { Modal, Checkbox, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import RoleBadge from '../RoleBadge/RoleBadge';
import { updateUserRole } from '../../services/usersService';
import { useApiAction } from '../../hooks/useApiAction';
import { useRoleOptions } from '../../hooks/useRoleOptions';
import { ROLES } from '../../constants/roles';
import { ERROR_CODES } from '../../constants/errorCodes';
import { getApiErrorCode, getApiErrorFields } from '../../utils/errors';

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

  // Echoes the backend's own normalization immediately — Employee never
  // coexists with Manager/IT Administrator (both already subsume Employee-
  // level self-service) — so the admin sees the true end-state right away
  // instead of being surprised after saving.
  function handleRolesChange(roles) {
    const dropsEmployee = roles.includes(ROLES.MANAGER) || roles.includes(ROLES.IT_ADMINISTRATOR);
    setSelectedRoles(dropsEmployee ? roles.filter((r) => r !== ROLES.EMPLOYEE) : roles);
  }

  async function submitRoleChange(force = false) {
    if (!selectedRoles.length || !user) return;
    setLoading(true);
    await run(
      () => updateUserRole(user.id, selectedRoles, force),
      {
        successMsg: t('success.roleChanged'),
        onSuccess: () => onSuccess(),
        onError: (err) => {
          // Losing IT_ADMINISTRATOR while requests are still assigned is
          // confirmable — offer to force it through. Losing MANAGER with
          // pending approvals isn't (no bypass exists yet), so that case
          // falls through to the generic, already-localised error toast.
          if (getApiErrorCode(err) !== ERROR_CODES.HAS_ASSIGNED_REQUESTS) return false;
          const { assignedRequestsCount } = getApiErrorFields(err) ?? {};
          Modal.confirm({
            title: t('roleModal.activeDutiesTitle'),
            content: t('roleModal.confirmForceAssigned', { count: assignedRequestsCount }),
            okText: t('roleModal.confirmForceOk'),
            cancelText: t('roleModal.cancel'),
            onOk: () => submitRoleChange(true),
          });
          return true;
        },
      },
    );
    setLoading(false);
  }

  async function handleConfirm() {
    await submitRoleChange(false);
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
                onChange={handleRolesChange}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
