import { Link, useLocation, useNavigate } from "react-router-dom";
import SignIn from "./SignIn";
import "../../pages.css";
import "./SignIn.css";

const SignInPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = state?.from;
  const destination = from?.pathname === "/dashboard" || from?.pathname === "/myblog" ? from : "/";

  return (
    <section className="page auth-page">
      <div className="content-panel" style={{ maxWidth: 520, width: "100%" }}>
        <Link to="/" className="text-link">
          Back home
        </Link>
        <SignIn onClose={() => navigate(destination, { replace: true })} />
      </div>
    </section>
  );
};

export default SignInPage;
