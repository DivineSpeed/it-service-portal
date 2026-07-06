/**
 * UserDetailDrawer — slide-in panel with two tabs:
 *   1. Activity Log  — paginated audit history for the selected user
 *   2. Manager       — view / assign / remove manager relationship
 */

import { useState, useEffect } from 'react';
import {
  Drawer, Tabs, Tag, Tooltip, Pagination,
  Select, Button, message, Typography, Spin, Popconfirm,
} from 'antd';
import {
  EditOutlined, PlusOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import { useTranslation }    from 'react-i18next';
import RoleBadge             from '../RoleBadge/RoleBadge';
import UserAvatar             from '../UserAvatar/UserAvatar';
import { useApiAction }      from '../../hooks/useApiAction';
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery';
import { useManagers }       from '../../hooks/useManagers';
import { queryKeys }         from '../../constants/queryKeys';
import { ROLES }             from '../../constants/roles';
import { formatDate, formatRelativeTime } from '../../utils/format';
import { getUserAuditLog, reassignManager } from '../../services/usersService';
import './UserDetailDrawer.css';

const { Text } = Typography;

// ─── Audit action → Ant Design tag color ─────────────────────────────────────
const ACTION_COLOR = {
  LOGIN:            'blue',
  LOGOUT:           'default',
  ROLE_CHANGED:     'purple',
  USER_ACTIVATED:   'success',
  USER_DEACTIVATED: 'warning',
  FORCE_LOGOUT:     'error',
  USER_DELETED:     'error',
  USER_RESTORED:    'green',     // B4: was missing
  MANAGER_ASSIGNED: 'cyan',
  MANAGER_REMOVED:  'volcano',
};

// ─── Hoisted style constants (F4) ────────────────────────────────────────────
const managerNameStyle   = { flex: 1, fontSize: 13 };

// ─── Activity Log Tab ─────────────────────────────────────────────────────────
function ActivityTab({ userId, msgApi }) {
  const { t, i18n } = useTranslation('users');

  const { data: logs, meta, loading, setQuery } = usePaginatedQuery(
    (params) => getUserAuditLog(userId, params),
    {
      queryKey: queryKeys.users.audit(userId),
      msgApi,
      errorMsg: t('error.loadFailed'),
      defaults: { limit: 8 },
    },
  );

  if (loading) return <div className="udd__empty"><Spin /></div>;
  if (!logs.length) return <div className="udd__empty"><Text type="secondary">{t('drawer.noActivity')}</Text></div>;

  return (
    <>
      <div className="udd__log-list">
        {logs.map((entry) => (
          <div key={entry.id} className="udd__log-entry">
            <Tag color={ACTION_COLOR[entry.action] ?? 'default'} style={{ margin: 0, fontSize: 11 }}>
              {t(`audit.actions.${entry.action}`, entry.action)}
            </Tag>
            <div className="udd__log-body">
              <span className="udd__log-details">{entry.details}</span>
              <Tooltip title={formatDate(entry.timestamp)}>
                <span className="udd__log-time">{formatRelativeTime(entry.timestamp, i18n.language)}</span>
              </Tooltip>
            </div>
          </div>
        ))}
      </div>
      {meta.totalPages > 1 && (
        <div className="udd__pagination">
          <Pagination
            current={meta.page}
            pageSize={meta.limit}
            total={meta.total}
            size="small"
            showSizeChanger={false}
            onChange={(p) => setQuery((q) => ({ ...q, page: p }))}
          />
        </div>
      )}
    </>
  );
}

// ─── Manager Tab ──────────────────────────────────────────────────────────────
function ManagerTab({ user, msgApi, onSuccess }) {
  const { t } = useTranslation('users');
  const run = useApiAction(msgApi);
  const [editing,    setEditing]    = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const { managers, options: managerOptions, loading: loadingManagers } =
    useManagers({ enabled: !!user, msgApi });

  // Reset to view mode when the drawer opens a different user
  useEffect(() => { setEditing(false); }, [user?.id]);

  const currentManager = managers.find((m) => m.id === user?.managerId);

  async function handleSave() {
    await run(
      () => reassignManager(user.id, selectedId),
      {
        successMsg: t('success.managerSaved'),
        onSuccess: (result) => { setEditing(false); onSuccess(result?.user); },
      },
    );
  }

  async function handleRemove() {
    await run(
      () => reassignManager(user.id, null),
      {
        successMsg: t('success.managerSaved'),
        onSuccess: (result) => onSuccess(result?.user),
      },
    );
  }

  return (
    <div className="udd__manager-section">
      <p className="udd__section-label">{t('drawer.currentManager')}</p>

      {/* ── View mode ── */}
      {!editing && (
        currentManager ? (
          <div className="udd__current-manager">
            <UserAvatar name={currentManager.fullName} role={ROLES.MANAGER} size="md" />
            <Text strong style={managerNameStyle}>{currentManager.fullName}</Text>
            <Tooltip title={t('drawer.changeManager')}>
              <Button
                type="text" size="small" icon={<EditOutlined />}
                onClick={() => { setSelectedId(user.managerId); setEditing(true); }}
              />
            </Tooltip>
            <Tooltip title={t('drawer.removeManager')}>
              <Popconfirm
                title={t('drawer.confirmRemove')}
                onConfirm={handleRemove}
                okText={t('confirm.yes')}
                cancelText={t('confirm.cancel')}
                okType="danger"
                placement="topRight"
              >
                <Button type="text" size="small" danger icon={<CloseCircleOutlined />} />
              </Popconfirm>
            </Tooltip>
          </div>
        ) : (
          <Button
            type="dashed" size="small" icon={<PlusOutlined />}
            onClick={() => { setSelectedId(null); setEditing(true); }}
          >
            {t('drawer.assignManager')}
          </Button>
        )
      )}

      {/* ── Edit mode ── */}
      {editing && (
        <div className="udd__manager-edit">
          <Select
            placeholder={t('drawer.selectManager')}
            loading={loadingManagers}
            options={managerOptions}
            value={selectedId}
            onChange={setSelectedId}
            allowClear
            onClear={() => setSelectedId(null)}
            style={{ flex: 1 }}
            autoFocus
          />
          <Button
            type="primary"
            onClick={handleSave}
            disabled={selectedId === user?.managerId}
          >
            {t('drawer.saveManager')}
          </Button>
          <Button onClick={() => setEditing(false)}>
            {t('drawer.cancelEdit')}
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Main Drawer ──────────────────────────────────────────────────────────────
export default function UserDetailDrawer({ open, user, onClose, onManagerSaved }) {
  const { t } = useTranslation('users');
  const [msgApi, ctxHolder] = message.useMessage();

  return (
    <>
      {ctxHolder}
      <Drawer
        open={open}
        onClose={onClose}
        title={t('drawer.title')}
        styles={{ wrapper: { width: 480 } }}
        destroyOnHidden
      >
        {user && (
          <>
            {/* Header: avatar + name + role */}
            <div className="udd__header">
              <UserAvatar name={user.fullName} role={user.role} size="lg" />
              <div className="udd__user-info">
                <span className="udd__user-name">{user.fullName}</span>
                <span className="udd__user-email">{user.email}</span>
                <RoleBadge role={user.role} />
              </div>
            </div>

            <Tabs
              items={[
                {
                  key: 'activity',
                  label: t('drawer.tabActivity'),
                  children: <ActivityTab userId={user.id} msgApi={msgApi} />,
                },
                {
                  key: 'manager',
                  label: t('drawer.tabManager'),
                  children: (
                    <ManagerTab
                      user={user}
                      msgApi={msgApi}
                      onSuccess={onManagerSaved}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
      </Drawer>
    </>
  );
}
