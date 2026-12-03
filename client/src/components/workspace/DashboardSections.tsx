import type { ReactNode } from "react";
import Button from "../common/button/Button";
import "./DashboardSections.css";

export function DashboardHeading({ title, description, actions }: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="workspace-heading">
      <div><h1>{title}</h1><p>{description}</p></div>
      {actions && <div className="workspace-heading-actions">{actions}</div>}
    </header>
  );
}

export function MetricCard({ label, value, loading }: {
  label: string;
  value?: number | string;
  loading: boolean;
}) {
  return (
    <div className="workspace-metric">
      <dt>{label}</dt>
      <dd>{loading ? "…" : value ?? "—"}</dd>
    </div>
  );
}

export function DashboardStatus({ status, reload, name }: {
  status: "loading" | "error";
  reload: () => void;
  name: string;
}) {
  if (status === "loading") return <p className="workspace-panel-status" role="status">Loading {name}…</p>;

  return (
    <div className="workspace-panel-status">
      <p role="alert">Unable to load {name}.</p>
      <Button variant="secondary" onClick={reload}>Retry</Button>
    </div>
  );
}

export function DashboardPanel({ title, description, children, actions, wide }: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className={`workspace-panel${wide ? " workspace-panel--wide" : ""}`}>
      <header className="workspace-panel-heading">
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
        {actions}
      </header>
      {children}
    </section>
  );
}
