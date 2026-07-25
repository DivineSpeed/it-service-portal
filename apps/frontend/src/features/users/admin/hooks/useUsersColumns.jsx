import { useCallback, useMemo } from 'react';
import { Switch, Tag, Tooltip } from 'antd';
import {
  EditOutlined, LogoutOutlined, DeleteOutlined,
  EyeOutlined, LockOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import RoleBadge       from '../../../../components/RoleBadge/RoleBadge';
import ConfirmAction   from '../../../../components/ConfirmAction/ConfirmAction';
import UserAvatar      from '../../../../components/UserAvatar/UserAvatar';
import { updateUserStatus, forceLogoutUser, deleteUser } from '../../../../services/usersService';
import { formatDate, formatAge, maskId } from '../../../../utils/format';
import { useForceConfirmAction } from '../../../../hooks/useForceConfirmAction';

const youTagStyle   = { fontSize: 10, padding: '0 4px', lineHeight: '16px', margin: 0 };
const userInfoStyle = { display: 'flex', alignItems: 'center', gap: 4 };
const switchOnStyle = { backgroundColor: 'var(--color-success)' };

/**
 * Column definitions for the admin users table.
 */
export function useUsersColumns({
  currentUserId, canChangeRole, run, refreshUsers, onViewUser, onChangeRole,
}) {
  const { t } = useTranslation('users');
  const runForceConfirm = useForceConfirmAction(run);

  // Deleting a user with active duties (assigned requests) is confirmable —
  // offer to force it through, same escape hatch RoleChangeModal uses for a
  // role downgrade (shared via useForceConfirmAction). Pending approvals
  // have no bypass (falls through to the generic, already-localised toast).
  const handleDelete = useCallback((r) => runForceConfirm(
    (force) => deleteUser(r.id, force),
    {
      successMsg: t('success.deleted'),
      onSuccess: refreshUsers,
      confirmTitle:      t('roleModal.activeDutiesTitle'),
      confirmContent:    (count) => t('confirm.deleteForceAssigned', { count }),
      confirmOkText:     t('confirm.deleteForceOk'),
      confirmCancelText: t('roleModal.cancel'),
      danger: true,
    },
  ), [runForceConfirm, t, refreshUsers]);

  return useMemo(() => [
    {
      title: t('columns.user'), key: 'user', fixed: 'left', width: 260,
      render: (_, r) => {
        const isSelf = r.id === currentUserId;
        return (
          <div className="adt__user-cell">
            <UserAvatar name={r.fullName} role={r.role} size="lg" />
            <div className="adt__user-info">
              <div style={userInfoStyle}>
                <span className="adt__user-name">{r.fullName}</span>
                {isSelf && <Tag color="default" style={youTagStyle}>{t('youLabel')}</Tag>}
              </div>
              <span className="adt__user-email">{r.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      title: t('columns.cin'), dataIndex: 'cin', key: 'cin', width: 110,
      render: (v) => <span className="adt__mono">{maskId(v, 3)}</span>,
    },
    {
      title: t('columns.department'), dataIndex: 'department', key: 'department', width: 165,
      render: (v) => <span className="adt__muted">{v ?? t('noDepartment')}</span>,
    },
    {
      title: t('columns.role'), dataIndex: 'role', key: 'role', width: 155,
      render: (role) => <RoleBadge role={role} />,
    },
    {
      title: t('columns.status'), dataIndex: 'isActive', key: 'isActive', width: 90,
      render: (active, r) => (
        <ConfirmAction
          confirm={t(r.isActive ? 'confirm.deactivate' : 'confirm.activate', { name: r.fullName })}
          onConfirm={() => run(
            () => updateUserStatus(r.id, !r.isActive),
            { successMsg: t('success.statusChanged'), onSuccess: refreshUsers },
          )}
        >
          <Switch checked={r.isActive} size="small" style={r.isActive ? switchOnStyle : undefined} />
        </ConfirmAction>
      ),
    },
    {
      title: t('columns.lastLogin'), dataIndex: 'lastLoginAt', key: 'lastLoginAt', width: 135,
      render: (v) => v
        ? (
          <Tooltip title={t('lastLoginTooltip', { date: formatDate(v) })}>
            <span className="adt__date">{formatAge(v)}</span>
          </Tooltip>
        )
        : <span className="adt__never">{t('neverLoggedIn')}</span>,
    },
    {
      title: t('columns.actions'), key: 'actions', fixed: 'right', width: 130,
      render: (_, r) => {
        if (r.id === currentUserId) return (
          <div className="adt__actions adt__actions--locked">
            <LockOutlined className="adt__lock-icon" />
          </div>
        );
        return (
          <div className="adt__actions">
            <ConfirmAction tooltip={t('actions.viewDetails')}>
              <button className="adt__icon-btn" onClick={() => onViewUser(r)}>
                <EyeOutlined />
              </button>
            </ConfirmAction>
            {canChangeRole && (
              <ConfirmAction tooltip={t('actions.changeRole')}>
                <button className="adt__icon-btn" onClick={() => onChangeRole(r)}>
                  <EditOutlined />
                </button>
              </ConfirmAction>
            )}
            <ConfirmAction
              tooltip={t('actions.forceLogout')}
              icon={<LogoutOutlined />}
              confirm={t('confirm.forceLogout', { name: r.fullName })}
              onConfirm={() => run(() => forceLogoutUser(r.id), { successMsg: t('success.forceLogout') })}
            />
            <ConfirmAction
              tooltip={t('actions.delete')}
              icon={<DeleteOutlined />}
              confirm={t('confirm.delete', { name: r.fullName })}
              onConfirm={() => handleDelete(r)}
              danger
            />
          </div>
        );
      },
    },
  ], [t, currentUserId, canChangeRole, run, refreshUsers, onViewUser, onChangeRole, handleDelete]);
}
