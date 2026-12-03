import type { Request, Response } from "express";
import { hashPassword, readCredentials, verifyPassword } from "../auth/password";
import { clearSession, setSession } from "../auth/session";
import { prisma } from "../config/prisma";
import { Prisma } from "../generated/prisma/client";

const publicUserFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export async function signupUser(req: Request, res: Response) {
  const credentials = readCredentials(req.body);
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!credentials || !name || name.length > 100 ||
      !/^[^\s@]+@[^\s@]+$/.test(credentials.email)) {
    return res.status(400).json({ error: "Enter a valid name, email, and password" });
  }

  const { email, password } = credentials;
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
      select: publicUserFields,
    });
    setSession(res, { kind: "user", id: user.id });
    return res.status(201).json({ user });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ error: "Email already in use" });
    }
    throw error;
  }
}

export async function loginUser(req: Request, res: Response) {
  const credentials = readCredentials(req.body);
  if (!credentials) return res.status(400).json({ error: "Enter a valid email and password" });

  const { email, password } = credentials;
  const account = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUserFields, passwordHash: true },
  });
  const valid = await verifyPassword(password, account?.passwordHash);
  if (!account || !valid) return res.status(401).json({ error: "Invalid credentials" });

  const { passwordHash: _passwordHash, ...user } = account;
  setSession(res, { kind: "user", id: user.id });
  return res.json({ user });
}

export async function getCurrentUser(req: Request, res: Response) {
  if (req.session?.kind !== "user") return res.status(401).json({ error: "Sign in required" });

  const user = await prisma.user.findUnique({
    where: { id: req.session.id },
    select: publicUserFields,
  });
  if (!user) {
    clearSession(res, "user");
    return res.status(401).json({ error: "Sign in required" });
  }

  return res.json({ user });
}

export function logoutUser(_req: Request, res: Response) {
  clearSession(res, "user");
  return res.status(204).end();
}
