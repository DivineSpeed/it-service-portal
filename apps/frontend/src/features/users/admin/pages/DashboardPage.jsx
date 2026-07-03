/**
 * AdminDashboardPage — placeholder for the admin statistics dashboard.
 * Will be filled with real stat cards + charts in a future sprint.
 */
import { TeamOutlined, FileTextOutlined, CheckCircleOutlined } from '@ant-design/icons';
import './DashboardPage.css';

const STAT_CARDS = [
  { key: 'users',     icon: <TeamOutlined />,        label: 'Total Users',       color: 'var(--color-brand-navy)' },
  { key: 'requests',  icon: <FileTextOutlined />,    label: 'Pending Requests',  color: 'var(--color-warning)'    },
  { key: 'approvals', icon: <CheckCircleOutlined />, label: 'Pending Approvals', color: 'var(--color-success)'    },
];

export default function DashboardPage() {
  return (
    <div className="admin-dash-home">
      <div className="admin-dash-home__cards">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="admin-dash-home__card">
            <span className="admin-dash-home__card-icon" style={{ color: card.color }}>
              {card.icon}
            </span>
            <div className="admin-dash-home__card-body">
              <span className="admin-dash-home__card-value">—</span>
              <span className="admin-dash-home__card-label">{card.label}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="admin-dash-home__hint">
        Statistics and analytics coming in a future sprint.
      </p>
    </div>
  );
}
