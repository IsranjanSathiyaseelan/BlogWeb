import api from "./axios";
import { ENDPOINTS } from "./endpoints";

// ─── Shared Types ─────────────────────────────────────────────────────────────

export interface MonthlyActivityPoint {
  month: string;
  articles: number;
  views?: number;
}

export interface AdminMonthlyActivityPoint extends MonthlyActivityPoint {
  users: number;
  sessions: number;
}

export interface CategoryPoint {
  category: string;
  count: number;
  color: string;
}

export interface UserGrowthPoint {
  month: string;
  users: number;
  sessions: number;
}

// ─── Admin chart API calls ─────────────────────

/**
 * Fetches monthly article, view, user, and session counts for the admin
 * activity trend chart.
 * GET /charts/admin/activity
 */
export const fetchAdminActivityChart = async (signal?: AbortSignal): Promise<AdminMonthlyActivityPoint[]> => {
  const { data } = await api.get(ENDPOINTS.charts.adminActivity, { signal });
  return (data.monthlyActivity ?? []) as AdminMonthlyActivityPoint[];
};

/**
 * Fetches per-category post counts for the entire platform.
 * GET /charts/admin/categories
 */
export const fetchAdminCategoryChart = async (signal?: AbortSignal): Promise<CategoryPoint[]> => {
  const { data } = await api.get(ENDPOINTS.charts.adminCategories, { signal });
  return (data.categoryDistribution ?? []) as CategoryPoint[];
};

/**
 * Fetches monthly new user registrations and session counts.
 * GET /charts/admin/user-growth
 */
export const fetchAdminUserGrowthChart = async (signal?: AbortSignal): Promise<UserGrowthPoint[]> => {
  const { data } = await api.get(ENDPOINTS.charts.adminUserGrowth, { signal });
  return (data.userGrowth ?? []) as UserGrowthPoint[];
};

// ─── User chart API calls ────────────────────────────

/**
 * Fetches monthly article and view counts for the authenticated user.
 * GET /charts/user/activity
 */
export const fetchUserActivityChart = async (signal?: AbortSignal): Promise<MonthlyActivityPoint[]> => {
  const { data } = await api.get(ENDPOINTS.charts.userActivity, { signal });
  return (data.monthlyActivity ?? []) as MonthlyActivityPoint[];
};

/**
 * Fetches per-category post counts for the authenticated user.
 * GET /charts/user/categories
 */
export const fetchUserCategoryChart = async (signal?: AbortSignal): Promise<CategoryPoint[]> => {
  const { data } = await api.get(ENDPOINTS.charts.userCategories, { signal });
  return (data.categoryDistribution ?? []) as CategoryPoint[];
};
