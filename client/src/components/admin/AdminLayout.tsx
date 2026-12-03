import { useNavigate } from "react-router-dom";
import { logoutAdmin } from "../../api/admin";
import WorkspaceLayout from "../workspace/WorkspaceLayout";

const links = [
  { to: "/admin/dashboard", label: "Overview" },
  { to: "/admin/posts", label: "Posts" },
  { to: "/admin/users", label: "Users" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  return (
    <WorkspaceLayout
      title="Admin console"
      links={links}
      logout={logoutAdmin}
      onSignOut={() => navigate("/admin/login", { replace: true })}
    />
  );
}
