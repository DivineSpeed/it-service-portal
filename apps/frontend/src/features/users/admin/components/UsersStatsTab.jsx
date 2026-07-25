/**
 * UsersStatsTab — DashboardPage's "Users" tab: stat cards + department bar
 * chart + role donut chart. Presentational — all data is shaped upstream by
 * useDashboardStatCards/useDashboardChartData.
 */

import { Spin, Empty } from 'antd';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import StatCard from './StatCard';
import ChartTooltip from './ChartTooltip';
import { BAR_COLORS, renderPieLabel } from '../utils/dashboardChartConstants';

export default function UsersStatsTab({ cards, loading, deptData, roleData }) {
  const { t } = useTranslation('users');

  return (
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
              <PieChart margin={{ top: 30, right: 10, bottom: 0, left: 10 }}>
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
}
