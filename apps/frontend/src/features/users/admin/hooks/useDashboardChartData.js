import { useTranslation } from 'react-i18next';
import { STATUS_CHART_ORDER, ROLE_COLORS } from '../utils/dashboardChartConstants';

/**
 * Shapes the raw stats response into chart-ready data for both dashboard
 * tabs — kept out of DashboardPage.jsx so the page stays a thin data-fetch
 * + tab-composition orchestrator.
 */
export function useDashboardChartData(stats) {
  const { t } = useTranslation('users');

  const deptData = stats?.users?.byDepartment ?? [];
  const roleData = stats
    ? Object.entries(stats.users.byRole).map(([role, count]) => ({
        name:  t(`roles.${role}`, role),
        value: count,
        fill:  ROLE_COLORS[role] ?? '#7c6e65',
      }))
    : [];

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

  return {
    deptData, roleData,
    statusData, hasStatusData,
    trendData, hasTrendData, trendTickInterval,
    typeData, hasTypeData,
  };
}
