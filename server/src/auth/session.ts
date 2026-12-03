import { createHmac } from "node:crypto";
import type { CookieOptions, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PASSWORD_HASH, JWT_SECRET, production } from "../config/env";

export type Session = { kind: "user"; id: number } | { kind: "admin" };
type SessionKind = Session["kind"];

const issuer = "blogweb";
const options: CookieOptions = { httpOnly: true, secure: production, sameSite: "strict", path: "/" };
const keys = {
  user: createHmac("sha256", JWT_SECRET).update("blogweb:user-session:v1").digest(),
  admin: createHmac("sha256", JWT_SECRET)
    .update("blogweb:admin-session:v1\0")
    .update(ADMIN_EMAIL)
    .update("\0")
    .update(ADMIN_PASSWORD_HASH ?? ADMIN_PASSWORD ?? "")
    .digest(),
};
const duration = { user: 24 * 60 * 60, admin: 60 * 60 };
const cookieName = (kind: SessionKind) => `${production ? "__Host-" : ""}blogweb_${kind}_session`;

export function setSession(res: Response, session: Session) {
  const { kind } = session;
  const token = jwt.sign({}, keys[kind], {
    algorithm: "HS256",
    issuer,
    audience: kind,
    subject: kind === "user" ? String(session.id) : "admin",
    expiresIn: duration[kind],
  });
  res.cookie(cookieName(kind), token, { ...options, maxAge: duration[kind] * 1000 });
}

export function clearSession(res: Response, kind: SessionKind) {
  res.clearCookie(cookieName(kind), options);
}

export function requireSession(kind: SessionKind): RequestHandler {
  return (req, res, next) => {
    const prefix = `${cookieName(kind)}=`;
    const matches = req.headers.cookie?.split(";").map((cookie) => cookie.trim())
      .filter((cookie) => cookie.startsWith(prefix)) ?? [];
    const reject = () => res.status(401).json({ error: "Sign in required" });
    if (matches.length !== 1) return reject();

    try {
      const claims = jwt.verify(matches[0].slice(prefix.length), keys[kind], {
        algorithms: ["HS256"],
        issuer,
        audience: kind,
      });
      if (typeof claims === "string" || typeof claims.exp !== "number") return reject();

      if (kind === "admin") {
        if (claims.sub !== "admin") return reject();
        req.session = { kind: "admin" };
      } else {
        const id = Number(claims.sub);
        if (!Number.isInteger(id) || id < 1 || id > 2147483647) return reject();
        req.session = { kind: "user", id };
      }
    } catch {
      return reject();
    }

    next();
  };
}
