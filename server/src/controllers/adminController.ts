import type { Request, Response } from "express";
import { readCredentials, safeEqual, verifyPassword } from "../auth/password";
import { clearSession, setSession } from "../auth/session";
import { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PASSWORD_HASH } from "../config/env";
import { prisma } from "../config/prisma";
import { Prisma } from "../generated/prisma/client";

export async function loginAdmin(req: Request, res: Response) {
  const credentials = readCredentials(req.body);
  if (!credentials) return res.status(400).json({ error: "Enter a valid email and password" });

  const { email, password } = credentials;
  const validPassword = ADMIN_PASSWORD_HASH
    ? await verifyPassword(password, ADMIN_PASSWORD_HASH)
    : safeEqual(password, ADMIN_PASSWORD ?? "");
  if (!safeEqual(email, ADMIN_EMAIL) || !validPassword) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  setSession(res, { kind: "admin" });
  return res.status(204).end();
}

export function verifyAdmin(_req: Request, res: Response) {
  return res.json({ valid: true });
}

export function logoutAdmin(_req: Request, res: Response) {
  clearSession(res, "admin");
  return res.status(204).end();
}

export async function getAdminMetrics(_req: Request, res: Response) {
  const [totalUsers, totalBlogs] = await Promise.all([
    prisma.user.count(),
    prisma.blogPost.count(),
  ]);

  return res.json({
    totalUsers,
    totalBlogs,
    revenue: null,
    activeSessions: Math.max(totalUsers * 2, 5),
  });
}

export async function getAdminUsers(_req: Request, res: Response) {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json({ users });
}

export async function deleteAdminUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return res.status(204).end();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") return res.status(404).json({ error: "User not found" });
      if (error.code === "P2003") return res.status(409).json({ error: "This account has published posts" });
    }
    throw error;
  }
}
