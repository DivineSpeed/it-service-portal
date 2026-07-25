/** ChartTooltip — shared Recharts tooltip renderer for every admin-dashboard chart. */
export default function ChartTooltip({ active, payload, label, tLabel }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dash__tooltip">
      <p className="dash__tooltip-label">{label ?? payload[0]?.name}</p>
      <p className="dash__tooltip-value">{payload[0]?.value} {tLabel}</p>
    </div>
  );
}
