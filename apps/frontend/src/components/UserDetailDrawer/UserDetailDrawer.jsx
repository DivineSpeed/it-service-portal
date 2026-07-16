/**
 * UserDetailDrawer — slide-in panel with two tabs:
 *   1. Activity Log  — paginated audit history for the selected user
 *   2. Manager       — view / assign / remove manager relationship
 */

import { useState, useEffect } from 'react';
import {
  Drawer, Tabs, Tooltip,
  Select, Input, Button, message, Typography, Spin, Popconfirm,
} from 'antd';
import {
  EditOutlined, PlusOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import { useTranslation }    from 'react-i18next';
import RoleBadge             from '../RoleBadge/RoleBadge';
import AuditActionBadge      from '../AuditActionBadge/AuditActionBadge';
import UserAvatar             from '../UserAvatar/UserAvatar';
import { useApiAction }      from '../../hooks/useApiAction';
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery';
import { useManagers }       from '../../hooks/useManagers';
import { queryKeys }         from '../../constants/queryKeys';
import { ROLES }             from '../../constants/roles';
import { formatDate, formatRelativeTime } from '../../utils/format';
import { formatAuditDetails } from '../../utils/auditDetails';
import { getUserAuditLog, reassignManager, updateUserProfile } from '../../services/usersService';
import './UserDetailDrawer.css';

const { Text } = Typography;

// ─── Hoisted style constants (F4) ────────────────────────────────────────────
const managerNameStyle   = { flex: 1, fontSize: 13 };

// ─── Activity Log Tab ─────────────────────────────────────────────────────────
function ActivityTab({ userId, msgApi }) {
  const { t, i18n } = useTranslation('users');

  const { data: logs, loading } = usePaginatedQuery(
    (params) => getUserAuditLog(userId, params),
    {
      queryKey: queryKeys.users.audit(userId),
      msgApi,
      errorMsg: t('error.loadFailed'),
      defaults: { limit: 10, page: 1 },
    },
  );

  if (loading) return <div className="udd__empty"><Spin /></div>;
  if (!logs.length) return <div className="udd__empty"><Text type="secondary">{t('drawer.noActivity')}</Text></div>;

  return (
    <>
      <div className="udd__log-list">
        {logs.map((entry) => (
          <div key={entry.id} className="udd__log-entry">
            <AuditActionBadge action={entry.action} />
            <div className="udd__log-body">
              <span className="udd__log-details">
                {formatAuditDetails(entry, t)}
              </span>
              <Tooltip title={formatDate(entry.timestamp)}>
                <span className="udd__log-time">{formatRelativeTime(entry.timestamp, i18n.language)}</span>
              </Tooltip>
            </div>
          </div>
        ))}
      </div>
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

// ─── Profile Fields Tab ───────────────────────────────────────────────────────
// Admin-set fallback for fields a real company AD may not reliably supply
// (only username/email/CIN/password are guaranteed) — see auth.service.js's
// login sync, which now leaves these alone once set here rather than
// silently reverting them to blank on the next login.
const PROFILE_FIELDS = [
  { key: 'fullName',   labelKey: 'drawer.profile.fullName',   required: true },
  { key: 'department', labelKey: 'drawer.profile.department' },
  { key: 'jobTitle',   labelKey: 'drawer.profile.jobTitle' },
  { key: 'subsidiary', labelKey: 'drawer.profile.subsidiary' },
  { key: 'site',       labelKey: 'drawer.profile.site' },
];

function ProfileFieldsTab({ user, msgApi, onSuccess }) {
  const { t } = useTranslation('users');
  const run = useApiAction(msgApi);
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({});
  const [saving, setSaving]   = useState(false);

  useEffect(() => { setEditing(false); }, [user?.id]);

  function startEditing() {
    setForm(Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, user?.[f.key] ?? ''])));
    setEditing(true);
  }

  async function handleSave() {
    if (!form.fullName?.trim()) return;
    setSaving(true);
    try {
      await run(
        () => updateUserProfile(user.id, {
          fullName:   form.fullName.trim(),
          department: form.department?.trim() || null,
          jobTitle:   form.jobTitle?.trim() || null,
          subsidiary: form.subsidiary?.trim() || null,
          site:       form.site?.trim() || null,
        }),
        {
          successMsg: t('success.profileSaved'),
          onSuccess: (result) => { setEditing(false); onSuccess(result?.user); },
        },
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="udd__manager-section">
      {!editing ? (
        <>
          {PROFILE_FIELDS.map((f) => (
            <div key={f.key} className="udd__profile-row">
              <span className="udd__section-label">{t(f.labelKey)}</span>
              <span className="udd__profile-value">
                {user?.[f.key] || <Text type="secondary" italic>{t('drawer.profile.notSet')}</Text>}
              </span>
            </div>
          ))}
          <Button type="dashed" size="small" icon={<EditOutlined />} onClick={startEditing} style={{ marginTop: 8 }}>
            {t('drawer.profile.edit')}
          </Button>
        </>
      ) : (
        <div className="udd__profile-edit">
          {PROFILE_FIELDS.map((f) => (
            <div key={f.key} className="udd__profile-row">
              <span className="udd__section-label">{t(f.labelKey)}</span>
              <Input
                value={form[f.key]}
                onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                placeholder={f.required ? undefined : t('drawer.profile.notSet')}
                allowClear
              />
            </div>
          ))}
          <div className="udd__profile-edit-actions">
            <Button type="primary" loading={saving} onClick={handleSave} disabled={!form.fullName?.trim()}>
              {t('drawer.saveManager')}
            </Button>
            <Button onClick={() => setEditing(false)}>
              {t('drawer.cancelEdit')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Drawer ──────────────────────────────────────────────────────────────
export default function UserDetailDrawer({ open, user, onClose, onManagerSaved, onProfileSaved }) {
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
                  key: 'profile',
                  label: t('drawer.tabProfile'),
                  children: (
                    <>
                      <ManagerTab
                        user={user}
                        msgApi={msgApi}
                        onSuccess={onManagerSaved}
                      />
                      <div className="udd__profile-divider" />
                      <ProfileFieldsTab
                        user={user}
                        msgApi={msgApi}
                        onSuccess={onProfileSaved}
                      />
                    </>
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
