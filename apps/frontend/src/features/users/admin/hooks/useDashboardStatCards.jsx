import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  TeamOutlined, CheckCircleOutlined, StopOutlined, RiseOutlined, UserDeleteOutlined,
  FileDoneOutlined, CalendarOutlined, ClockCircleOutlined, WarningOutlined, DisconnectOutlined,
} from '@ant-design/icons';
import { ROUTES } from '../../../../constants/routes';

/**
 * Builds the Users-tab and Requests-tab stat-card configs (icon, value,
 * accent, click-through-to-filtered-list behavior) from the raw stats
 * response — kept out of DashboardPage.jsx so the page stays a thin
 * data-fetch + tab-composition orchestrator.
 */
export function useDashboardStatCards(stats, loading) {
  const { t } = useTranslation('users');
  const navigate = useNavigate();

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
        ? () => navigate(`${ROUTES.admin.users}?hasManager=false`)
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
        ? () => navigate(`${ROUTES.admin.requestsQueue}?datePreset=48h`)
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
        ? () => navigate(`${ROUTES.admin.requestsQueue}?datePreset=96h`)
        : undefined,
    },
    ...(showUnassignedCard ? [{
      key: 'reqUnassigned',
      icon: <DisconnectOutlined />,
      label: t('stats.unassigned'),
      value: unassigned,
      accent: 'var(--color-error)',
      onClick: unassigned > 0
        ? () => navigate(`${ROUTES.admin.requestsQueue}?unassigned=true`)
        : undefined,
      highlight: unassigned > 0,
    }] : []),
  ];

  return { cards, requestCards };
}
