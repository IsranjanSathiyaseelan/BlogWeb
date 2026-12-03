import { Link } from "react-router-dom";
import { fetchUserActivityChart, fetchUserCategoryChart } from "../api/charts";
import { getUserDashboard } from "../api/dashboard";
import { CategoryDistributionChart, MonthlyCountChart } from "../components/common/charts/DashboardCharts";
import { DashboardHeading, DashboardPanel, DashboardStatus, MetricCard } from "../components/workspace/DashboardSections";
import useAuth from "../hooks/useAuth";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { formatPostDate } from "../utils/posts";

export default function UserDashboard() {
  const { user } = useAuth();
  const summary = useDashboardResource(getUserDashboard);
  const activity = useDashboardResource(fetchUserActivityChart);
  const categories = useDashboardResource(fetchUserCategoryChart);
  const profile = summary.data?.user;
  const name = (profile?.name || user?.name)?.trim().split(/\s+/)[0];
  const posts = summary.data?.blogs;

  return (
    <div className="workspace-overview">
      <DashboardHeading
        title={name ? `Welcome back, ${name}` : "Writer overview"}
        description="Manage your published articles and see what you’ve been writing."
        actions={<Link to="/myblog#article-title" className="workspace-action workspace-action--primary">Write an article</Link>}
      />
      <dl className="workspace-metrics">
        <MetricCard label="Published articles" value={posts?.length} loading={summary.status === "loading"} />
        <MetricCard label="Member since" value={profile && formatPostDate(profile.createdAt)} loading={summary.status === "loading"} />
      </dl>
      <DashboardPanel wide title="Recent articles" actions={
        <Link to="/myblog" className="workspace-action">Manage articles</Link>
      }>
        {summary.status !== "ready" ? (
          <DashboardStatus status={summary.status} reload={summary.reload} name="your articles" />
        ) : summary.data.blogs.length === 0 ? (
          <p className="workspace-panel-status">Your published articles will appear here.</p>
        ) : (
          <ul className="workspace-recent">
            {summary.data.blogs.slice(0, 5).map((post) => {
              const date = formatPostDate(post.createdAt);
              return (
                <li key={post.id}>
                  <Link to={post.slug ? `/blog/${encodeURIComponent(post.slug)}` : "/myblog"}>{post.title}</Link>
                  {date && <time dateTime={post.createdAt.toISOString()}>{date}</time>}
                  {post.category && <p>{post.category}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </DashboardPanel>
      <div className="workspace-panel-grid">
        <DashboardPanel title="Publishing activity" description="Articles published by month">
          {activity.status === "ready" ?
            <MonthlyCountChart data={activity.data.map(({ month, articles }) => ({ month, count: articles }))}
              emptyMessage="No articles published in this period." /> :
            <DashboardStatus status={activity.status} reload={activity.reload} name="publishing activity" />}
        </DashboardPanel>
        <DashboardPanel title="Topics" description="Published articles by category">
          {categories.status === "ready" ? <CategoryDistributionChart data={categories.data} /> :
            <DashboardStatus status={categories.status} reload={categories.reload} name="topics" />}
        </DashboardPanel>
      </div>
    </div>
  );
}
