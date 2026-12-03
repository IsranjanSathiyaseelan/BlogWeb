import api from "./axios";
import { ENDPOINTS } from "./endpoints";

export type AdminUser = {
  id: number | string;
  name: string;
  email: string;
  role?: string;
  created_at: string;
  updated_at: string;
  blogCount?: number;
};

type AdminMetrics = {
  totalUsers: number;
  totalBlogs: number;
  revenue?: number;
  activeSessions?: number;
  monthlyActivity?: Array<{
    month: string;
    articles: number;
    views: number;
    users: number;
    sessions: number;
  }>;
  categoryDistribution?: Array<{
    category: string;
    count: number;
    color: string;
  }>;
};

export async function loginAdmin(email: string, password: string) {
  await api.post(ENDPOINTS.admin.login, { email, password });
}

export async function verifyAdminSession(signal?: AbortSignal) {
  await api.get(ENDPOINTS.admin.verify, { signal });
}

export async function logoutAdmin() {
  await api.post("/admin/logout");
}

export async function fetchAdminMetrics(signal?: AbortSignal) {
  const { data } = await api.get<AdminMetrics>(ENDPOINTS.admin.metrics, { signal });
  return data;
}

export async function fetchAdminUsers() {
  const { data } = await api.get<{ users: AdminUser[] }>(ENDPOINTS.admin.users);
  return data;
}

export async function deleteAdminUser(id: number | string) {
  await api.delete(ENDPOINTS.admin.deleteUser(id));
}
