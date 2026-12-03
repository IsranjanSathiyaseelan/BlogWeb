import "./DashboardCharts.css";

type MonthCount = { month: string; count: number };

export function MonthlyCountChart({ data, emptyMessage }: { data: MonthCount[]; emptyMessage: string }) {
  const maximum = Math.max(0, ...data.map(({ count }) => count));
  if (maximum === 0) return <p className="workspace-panel-status">{emptyMessage}</p>;

  return (
    <ul className="monthly-chart">
      {data.map(({ month, count }) => (
        <li className="monthly-chart-point" key={month}>
          <strong>{count}</strong>
          <span className="monthly-chart-track" aria-hidden="true">
            <span className="monthly-chart-bar" style={{ height: `${count / maximum * 100}%` }} />
          </span>
          <span>{month}</span>
        </li>
      ))}
    </ul>
  );
}

export function CategoryDistributionChart({ data }: { data: { category: string; count: number }[] }) {
  const sorted = [...data].sort((first, second) => second.count - first.count || first.category.localeCompare(second.category));
  const total = sorted.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) return <p className="workspace-panel-status">No published categories yet.</p>;

  return (
    <ul className="category-chart">
      {sorted.map(({ category, count }) => (
        <li key={category}>
          <span>{category}</span> <strong>{count}</strong>
          <span className="category-chart-track" aria-hidden="true">
            <span style={{ width: `${count / total * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
