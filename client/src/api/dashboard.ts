import type { Blog, User } from "../types/dashboard";
import api from "./axios";

type DashboardResponse = {
  user: Omit<User, "createdAt"> & { createdAt: string };
  blogs: Array<Omit<Blog, "createdAt"> & { createdAt: string }>;
};

export async function getUserDashboard(signal?: AbortSignal): Promise<{ user: User; blogs: Blog[] }> {
  const { data } = await api.get<DashboardResponse>("/dashboard", { signal });
  return {
    user: { ...data.user, createdAt: new Date(data.user.createdAt) },
    blogs: data.blogs.map((blog) => ({ ...blog, createdAt: new Date(blog.createdAt) })),
  };
}
