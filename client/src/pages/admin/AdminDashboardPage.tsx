import { Link } from "react-router-dom";
import { fetchAdminMetrics } from "../../api/admin";
import { fetchAdminActivityChart, fetchAdminCategoryChart, fetchAdminUserGrowthChart } from "../../api/charts";
import { CategoryDistributionChart, MonthlyCountChart } from "../../components/common/charts/DashboardCharts";
import { DashboardHeading, DashboardPanel, DashboardStatus, MetricCard } from "../../components/workspace/DashboardSections";
import { useDashboardResource } from "../../hooks/useDashboardResource";

export default function AdminDashboardPage() {
  const summary = useDashboardResource(fetchAdminMetrics);
  const activity = useDashboardResource(fetchAdminActivityChart);
  const categories = useDashboardResource(fetchAdminCategoryChart);
  const growth = useDashboardResource(fetchAdminUserGrowthChart);

  return (
    <div className="workspace-overview">
      <DashboardHeading
        title="Admin overview"
        description="Track publishing and registrations across BlogWeb."
        actions={<>
          <Link to="/admin/users" className="workspace-action">Manage users</Link>
          <Link to="/admin/posts" className="workspace-action workspace-action--primary">Manage posts</Link>
        </>}
      />
      {summary.status === "error" && <DashboardStatus status="error" reload={summary.reload} name="platform totals" />}
      <dl className="workspace-metrics">
        <MetricCard label="Published posts" value={summary.data?.totalBlogs?.toLocaleString()} loading={summary.status === "loading"} />
        <MetricCard label="Registered users" value={summary.data?.totalUsers?.toLocaleString()} loading={summary.status === "loading"} />
      </dl>
      <div className="workspace-panel-grid">
        <DashboardPanel title="Publishing activity" description="Articles published by month">
          {activity.status === "ready" ?
            <MonthlyCountChart data={activity.data.map(({ month, articles }) => ({ month, count: articles }))}
              emptyMessage="No articles published in this period." /> :
            <DashboardStatus status={activity.status} reload={activity.reload} name="publishing activity" />}
        </DashboardPanel>
        <DashboardPanel title="New registrations" description="Accounts created by month">
          {growth.status === "ready" ?
            <MonthlyCountChart data={growth.data.map(({ month, users }) => ({ month, count: users }))}
              emptyMessage="No registrations in this period." /> :
            <DashboardStatus status={growth.status} reload={growth.reload} name="new registrations" />}
        </DashboardPanel>
        <DashboardPanel wide title="Content categories" description="Published posts by category">
          {categories.status === "ready" ? <CategoryDistributionChart data={categories.data} /> :
            <DashboardStatus status={categories.status} reload={categories.reload} name="content categories" />}
        </DashboardPanel>
      </div>
    </div>
  );
}
