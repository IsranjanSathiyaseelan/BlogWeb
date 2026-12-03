import { useEffect, useId, useRef, useState, type FormEvent, type Ref } from "react";
import { requestStatus } from "../../api/requestStatus";
import useAuth from "../../hooks/useAuth";
import type { AuthMode } from "../../types/auth";
import Button from "../common/button/Button";
import Modal from "../common/modal/Modal";
import "./AuthDialog.css";

const copy = {
  signin: {
    title: "Sign in",
    action: "Sign in",
    pending: "Signing in…",
    prompt: "New to BlogWeb?",
    fallback: "Unable to sign in. Try again.",
  },
  signup: {
    title: "Create your account",
    action: "Sign up",
    pending: "Creating account…",
    prompt: "Already have an account?",
    fallback: "Unable to create an account. Try again.",
  },
} satisfies Record<AuthMode, Record<string, string>>;

type AuthFormProps = {
  mode: AuthMode;
  firstInput: Ref<HTMLInputElement>;
  onSuccess: () => void;
  onSwitch: (mode: AuthMode) => void;
};

function AuthForm({ mode, firstInput, onSuccess, onSwitch }: AuthFormProps) {
  const { login, signup, loading } = useAuth();
  const [error, setError] = useState("");
  const id = useId();
  const active = useRef(false);
  const creatingAccount = mode === "signup";
  const alternateMode = creatingAccount ? "signin" : "signup";
  const content = copy[mode];

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    if (creatingAccount && !name) {
      setError("Enter your name.");
      return;
    }

    setError("");
    try {
      if (creatingAccount) await signup({ email, password, name });
      else await login({ email, password });

      if (active.current) onSuccess();
    } catch (error) {
      if (!active.current) return;
      const status = requestStatus(error);
      if (status === 429) setError("Too many attempts. Try again later.");
      else if (mode === "signup" && status === 409) setError("An account already uses that email address.");
      else if (mode === "signin" && status === 401) setError("The email or password is incorrect.");
      else setError(content.fallback);
    }
  }

  return (
    <div className="auth-form">
      <h2 className="auth-title">{content.title}</h2>
      <form onSubmit={handleSubmit} className="auth-fields">
        {creatingAccount && (
          <div className="auth-field">
            <label htmlFor={`${id}-name`}>Full name</label>
            <input
              ref={firstInput}
              id={`${id}-name`}
              name="name"
              autoComplete="name"
              maxLength={100}
              required
            />
          </div>
        )}
        <div className="auth-field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input
            ref={creatingAccount ? undefined : firstInput}
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete={creatingAccount ? "email" : "username"}
            maxLength={254}
            required
          />
        </div>
        <div className="auth-field">
          <label htmlFor={`${id}-password`}>Password</label>
          <input
            id={`${id}-password`}
            name="password"
            type="password"
            autoComplete={creatingAccount ? "new-password" : "current-password"}
            minLength={creatingAccount ? 8 : undefined}
            aria-describedby={creatingAccount ? `${id}-password-hint` : undefined}
            required
          />
          {creatingAccount && <p id={`${id}-password-hint`} className="auth-hint">Use at least 8 characters.</p>}
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" disabled={loading} className={`auth-action auth-action--${mode}`}>
          {loading ? content.pending : content.action}
        </Button>
      </form>
      <div className="auth-switch">
        <span>{content.prompt}</span>
        <button type="button" disabled={loading} onClick={() => onSwitch(alternateMode)}>
          {copy[alternateMode].action}
        </button>
      </div>
    </div>
  );
}

type AuthDialogProps = Omit<AuthFormProps, "mode" | "firstInput"> & {
  mode: AuthMode | null;
  onClose: () => void;
};

export default function AuthDialog({ mode, onClose, onSuccess, onSwitch }: AuthDialogProps) {
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode) firstInput.current?.focus({ preventScroll: true });
  }, [mode]);

  return (
    <Modal isOpen={mode !== null} label={mode ? copy[mode].title : "Account"} onClose={onClose}>
      {mode && <AuthForm key={mode} mode={mode} firstInput={firstInput} onSuccess={onSuccess} onSwitch={onSwitch} />}
    </Modal>
  );
}
