import useAuth from "../../hooks/useAuth";
import WorkspaceLayout from "../workspace/WorkspaceLayout";

const links = [
  { to: "/dashboard", label: "Overview" },
  { to: "/myblog", label: "My articles" },
];

export default function UserLayout() {
  const { user, logout } = useAuth();
  return <WorkspaceLayout title="Writer studio" links={links} account={user ?? undefined} logout={logout} />;
}
