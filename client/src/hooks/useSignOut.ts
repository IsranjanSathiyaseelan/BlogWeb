import { useState } from "react";

export function useSignOut(logout: () => Promise<void>, onSuccess?: () => void) {
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      await logout();
      onSuccess?.();
    } catch {
      setError("Unable to sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return { signOut, signingOut, error };
}
