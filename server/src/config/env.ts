import dotenv from "dotenv";

dotenv.config({ quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error(`${name} is not configured`);
  return value;
}

export const production = process.env.NODE_ENV === "production";
export const databaseUrl = required("DATABASE_URL");
export const JWT_SECRET = required("JWT_SECRET");
export const ADMIN_EMAIL = required("ADMIN_EMAIL");
export const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
export const ADMIN_PASSWORD = !ADMIN_PASSWORD_HASH && !production ? required("ADMIN_PASSWORD") : undefined;

if (production && Buffer.byteLength(JWT_SECRET) < 32) {
  throw new Error("JWT_SECRET must be at least 32 bytes in production");
}
if (production && !ADMIN_PASSWORD_HASH) {
  throw new Error("ADMIN_PASSWORD_HASH is required in production");
}
if (ADMIN_PASSWORD_HASH && !/^[a-f0-9]{32}\$[a-f0-9]{128}$/i.test(ADMIN_PASSWORD_HASH)) {
  throw new Error("ADMIN_PASSWORD_HASH has an invalid format");
}

export const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT is invalid");

const developmentOrigins = [5173, 4173].flatMap((port) =>
  ["localhost", "127.0.0.1"].map((host) => `http://${host}:${port}`),
);
const configuredOrigins = process.env.CLIENT_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [];
if (production && configuredOrigins.length === 0) throw new Error("CLIENT_ORIGINS is required in production");

export const allowedOrigins = new Set(production ? [] : developmentOrigins);
for (const value of configuredOrigins) {
  try {
    const url = new URL(value);
    if (value !== url.origin || !["http:", "https:"].includes(url.protocol) ||
        (production && url.protocol !== "https:")) throw new Error();
    allowedOrigins.add(url.origin);
  } catch {
    throw new Error("CLIENT_ORIGINS must contain valid origins");
  }
}
