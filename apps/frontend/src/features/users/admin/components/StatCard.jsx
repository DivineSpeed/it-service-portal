/**
 * StatCard — a single admin-dashboard stat tile (icon, value, label),
 * optionally clickable (e.g. "N users without a manager" → filtered list)
 * and optionally highlighted (something needs attention).
 */
export default function StatCard({ icon, value, label, accent, loading, onClick, highlight }) {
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
