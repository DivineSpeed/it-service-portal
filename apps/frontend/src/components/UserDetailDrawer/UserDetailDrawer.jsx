/**
 * UserDetailDrawer — slide-in panel with two tabs:
 *   1. Activity Log  — paginated audit history for the selected user
 *   2. Manager       — view / assign / remove manager relationship
 */

import { useState, useEffect } from 'react';
import {
  Drawer, Tabs, Tooltip, Pagination,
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
import { ROLES, hasRole }    from '../../constants/roles';
import { PROFILE_TEXT_MAX_LENGTH, PROFILE_SHORT_TEXT_MAX_LENGTH } from '../../constants/fieldLimits';
import { formatDate, formatRelativeTime } from '../../utils/format';
import { formatAuditDetails } from '../../utils/auditDetails';
import { getUserAuditLog, reassignManager, updateUserProfile, getUserTeam } from '../../services/usersService';
import './UserDetailDrawer.css';

const { Text } = Typography;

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
      <div className="udd__pagination">
        <Pagination
          current={meta.page}
          pageSize={meta.limit}
          total={meta.total}
          size="small"
          showSizeChanger={false}
          showTotal={(total, range) => t('common:table.totalRange', {
            from: range[0], to: range[1], total, noun: t('common:table.nouns.entries'),
          })}
          onChange={(page, limit) => setQuery((q) => ({ ...q, page, limit }))}
        />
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
            showSearch
            placeholder={t('drawer.selectManager')}
            loading={loadingManagers}
            options={managerOptions}
            value={selectedId}
            onChange={setSelectedId}
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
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
  { key: 'fullName',   labelKey: 'drawer.profile.fullName',   required: true, maxLength: PROFILE_TEXT_MAX_LENGTH },
  { key: 'department', labelKey: 'drawer.profile.department', maxLength: PROFILE_TEXT_MAX_LENGTH },
  { key: 'jobTitle',   labelKey: 'drawer.profile.jobTitle',   maxLength: PROFILE_TEXT_MAX_LENGTH },
  { key: 'subsidiary', labelKey: 'drawer.profile.subsidiary', maxLength: PROFILE_SHORT_TEXT_MAX_LENGTH },
  { key: 'site',       labelKey: 'drawer.profile.site',       maxLength: PROFILE_SHORT_TEXT_MAX_LENGTH },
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
                maxLength={f.maxLength}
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

// ─── Team Tab ─────────────────────────────────────────────────────────────────
// Shown for MANAGER holders (including dual-role AdminManagers, who hold
// MANAGER too — no special-casing needed) — direct reports + whatever's
// currently awaiting their own approval.
function TeamTab({ userId, msgApi }) {
  const { t, i18n } = useTranslation('users');
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState({ subordinates: [], pendingApprovals: [] });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getUserTeam(userId)
      .then((result) => { if (!cancelled) setTeam(result); })
      .catch(() => { if (!cancelled) msgApi.error(t('drawer.team.loadFailed')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, msgApi, t]);

  if (loading) return <div className="udd__empty"><Spin /></div>;

  return (
    <div className="udd__team-section">
      <p className="udd__section-label">{t('drawer.team.directReports')}</p>
      {team.subordinates.length ? (
        <div className="udd__team-list">
          {team.subordinates.map((sub) => (
            <div key={sub.id} className="udd__team-row">
              <UserAvatar name={sub.fullName} role={ROLES.EMPLOYEE} size="sm" />
              <div className="udd__team-row-info">
                <Text strong style={{ fontSize: 13 }}>{sub.fullName}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{sub.jobTitle || sub.email}</Text>
              </div>
              {!sub.isActive && <Text type="danger" style={{ fontSize: 11 }}>{t('drawer.team.inactive')}</Text>}
            </div>
          ))}
        </div>
      ) : (
        <Text type="secondary" italic>{t('drawer.team.noReports')}</Text>
      )}

      <div className="udd__profile-divider" />

      <p className="udd__section-label">{t('drawer.team.pendingApprovals')}</p>
      {team.pendingApprovals.length ? (
        <div className="udd__team-list">
          {team.pendingApprovals.map((req) => (
            <div key={req.id} className="udd__team-row">
              <div className="udd__team-row-info">
                <Text strong style={{ fontSize: 13 }}>{req.title}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{req.requester?.fullName}</Text>
              </div>
              <Tooltip title={formatDate(req.submittedAt)}>
                <span className="udd__log-time">{formatRelativeTime(req.submittedAt, i18n.language)}</span>
              </Tooltip>
            </div>
          ))}
        </div>
      ) : (
        <Text type="secondary" italic>{t('drawer.team.noPendingApprovals')}</Text>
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
              </div>
              <RoleBadge role={user.role} />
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
                ...(hasRole(user.role, ROLES.MANAGER) ? [{
                  key: 'team',
                  label: t('drawer.tabTeam'),
                  children: <TeamTab userId={user.id} msgApi={msgApi} />,
                }] : []),
              ]}
            />
          </>
        )}
      </Drawer>
    </>
  );
}
