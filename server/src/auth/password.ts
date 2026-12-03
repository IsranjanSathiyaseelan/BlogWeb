import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}
const hashFormat = /^([a-f0-9]{32})\$([a-f0-9]{128})$/i;
const unusedSalt = randomBytes(16).toString("hex");
const unusedKey = randomBytes(64);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return `${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash?: string) {
  const match = hashFormat.exec(storedHash ?? "");
  const salt = match ? match[1] : unusedSalt;
  const expected = match ? Buffer.from(match[2], "hex") : unusedKey;
  const key = await derive(password, salt);
  return timingSafeEqual(key, expected) && match !== null;
}

export function safeEqual(first: string, second: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(first), digest(second));
}

export function readCredentials(body: unknown) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return;
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string") return;
  const address = email.trim();
  if (!address || address.length > 254 || !password || Buffer.byteLength(password) > 1024) return;
  return { email: address, password };
}
