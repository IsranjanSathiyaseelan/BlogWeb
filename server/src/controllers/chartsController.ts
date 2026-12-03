import { Request, Response } from "express";
import { prisma } from "../config/prisma";

// ─── Shared Helpers ───────────────────────────────────────────────────────────

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const CATEGORY_COLORS = [
  "#2563eb", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4",
];

const buildMonthWindow = (count = 7) => {
  const now = new Date();
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - count + 1 + index, 1)));
};

const isInMonth = (date: Date, month: Date) =>
  date.getUTCFullYear() === month.getUTCFullYear() && date.getUTCMonth() === month.getUTCMonth();

/** Groups posts by category and returns a colour-coded distribution array */
const buildCategoryDistribution = (
  posts: Array<{ category: string | null }>
) => {
  const map: Record<string, number> = {};
  posts.forEach((p) => {
    const cat = p.category || "General";
    map[cat] = (map[cat] || 0) + 1;
  });
  return Object.entries(map).map(([category, count], idx) => ({
    category,
    count,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }));
};

// ─── Admin Chart Methods ───────────────────────────────────────────────────────

/**
 * GET /admin/charts/activity
 * Monthly articles published, estimated views, new users, and sessions.
 */
export const getAdminActivityChart = async (_req: Request, res: Response) => {
  const [allUsers, allPosts] = await Promise.all([
    prisma.user.findMany({ select: { createdAt: true } }),
    prisma.blogPost.findMany({ select: { publishedAt: true } }),
  ]);

  const months = buildMonthWindow(7);

  const monthlyActivity = months.map((m) => {
    const articles = allPosts.filter(
      (p) => isInMonth(p.publishedAt, m)
    ).length;
    const users = allUsers.filter(
      (u) => isInMonth(u.createdAt, m)
    ).length;
    return {
      month: MONTH_NAMES[m.getUTCMonth()],
      articles,
      users,
      sessions: Math.max(users * 4, articles * 5),
    };
  });

  return res.json({ monthlyActivity });
};

/**
 * GET /admin/charts/categories
 * Count of posts grouped by category across the entire platform.
 */
export const getAdminCategoryChart = async (_req: Request, res: Response) => {
  const posts = await prisma.blogPost.findMany({ select: { category: true } });
  const categoryDistribution = buildCategoryDistribution(posts);
  return res.json({ categoryDistribution });
};

/**
 * GET /admin/charts/user-growth
 * Monthly new user registrations and estimated session counts.
 */
export const getAdminUserGrowthChart = async (_req: Request, res: Response) => {
  const allUsers = await prisma.user.findMany({ select: { createdAt: true } });
  const months = buildMonthWindow(7);

  const userGrowth = months.map((m) => {
    const users = allUsers.filter(
      (u) => isInMonth(u.createdAt, m)
    ).length;
    return {
      month: MONTH_NAMES[m.getUTCMonth()],
      users,
      sessions: Math.max(users * 4, 2),
    };
  });

  return res.json({ userGrowth });
};

// ─── User Chart Methods ────────────────────────────────────────────────────────

/**
 * GET /dashboard/charts/activity
 * Monthly articles published and estimated views for the authenticated user.
 */
export const getUserActivityChart = async (req: Request, res: Response) => {
  const session = req.session;
  if (session?.kind !== "user") {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const posts = await prisma.blogPost.findMany({
    where: { authorId: session.id },
    select: { publishedAt: true },
  });

  const months = buildMonthWindow(7);

  const monthlyActivity = months.map((m) => {
    const articles = posts.filter(
      (p) => isInMonth(p.publishedAt, m)
    ).length;
    return {
      month: MONTH_NAMES[m.getUTCMonth()],
      articles,
    };
  });

  return res.json({ monthlyActivity });
};

/**
 * GET /dashboard/charts/categories
 * Count of posts grouped by category for the authenticated user.
 */
export const getUserCategoryChart = async (req: Request, res: Response) => {
  const session = req.session;
  if (session?.kind !== "user") {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const posts = await prisma.blogPost.findMany({
    where: { authorId: session.id },
    select: { category: true },
  });

  const map: Record<string, number> = {};
  posts.forEach((p) => {
    const cat = p.category?.trim() || "Uncategorized";
    map[cat] = (map[cat] || 0) + 1;
  });

  const categoryDistribution = Object.entries(map).map(([category, count], idx) => ({
    category,
    count,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }));

  return res.json({ categoryDistribution });
};
