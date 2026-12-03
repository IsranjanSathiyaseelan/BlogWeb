import type { RequestHandler } from "express";

export function limitAttempts(limit: number, windowMs: number): RequestHandler {
  const attempts = new Map<string, { count: number; expiresAt: number }>();
  const maxEntries = 10_000;
  let nextCleanup = 0;

  return (req, res, next) => {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [address, entry] of attempts) {
        if (entry.expiresAt <= now) attempts.delete(address);
      }
      nextCleanup = now + windowMs;
    }

    const address = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const entry = attempts.get(address);
    const active = entry && entry.expiresAt > now ? entry : undefined;

    if ((active && active.count >= limit) || (!entry && attempts.size >= maxEntries)) {
      const retry = Math.ceil(((active?.expiresAt ?? nextCleanup) - now) / 1000);
      res.set("Retry-After", String(Math.max(1, retry)));
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }

    if (active) active.count++;
    else attempts.set(address, { count: 1, expiresAt: now + windowMs });
    next();
  };
}
