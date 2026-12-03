import { useId, useState } from "react";
import { requestStatus } from "../../../api/requestStatus";
import useAuth from "../../../hooks/useAuth";
import Button from "../../../components/common/button/Button";
import type { SignFormEvent, SignUpProps } from "../../../types/ui";
import "./SignUp.css";

const SignUp = ({ onClose }: SignUpProps) => {
  const [name, setName] = useState("");
  const fieldId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { signup, loading } = useAuth();

  const handleSubmit = async (event: SignFormEvent) => {
    event.preventDefault();
    setError("");

    try {
      await signup({ email: email.trim(), password, name: name.trim() });
      onClose();
    } catch (error) {
      const status = requestStatus(error);
      if (status === 429) {
        setError("Too many attempts. Try again later.");
        return;
      }
      if (status === 409) {
        setError("An account already uses that email address.");
        return;
      }
      setError("Unable to create an account. Please try again.");
    }
  };

  return (
    <div className="auth-form">
      <h2 className="auth-title">Create your account</h2>
      <p className="auth-subtitle">
        Create a profile to publish articles.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label className="auth-label" htmlFor={`${fieldId}-name`}>Full name</label>
          <input
            id={`${fieldId}-name`}
            autoComplete="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className="auth-input"
            required
          />
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor={`${fieldId}-email`}>Email</label>
          <input
            id={`${fieldId}-email`}
            autoComplete="email"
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
            autoComplete="new-password"
            type="password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Create a strong password"
            className="auth-input"
            required
          />
          <p className="auth-hint">Password must be at least 8 characters.</p>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          className="auth-submit"
        >
          {loading ? "Creating account…" : "Sign up"}
        </Button>
      </form>
    </div>
  );
};

export default SignUp;
