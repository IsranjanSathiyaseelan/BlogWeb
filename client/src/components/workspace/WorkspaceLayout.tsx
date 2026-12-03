import { Link, NavLink, Outlet } from "react-router-dom";
import Button from "../common/button/Button";
import { useSignOut } from "../../hooks/useSignOut";
import "./Workspace.css";

type WorkspaceLayoutProps = {
  title: string;
  links: readonly { to: string; label: string }[];
  account?: { name: string; email: string };
  logout: () => Promise<void>;
  onSignOut?: () => void;
};

export default function WorkspaceLayout({ title, links, account, logout, onSignOut }: WorkspaceLayoutProps) {
  const { signOut, signingOut, error } = useSignOut(logout, onSignOut);

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-content">Skip to content</a>
      <aside className="workspace-sidebar">
        <div className="workspace-brand">
          <Link to="/">BlogWeb</Link>
          <span>{title}</span>
        </div>
        <nav className="workspace-nav" aria-label={`${title} navigation`}>
          {links.map(({ to, label }) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        </nav>
      </aside>
      <div className="workspace-body">
        <header className="workspace-topbar">
          {account ? (
            <div className="workspace-account">
              <span className="workspace-avatar" aria-hidden="true">{account.name.trim().charAt(0).toUpperCase() || "B"}</span>
              <div><strong>{account.name}</strong><span>{account.email}</span></div>
            </div>
          ) : <span className="workspace-context">Administrator</span>}
          <div className="workspace-account-actions">
            <Link to="/" className="workspace-site-link">View blog <span aria-hidden="true">↗</span></Link>
            <Button variant="secondary" disabled={signingOut} onClick={signOut}>
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
          {error && <p className="workspace-error" role="alert">{error}</p>}
        </header>
        <main className="workspace-content" id="workspace-content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  );
}
