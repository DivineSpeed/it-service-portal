/**
 * DashboardPage — Admin statistics dashboard.
 *
 * A thin data-fetch + tab-composition orchestrator: card configs live in
 * useDashboardStatCards, chart-ready data shaping lives in
 * useDashboardChartData, and each tab's own markup lives in
 * UsersStatsTab/RequestsStatsTab (../components).
 */

import { useMemo, useState } from 'react';
import { Tabs } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminStats } from '../../../../services/usersService';
import { queryKeys } from '../../../../constants/queryKeys';
import { useDashboardStatCards } from '../hooks/useDashboardStatCards';
import { useDashboardChartData } from '../hooks/useDashboardChartData';
import UsersStatsTab from '../components/UsersStatsTab';
import RequestsStatsTab from '../components/RequestsStatsTab';
import './DashboardPage.css';

export default function DashboardPage() {
  const { t } = useTranslation('users');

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

  const { cards, requestCards } = useDashboardStatCards(stats, loading);
  const chartData = useDashboardChartData(stats);

  return (
    <div className="dash">
      <Tabs
        className="dash__tabs"
        items={[
          {
            key: 'users',
            label: t('stats.usersSection'),
            children: (
              <UsersStatsTab
                cards={cards}
                loading={loading}
                deptData={chartData.deptData}
                roleData={chartData.roleData}
              />
            ),
          },
          {
            key: 'requests',
            label: t('stats.requestsSection'),
            children: (
              <RequestsStatsTab
                requestCards={requestCards}
                loading={loading}
                statsRange={statsRange}
                onRangeChange={setStatsRange}
                statusData={chartData.statusData}
                hasStatusData={chartData.hasStatusData}
                typeData={chartData.typeData}
                hasTypeData={chartData.hasTypeData}
                trendData={chartData.trendData}
                hasTrendData={chartData.hasTrendData}
                trendTickInterval={chartData.trendTickInterval}
              />
            ),
          },
        ]}
      />

      {errorMsg && !loading && (
        <p className="dash__error">{errorMsg}</p>
      )}
    </div>
  );
}
