import { formatCurrency } from '../../utils/formatters';

export function DailyBarChart({ data = [], metric = 'revenue', title, color = 'green' }) {
  const maxVal = Math.max(1, ...data.map((d) => Number(d[metric] || 0)));

  return (
    <div className="card">
      <div className="flex-between mb-2">
        <h3 style={{ fontSize: 17 }}>{title}</h3>
        <span className="badge badge-neutral">Last 7 Days</span>
      </div>
      <div className="chart-bars">
        {data.map((point) => {
          const val = Number(point[metric] || 0);
          const pct = Math.max(val > 0 ? 6 : 2, Math.round((val / maxVal) * 100));
          const display =
            metric === 'revenue'
              ? val > 0
                ? formatCurrency(val)
                : '0'
              : metric === 'food_saved_kg'
              ? `${val}kg`
              : `${val}`;

          return (
            <div className="chart-col" key={point.date}>
              <span className="chart-val">{display}</span>
              <div className="chart-bar-wrap">
                <div
                  className={`chart-bar ${color === 'orange' ? 'orange' : ''}`}
                  style={{ height: `${pct}%` }}
                  title={`${point.label}: ${display}`}
                />
              </div>
              <span className="chart-lbl">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STATUS_COLORS = {
  pending: '#e06d1f',
  confirmed: '#2563eb',
  ready_for_pickup: '#0891b2',
  completed: '#1f7a4d',
  cancelled: '#b42318',
  rejected: '#991b1b',
};

export function StatusBreakdownChart({ data = [], title = 'Orders by Status' }) {
  const total = Math.max(1, data.reduce((sum, item) => sum + item.count, 0));

  return (
    <div className="card">
      <h3 style={{ fontSize: 17, marginBottom: 18 }}>{title}</h3>
      <div>
        {data.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div className="hbar-row" key={item.status}>
              <span className="text-sm font-semibold" style={{ width: 92 }}>
                {item.label}
              </span>
              <div className="hbar-track">
                <div
                  className="hbar-fill"
                  style={{
                    width: `${item.count > 0 ? Math.max(6, pct) : 0}%`,
                    background: STATUS_COLORS[item.status] || 'var(--green-700)',
                  }}
                />
              </div>
              <span className="text-sm font-bold" style={{ width: 32, textAlign: 'right' }}>
                {item.count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
