/**
 * DashboardPage — Admin statistics dashboard.
 *
 * Layout:
 *   Row 1: 4 stat cards  (Total · Active · Inactive · Added This Week)
 *   Row 2: Charts        (Users by Department bar + Users by Role donut)
 */

import { useMemo, useState } from 'react';
import { Spin, Empty, DatePicker, Tabs } from 'antd';
import {
  TeamOutlined,
  CheckCircleOutlined,
  StopOutlined,
  RiseOutlined,
  UserDeleteOutlined,
  FileDoneOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  DisconnectOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend, AreaChart, Area,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminStats } from '../../../../services/usersService';
import { queryKeys } from '../../../../constants/queryKeys';
import { AVATAR_BG } from '../../../../utils/avatar';
import './DashboardPage.css';

const { RangePicker } = DatePicker;

// ─── Colour palettes ──────────────────────────────────────────────────────────

const BAR_COLORS  = ['#014c73', '#2d7d9a', '#33596c', '#7c6e65', '#b45309', '#5a8a4a', '#7b5ea7'];
// Derived from AVATAR_BG (not a separately maintained copy) so this chart can
// never drift back out of sync with the avatar/role-badge colors elsewhere.
const ROLE_COLORS = AVATAR_BG;

// Fixed lifecycle order (not sorted by count, unlike the department bar) —
// a request's status is a funnel, not an unordered category, so reading top
// to bottom as "further along" is more useful than reading by magnitude.
// Colors mirror RequestStatusBadge.css's own status semantics exactly, so a
// bar here always means the same thing it does everywhere else in the app.
const STATUS_CHART_ORDER = ['SUBMITTED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];
const STATUS_COLORS = {
  SUBMITTED:   '#014c73',
  APPROVED:    '#22c55e',
  IN_PROGRESS: '#f59e0b',
  COMPLETED:   '#22c55e',
  REJECTED:    '#ef4444',
};

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, accent, loading, onClick, highlight }) {
  const className = [
    'dash__stat-card',
    onClick ? 'dash__stat-card--clickable' : '',
    highlight ? 'dash__stat-card--highlight' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={className}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <span className="dash__stat-icon" style={{ color: accent }}>{icon}</span>
      <div className="dash__stat-body">
        {loading
          ? <span className="dash__stat-value dash__stat-value--loading">—</span>
          : <span className="dash__stat-value">{value ?? '—'}</span>
        }
        <span className="dash__stat-label">{label}</span>
      </div>
    </div>
  );
}

// ─── Custom Recharts tooltip ──────────────────────────────────────────────────

function ChartTooltip({ active, payload, label, tLabel }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dash__tooltip">
      <p className="dash__tooltip-label">{label ?? payload[0]?.name}</p>
      <p className="dash__tooltip-value">{payload[0]?.value} {tLabel}</p>
    </div>
  );
}

// ─── Custom Pie label ─────────────────────────────────────────────────────────

