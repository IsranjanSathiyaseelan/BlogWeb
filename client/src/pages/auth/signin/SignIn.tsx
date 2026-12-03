import { useId, useState } from "react";
import { requestStatus } from "../../../api/requestStatus";
import useAuth from "../../../hooks/useAuth";
import Button from "../../../components/common/button/Button";
import type { SignFormEvent, SignInProps } from "../../../types/ui";
import "./SignIn.css";

const SignIn = ({ onClose }: SignInProps) => {
  const fieldId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login, loading } = useAuth();

  const handleSubmit = async (event: SignFormEvent) => {
    event.preventDefault();
    setError("");

    try {
      await login({ email: email.trim(), password });
      onClose();
    } catch (error) {
      const status = requestStatus(error);
      if (status === 429) {
        setError("Too many attempts. Try again later.");
        return;
      }
      if (status === 401) {
        setError("The email or password is incorrect.");
        return;
      }
      setError("Unable to sign in. Please try again.");
    }
  };

  return (
    <div className="auth-form">
      <h2 className="auth-title">Sign in</h2>

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label className="auth-label" htmlFor={`${fieldId}-email`}>Email</label>
          <input
            id={`${fieldId}-email`}
            autoComplete="username"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="auth-input"
            required
          />
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor={`${fieldId}-password`}>Password</label>
          <input
            id={`${fieldId}-password`}
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            className="auth-input"
            required
          />
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          className="auth-submit"
        >
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
};

export default SignIn;
