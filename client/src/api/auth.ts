import api from "./axios";
import { ENDPOINTS } from "./endpoints";

export type AuthUser = {
  id: number | string;
  name: string;
  email: string;
  createdAt?: string;
};

type AuthResponse = { user: AuthUser };
type Credentials = { email: string; password: string };

export async function login(credentials: Credentials) {
  const { data } = await api.post<AuthResponse>(ENDPOINTS.auth.login, credentials);
  return data;
}

export async function signup(credentials: Credentials & { name: string }) {
  const { data } = await api.post<AuthResponse>(ENDPOINTS.auth.signup, credentials);
  return data;
}

export async function getCurrentUser(signal?: AbortSignal) {
  const { data } = await api.get<AuthResponse>(ENDPOINTS.auth.me, { signal });
  return data;
}

export async function logout() {
  await api.post("/logout");
}
