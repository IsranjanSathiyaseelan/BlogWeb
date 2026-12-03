const assert = require("node:assert/strict");
const { randomBytes, scryptSync } = require("node:crypto");
const { once } = require("node:events");
const { before, after, test } = require("node:test");

// Run against a test-only account and stubbed database. Never read local credentials.
const origin = "https://blogweb.test";
const email = "admin@example.test";
const password = "fixture-password-only";
const salt = randomBytes(16).toString("hex");
const passwordHash = salt + "$" + scryptSync(password, salt, 64).toString("hex");
Object.assign(process.env, {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://localhost/blogweb_test",
  JWT_SECRET: randomBytes(32).toString("hex"),
  ADMIN_EMAIL: email,
  ADMIN_PASSWORD_HASH: passwordHash,
  CLIENT_ORIGINS: origin,
});

require("ts-node").register({ files: true });
const { app } = require("../src/app");
const { prisma } = require("../src/config/prisma");

const user = {
  id: 17,
  name: "Fixture author",
  email: "author@example.test",
  role: "READER",
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

Object.defineProperty(prisma, "user", { value: {
  async findUnique({ where, select }) {
    if (where.email !== user.email && where.id !== user.id) return null;
    return select.passwordHash ? { ...user, passwordHash } : user;
  },
} });

let server;
let base;
before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api";
});
after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

function request(path, { method = "GET", body, headers = {} } = {}) {
  return fetch(base + path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(method === "GET" ? {} : { Origin: origin }),
      ...headers,
    },
  });
}

function sessionCookie(response, kind) {
  const header = response.headers.get("set-cookie") || "";
  assert.ok(header.startsWith("__Host-blogweb_" + kind + "_session="));
  for (const attribute of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) {
    assert.ok(header.split("; ").includes(attribute), "Missing cookie attribute " + attribute);
  }
  return header.split(";")[0];
}

test("login keeps tokens out of JSON and confines cookies to their own session type", async () => {
  const userResponse = await request("/login", { method: "POST", body: { email: user.email, password } });
  assert.equal(userResponse.status, 200);
  assert.equal(userResponse.headers.get("cache-control"), "no-store");
  const userCookie = sessionCookie(userResponse, "user");
  const payload = await userResponse.json();
  assert.equal(Object.hasOwn(payload, "token"), false);
  assert.equal(Object.hasOwn(payload.user, "passwordHash"), false);

  const adminResponse = await request("/admin/login", { method: "POST", body: { email, password } });
  assert.equal(adminResponse.status, 204);
  const adminCookie = sessionCookie(adminResponse, "admin");
  assert.equal(await adminResponse.text(), "");

  const normalProfile = await request("/me", { headers: { Cookie: userCookie } });
  assert.equal(normalProfile.status, 200);
  assert.equal((await normalProfile.json()).user.id, user.id);
  assert.equal((await request("/admin/verify", { headers: { Cookie: adminCookie } })).status, 200);
  assert.equal((await request("/admin/verify", { headers: { Cookie: userCookie } })).status, 401);
  assert.equal((await request("/me", { headers: { Cookie: adminCookie } })).status, 401);

  const wrongPurpose = userCookie.replace("_user_", "_admin_");
  assert.equal((await request("/admin/verify", { headers: { Cookie: wrongPurpose } })).status, 401);
  assert.equal((await request("/me", { headers: { Cookie: userCookie + "; " + userCookie } })).status, 401);
});

test("mutations enforce trusted origins and sign-out expires only its own session cookie", async () => {
  const denied = await request("/admin/login", {
    method: "POST",
    body: { email, password },
    headers: { Origin: "https://untrusted.example.test" },
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.has("set-cookie"), false);
  assert.equal(denied.headers.has("access-control-allow-origin"), false);

  const noOrigin = await fetch(base + "/logout", { method: "POST" });
  assert.equal(noOrigin.status, 403);

  for (const [path, kind] of [["/logout", "user"], ["/admin/logout", "admin"]]) {
    const response = await request(path, { method: "POST" });
    assert.equal(response.status, 204);
    assert.ok(sessionCookie(response, kind).endsWith("="));
    assert.ok(response.headers.get("set-cookie").includes("Expires=Thu, 01 Jan 1970"));
  }
});

test("malformed request bodies get generic responses without leaking supplied data", async () => {
  const sensitiveFixture = randomBytes(12).toString("hex");
  const response = await fetch(base + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: '{"value":"' + sensitiveFixture,
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid request" });
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.has("x-powered-by"), false);
});

test("admin login attempts are rate limited", async () => {
  for (let attempt = 0; attempt <= 10; attempt++) {
    const response = await request("/admin/login", { method: "POST", body: { email, password: "incorrect" } });
    if (response.status === 429) {
      assert.ok(Number(response.headers.get("retry-after")) > 0);
      return;
    }
    assert.equal(response.status, 401);
  }
  assert.fail("Admin login attempts were never throttled");
});
