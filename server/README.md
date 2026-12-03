# BlogWeb API

Use Node.js 22 or later. Keep server configuration in an ignored `.env` file or inject it through your deployment's secret manager. Put the client and API behind the same public origin and forward `/api` to Express.

| Server setting | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | High-entropy random signing secret. Production requires at least 32 bytes |
| `ADMIN_EMAIL` | Admin account email |
| `ADMIN_PASSWORD_HASH` | Production admin verifier in the `salt$hash` format. Generate it using the scrypt parameters in `src/auth/password.ts` |
| `ADMIN_PASSWORD` | Local development fallback when a verifier is unavailable |
| `CLIENT_ORIGINS` | Comma-separated frontend origins with no paths or trailing slashes. Required in production, where origins must use HTTPS |
| `PORT` | API port, defaults to 3000 |
| `HOST` | Production bind address, defaults to `127.0.0.1`. Development binds to loopback |

Run `npm run server` for development or `npm start` to start the server with TypeScript checking. The Vite frontend proxies `/api` locally. If Express uses a different local port, set the client-side development setting `API_PROXY_TARGET` to its origin.

## Sessions

User signup and login set an HttpOnly user cookie. Admin login sets a separate HttpOnly admin cookie. Production cookies also use Secure and the `__Host-` prefix. Mutating requests must use an allowed `Origin`. API clients should retain cookies between requests.

- `GET /api/me` returns the signed-in user's profile.
- `GET /api/admin/verify` checks the admin session.
- `POST /api/logout` and `POST /api/admin/logout` clear the corresponding cookie.

Existing browser sessions require a fresh sign-in after this update. User sessions expire after 24 hours and admin sessions after one hour. Sign-out removes the browser cookie. A copied session remains valid until it expires or the signing secret changes. Changing the configured admin credentials also invalidates admin sessions.

Authentication throttling uses the address seen by Express and is local to each process. For deployments behind a reverse proxy, apply per-client throttling at the trusted ingress. Use HTTPS for the public origin and keep request bodies, cookies, authorization headers, and environment values out of proxy and application logs.

Run the isolated session checks with `npm test`.
