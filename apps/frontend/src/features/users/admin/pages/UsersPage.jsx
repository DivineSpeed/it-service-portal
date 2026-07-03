/**
 * AdminDashboard — User Management page (Sprint 1, Module 3).
 *
 * Infrastructure used (no manual try/catch, no inline fetch logic):
 *   usePaginatedQuery → handles fetch, debounced search, refetch
 *   useApiAction      → handles all mutations with notifications
 *   ConfirmAction     → handles Tooltip + Popconfirm + trigger
 *   formatDate/maskId → from shared utils (never duplicated)
 */

import { useState, useMemo }  from 'react';
import { message, Table, Input, Select, Switch, Typography, Tag } from 'antd';
import { SearchOutlined, EditOutlined, LogoutOutlined, DeleteOutlined, EyeOutlined, LockOutlined } from '@ant-design/icons';
import { useTranslation }     from 'react-i18next';

import RoleBadge         from '../../../../components/RoleBadge/RoleBadge';
import RoleChangeModal   from '../../../../components/RoleChangeModal/RoleChangeModal';
import ConfirmAction     from '../../../../components/ConfirmAction/ConfirmAction';
import UserDetailDrawer  from '../../../../components/UserDetailDrawer/UserDetailDrawer';
import UserAvatar        from '../../../../components/UserAvatar/UserAvatar';

import { useApiAction }      from '../../../../hooks/useApiAction';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import useAuthStore          from '../../../../store/authStore';

import { getUsers, updateUserStatus, forceLogoutUser, deleteUser } from '../../../../services/usersService';
import { ROLES }                    from '../../../../constants/roles';
import { formatDate, maskId }       from '../../../../utils/format';

import './UsersPage.css';

const { Text, Title } = Typography;

// ─── Hoisted style constants (F4) ────────────────────────────────────────────
const youTagStyle    = { fontSize: 10, padding: '0 4px', lineHeight: '16px', margin: 0 };
const userInfoStyle  = { display: 'flex', alignItems: 'center', gap: 4 };

