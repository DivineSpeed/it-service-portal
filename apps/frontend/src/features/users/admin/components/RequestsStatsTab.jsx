/**
 * RequestsStatsTab — DashboardPage's "Requests" tab: date-range filter, stat
 * cards, status/type bar charts, and a submission trend area chart.
 * Presentational — all data is shaped upstream by useDashboardStatCards/
 * useDashboardChartData.
 */

import { Spin, Empty, DatePicker } from 'antd';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  AreaChart, Area,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import StatCard from './StatCard';
import ChartTooltip from './ChartTooltip';
import { BAR_COLORS, STATUS_COLORS } from '../utils/dashboardChartConstants';

const { RangePicker } = DatePicker;

export default function RequestsStatsTab({
  requestCards, loading, statsRange, onRangeChange,
  statusData, hasStatusData,
  typeData, hasTypeData,
  trendData, hasTrendData, trendTickInterval,
}) {
  const { t } = useTranslation('users');

  return (
    <div className="dash__tab-content">
      <div className="dash__filter-row">
        <RangePicker
          value={statsRange}
          onChange={onRangeChange}
          allowClear
          placeholder={[t('stats.rangeFrom'), t('stats.rangeTo')]}
          size="small"
          disabledDate={(current, { from }) => (from ? current.isBefore(from, 'day') : false)}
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
}
