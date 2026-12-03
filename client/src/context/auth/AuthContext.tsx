import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AuthContextValue, AuthCredentials, AuthProviderProps } from "../../types/auth";
import * as authApi from "../../api/auth";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const normalizeUser = (user: authApi.AuthUser) => ({ ...user, id: String(user.id) });

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthContextValue["user"]>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const request = new AbortController();
    authApi.getCurrentUser(request.signal).then(
      ({ user }) => {
        if (!request.signal.aborted) setUser(normalizeUser(user));
      },
      () => {},
    ).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });

    return () => request.abort();
  }, []);

  const authenticate = useCallback(async (request: () => ReturnType<typeof authApi.login>) => {
    setLoading(true);
    try {
      const { user } = await request();
      setUser(normalizeUser(user));
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback((credentials: AuthCredentials) =>
    authenticate(() => authApi.login(credentials)), [authenticate]);

  const signup = useCallback((credentials: AuthCredentials) =>
    authenticate(() => authApi.signup({ ...credentials, name: credentials.name ?? "" })), [authenticate]);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