// ─── Component ────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const { t } = useTranslation('users');
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const currentUserId = useAuthStore((s) => s.user?.id);

  const { data: rawUsers, meta, loading, search, setSearch, setQuery, refetch } =
    usePaginatedQuery(getUsers, { msgApi, errorMsg: t('error.loadFailed') });

  // Pin the current user's row to the top of the list
  const users = useMemo(() => {
    if (!rawUsers.length) return rawUsers;
    const self  = rawUsers.find((u) => u.id === currentUserId);
    const rest  = rawUsers.filter((u) => u.id !== currentUserId);
    return self ? [self, ...rest] : rest;
  }, [rawUsers, currentUserId]);

  const [roleModal, setRoleModal] = useState({ open: false, user: null });
  const [drawer,    setDrawer]    = useState({ open: false, user: null });

  // ── Columns ──────────────────────────────────────────────────────────────────

  const columns = [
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
                {isSelf && (
                  <Tag color="default" style={youTagStyle}>
                    {t('youLabel')}
                  </Tag>
                )}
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
          confirm={t(active ? 'confirm.deactivate' : 'confirm.activate', { name: r.fullName })}
          onConfirm={() => run(
            () => updateUserStatus(r.id, !active),
            { successMsg: t('success.statusChanged'), onSuccess: refetch },
          )}
          okText={t('confirm.yes')}
          cancelText={t('confirm.cancel')}
        >
          <Switch
            checked={active}
            size="small"
            style={{ backgroundColor: active ? '#22c55e' : undefined }}
          />
        </ConfirmAction>
      ),
    },
    {
      title: t('columns.lastLogin'), dataIndex: 'lastLoginAt', key: 'lastLoginAt', width: 135,
      render: (d) => d
        ? <span className="adt__date">{formatDate(d)}</span>
        : <span className="adt__never">{t('neverLoggedIn')}</span>,
    },
    {
      title: t('columns.actions'), key: 'actions', fixed: 'right', width: 130,
      render: (_, r) => {
        const isSelf = r.id === currentUserId;

        // Self row — actions locked to prevent self-operation
        if (isSelf) return (
          <div className="adt__actions adt__actions--locked">
            <LockOutlined className="adt__lock-icon" />
          </div>
        );

        return (
          <div className="adt__actions">
            <ConfirmAction
              tooltip={t('actions.viewDetails')}
            >
              <button
                className="adt__icon-btn"
                onClick={() => setDrawer({ open: true, user: r })}
                aria-label={t('actions.viewDetails')}
              >
                <EyeOutlined />
              </button>
            </ConfirmAction>

            <ConfirmAction
              tooltip={t('actions.changeRole')}
            >
              <button
                className="adt__icon-btn"
                onClick={() => setRoleModal({ open: true, user: r })}
                aria-label={t('actions.changeRole')}
              >
                <EditOutlined />
              </button>
            </ConfirmAction>

            <ConfirmAction
              tooltip={t('actions.forceLogout')}
              icon={<LogoutOutlined />}
              confirm={t('confirm.forceLogout', { name: r.fullName })}
              onConfirm={() => run(
                () => forceLogoutUser(r.id),
                { successMsg: t('success.forceLogout') },
              )}
              okText={t('confirm.yes')}
              cancelText={t('confirm.cancel')}
            />

            <ConfirmAction
              tooltip={t('actions.delete')}
              icon={<DeleteOutlined />}
              confirm={t('confirm.delete', { name: r.fullName })}
              onConfirm={() => run(
                () => deleteUser(r.id),
                { successMsg: t('success.deleted'), onSuccess: refetch },
              )}
              danger
              okText={t('confirm.yes')}
              cancelText={t('confirm.cancel')}
            />
          </div>
        );
      },
    },
  ];

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <div className="admin-dashboard__toolbar">
        <Input
          id="user-search"
          prefix={<SearchOutlined className="adt__search-icon" />}
          placeholder={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          className="admin-dashboard__search"
        />
        <div className="admin-dashboard__filters">
          <Select
            id="filter-role"
            placeholder={t('filterRole')}
            allowClear
            style={{ width: 165 }}
            onChange={(val) => setQuery((q) => ({ ...q, page: 1, role: val }))}
            options={[
              { value: ROLES.EMPLOYEE,         label: t('roles.EMPLOYEE') },
              { value: ROLES.MANAGER,          label: t('roles.MANAGER') },
              { value: ROLES.IT_ADMINISTRATOR, label: t('roles.IT_ADMINISTRATOR') },
            ]}
          />
          <Select
            id="filter-status"
            placeholder={t('filterStatus')}
            allowClear
            style={{ width: 145 }}
            onChange={(val) => setQuery((q) => ({ ...q, page: 1, isActive: val }))}
            options={[
              { value: 'true',  label: t('statusActive') },
              { value: 'false', label: t('statusInactive') },
            ]}
          />
        </div>
      </div>

      <div className="admin-dashboard__table-wrap">
        <Table
          id="users-table"
          rowKey="id"
          columns={columns}
          dataSource={users}
          loading={loading}
          scroll={{ x: 1100 }}
          rowClassName={(r) => r.id === currentUserId ? 'adt__row--self' : ''}
          pagination={{
            current: meta.page, pageSize: meta.limit, total: meta.total,
            showSizeChanger: false,
            onChange: (p) => setQuery((q) => ({ ...q, page: p })),
          }}
        />
      </div>

      <RoleChangeModal
        open={roleModal.open}
        user={roleModal.user}
        onClose={() => setRoleModal({ open: false, user: null })}
        onSuccess={() => { setRoleModal({ open: false, user: null }); refetch(); }}
      />

      <UserDetailDrawer
        open={drawer.open}
        user={drawer.user}
        onClose={() => setDrawer({ open: false, user: null })}
        onManagerSaved={(updatedUser) => {
          // Update the stale drawer user so ManagerTab reflects the new state
          if (updatedUser) setDrawer((d) => ({ ...d, user: updatedUser }));
          refetch();
        }}
      />
    </div>
  );
}