function renderPieLabel({ percent }) {
  return percent > 0.04 ? `${(percent * 100).toFixed(0)}%` : '';
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { t } = useTranslation('users');
  const navigate = useNavigate();

  // Scoped to the `requests` half of the stats response only (per design —
  // `users` stats always show all-time, no date control needed there).
  const [statsRange, setStatsRange] = useState(null);
  const statsParams = useMemo(() => (
    statsRange
      ? {
          submittedFrom: statsRange[0]?.startOf('day').toISOString(),
          submittedTo:   statsRange[1]?.endOf('day').toISOString(),
        }
      : {}
  ), [statsRange]);

  const { data: stats, isLoading: loading, error } = useQuery({
    queryKey: [...queryKeys.stats.admin, statsParams],
    queryFn:  () => getAdminStats(statsParams),
  });

  const errorMsg = error?.response?.data?.error?.message ?? null;

  const deptData = stats?.users?.byDepartment ?? [];
  const roleData = stats
    ? Object.entries(stats.users.byRole).map(([role, count]) => ({
        name:  t(`roles.${role}`, role),
        value: count,
        fill:  ROLE_COLORS[role] ?? '#7c6e65',
      }))
    : [];

  const withoutManager = stats?.users?.withoutManager ?? 0;

  const cards = [
    { key: 'total',    icon: <TeamOutlined />,          label: t('stats.total'),         value: stats?.users?.total,         accent: 'var(--color-brand-navy)' },
    { key: 'active',   icon: <CheckCircleOutlined />,   label: t('stats.active'),        value: stats?.users?.active,        accent: 'var(--color-success)'    },
    { key: 'inactive', icon: <StopOutlined />,          label: t('stats.inactive'),      value: stats?.users?.inactive,      accent: 'var(--color-error)'      },
    { key: 'week',     icon: <RiseOutlined />,          label: t('stats.addedThisWeek'), value: stats?.users?.addedThisWeek, accent: 'var(--color-warning)'    },
    {
      key: 'noManager',
      icon: <UserDeleteOutlined />,
      label: t('stats.withoutManager'),
      value: withoutManager,
      accent: 'var(--color-error)',
      highlight: withoutManager > 0,
      onClick: withoutManager > 0
        ? () => navigate('/admin/users?hasManager=false')
        : undefined,
    },
  ];

  const agingWarning  = stats?.requests?.aging?.warning ?? 0;
  const agingCritical = stats?.requests?.aging?.critical ?? 0;
  const unassigned     = stats?.requests?.unassigned ?? 0;
  // The backend sends `unassigned: null` for a non-dispatcher IT admin (only
  // a dispatcher can act on it) — hide the card entirely once loaded rather
  // than showing a permanently-zero one; keep it while loading so the grid
  // doesn't jump once real data arrives.
  const showUnassignedCard = loading || stats?.requests?.unassigned !== null;

  const requestCards = [
    { key: 'reqTotal', icon: <FileDoneOutlined />,    label: t('stats.totalRequests'),      value: stats?.requests?.total,             accent: 'var(--color-brand-navy)' },
    { key: 'reqWeek',  icon: <CalendarOutlined />,     label: t('stats.submittedThisWeek'),  value: stats?.requests?.submittedThisWeek, accent: 'var(--color-success)'    },
    {
      key: 'reqAgingWarning',
      icon: <ClockCircleOutlined />,
      label: t('stats.agingWarning'),
      value: agingWarning,
      accent: 'var(--color-warning)',
      highlight: agingWarning > 0,
      onClick: agingWarning > 0
        ? () => navigate('/admin/requests?datePreset=48h')
        : undefined,
    },
    {
      key: 'reqAgingCritical',
      icon: <WarningOutlined />,
      label: t('stats.agingCritical'),
      value: agingCritical,
      accent: 'var(--color-error)',
      highlight: agingCritical > 0,
      onClick: agingCritical > 0
        ? () => navigate('/admin/requests?datePreset=96h')
        : undefined,
    },
    ...(showUnassignedCard ? [{
      key: 'reqUnassigned',
      icon: <DisconnectOutlined />,
      label: t('stats.unassigned'),
      value: unassigned,
      accent: 'var(--color-error)',
      onClick: unassigned > 0
        ? () => navigate('/admin/requests?unassigned=true')
        : undefined,
      highlight: unassigned > 0,
    }] : []),
  ];

  const statusData = STATUS_CHART_ORDER.map((status) => ({
    status,
    name:  t(`status.${status}`, { ns: 'requests' }),
    count: stats?.requests?.byStatus?.[status] ?? 0,
  }));
  const hasStatusData = statusData.some((d) => d.count > 0);

  const trendData = (stats?.requests?.trend ?? []).map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  }));
  const hasTrendData = trendData.some((d) => d.count > 0);
  // Thins the X-axis down to ~6 visible ticks regardless of window length —
  // a 90-day range would otherwise cram 90 overlapping date labels.
  const trendTickInterval = Math.max(0, Math.ceil(trendData.length / 6) - 1);

  const typeData = (stats?.requests?.byType ?? []).map((d) => ({
    ...d,
    name: d.requestType === '__OTHER__' ? t('stats.otherTypes') : d.requestType,
  }));
  const hasTypeData = typeData.some((d) => d.count > 0);

  const usersTab = (
    <div className="dash__tab-content">
      <div className="dash__cards">
        {cards.map(({ key, ...cardProps }) => (
          <StatCard key={key} loading={loading} {...cardProps} />
        ))}
      </div>

      <div className="dash__charts">

        <div className="dash__chart-card">
          <h3 className="dash__chart-title">{t('stats.byDepartment')}</h3>
          {loading ? (
            <div className="dash__chart-loader"><Spin /></div>
          ) : deptData.length === 0 ? (
            <Empty description={t('stats.noDeptData')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deptData} layout="vertical" margin={{ left: 12, right: 24, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 12 }} width={110} />
                <Tooltip content={<ChartTooltip tLabel={t('stats.usersLabel')} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {deptData.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="dash__chart-card">
          <h3 className="dash__chart-title">{t('stats.byRole')}</h3>
          {loading ? (
            <div className="dash__chart-loader"><Spin /></div>
          ) : roleData.length === 0 ? (
            <Empty description={t('stats.noData')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={roleData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={3}
                  label={renderPieLabel}
                  labelLine={false}
                >
                  {roleData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip tLabel={t('stats.usersLabel')} />} />
                <Legend
                  formatter={(value) => (
                    <span style={{ fontSize: 12 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>
    </div>
  );

  const requestsTab = (
    <div className="dash__tab-content">
      <div className="dash__filter-row">
        <RangePicker
          value={statsRange}
          onChange={setStatsRange}
          allowClear
          placeholder={[t('stats.rangeFrom'), t('stats.rangeTo')]}
          size="small"
        />
      </div>

      <div className="dash__cards">
        {requestCards.map(({ key, ...cardProps }) => (
          <StatCard key={key} loading={loading} {...cardProps} />
        ))}
      </div>

      <div className="dash__charts">

        <div className="dash__chart-card">
          <h3 className="dash__chart-title">{t('stats.byStatus')}</h3>
          {loading ? (
            <div className="dash__chart-loader"><Spin /></div>
          ) : !hasStatusData ? (
            <Empty description={t('stats.noRequestsData')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusData} layout="vertical" margin={{ left: 12, right: 24, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={110} />
                <Tooltip content={<ChartTooltip tLabel={t('stats.requestsLabel')} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {statusData.map((d) => (
                    <Cell key={d.status} fill={STATUS_COLORS[d.status]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="dash__chart-card">
          <h3 className="dash__chart-title">{t('stats.byType')}</h3>
          {loading ? (
            <div className="dash__chart-loader"><Spin /></div>
          ) : !hasTypeData ? (
            <Empty description={t('stats.noRequestsData')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={typeData} layout="vertical" margin={{ left: 12, right: 24, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={110} />
                <Tooltip content={<ChartTooltip tLabel={t('stats.requestsLabel')} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {typeData.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>

      <div className="dash__charts dash__charts--single">
        <div className="dash__chart-card">
          <h3 className="dash__chart-title">{t('stats.trend')}</h3>
          {loading ? (
            <div className="dash__chart-loader"><Spin /></div>
          ) : !hasTrendData ? (
            <Empty description={t('stats.noRequestsData')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendData} margin={{ left: 4, right: 16, top: 8, bottom: 4 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12 }}
                  interval={trendTickInterval}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} width={32} />
                <Tooltip content={<ChartTooltip tLabel={t('stats.requestsLabel')} />} cursor={{ stroke: 'var(--color-brand-navy)', strokeWidth: 1 }} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--color-brand-navy)"
                  strokeWidth={2}
                  fill="var(--color-brand-navy-alpha-15)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="dash">
      <Tabs
        className="dash__tabs"
        items={[
          { key: 'users', label: t('stats.usersSection'), children: usersTab },
          { key: 'requests', label: t('stats.requestsSection'), children: requestsTab },
        ]}
      />

      {errorMsg && !loading && (
        <p className="dash__error">{errorMsg}</p>
      )}

    </div>
  );
}
