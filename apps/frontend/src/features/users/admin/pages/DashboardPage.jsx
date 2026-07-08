/**
 * DashboardPage — Admin statistics dashboard.
 *
 * Layout:
 *   Row 1: 4 stat cards  (Total · Active · Inactive · Added This Week)
 *   Row 2: Charts        (Users by Department bar + Users by Role donut)
 */

import { Spin, Empty } from 'antd';
import {
  TeamOutlined,
  CheckCircleOutlined,
  StopOutlined,
  RiseOutlined,
  UserDeleteOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminStats } from '../../../../services/usersService';
import { queryKeys } from '../../../../constants/queryKeys';
import './DashboardPage.css';

// ─── Colour palettes ──────────────────────────────────────────────────────────

const BAR_COLORS  = ['#014c73', '#2d7d9a', '#33596c', '#7c6e65', '#b45309', '#5a8a4a', '#7b5ea7'];
const ROLE_COLORS = {
  EMPLOYEE:         '#33596c',
  MANAGER:          '#014c73',
  IT_ADMINISTRATOR: '#b45309',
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

function renderPieLabel({ name, percent }) {
  return percent > 0.04 ? `${(percent * 100).toFixed(0)}%` : '';
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { t } = useTranslation('users');
  const navigate = useNavigate();

  const { data: stats, isLoading: loading, error } = useQuery({
    queryKey: queryKeys.stats.admin,
    queryFn:  getAdminStats,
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

  return (
    <div className="dash">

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

      {errorMsg && !loading && (
        <p className="dash__error">{errorMsg}</p>
      )}

    </div>
  );
}
