import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { verifyAdminSession } from "../../api/admin";
import { requestStatus } from "../../api/requestStatus";

const AdminGuard = () => {
  const location = useLocation();
  const [status, setStatus] = useState<"checking" | "authorized" | "signed-out" | "unavailable">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    verifyAdminSession(request.signal).then(
      () => {
        if (!request.signal.aborted) setStatus("authorized");
      },
      (error: unknown) => {
        if (!request.signal.aborted) {
          setStatus(requestStatus(error) === 401 ? "signed-out" : "unavailable");
        }
      },
    );
    return () => request.abort();
  }, [attempt]);

  if (status === "checking") return <div className="page" role="status">Checking admin access…</div>;
  if (status === "signed-out") return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (status === "unavailable") {
    return (
      <div className="page">
        <p role="alert">Unable to check your admin session.</p>
        <button type="button" onClick={() => {
          setStatus("checking");
          setAttempt((current) => current + 1);
        }}>Retry</button>
      </div>
    );
  }
  return <Outlet />;
};

export default AdminGuard;
