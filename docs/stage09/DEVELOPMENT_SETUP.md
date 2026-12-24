# Stage 09 — Development backend setup

## Run locally

Requires Node.js 24.5 or newer (for built-in `node:sqlite`). Run `npm install`, then `npm run dev`. The local API listens on `127.0.0.1:4174`; Vite uses its next available local port and proxies `/api` and `/health`. The application creates `.data/tadarus-dev.sqlite` and applies numbered SQL migrations automatically.

Use the fictional accounts `ahmad@demo.test` (participant) and `admin@demo.test` (administrator). The development UI retrieves the one-time code from the mock mailbox; no real email is sent. Example invitation: `DOWN26-OPS`. Reset seed data from the development UI or run `npm run db:reset` (destructive to the local demo database). The reset script requires an explicit development confirmation.

Commands: `npm run db:migrate`, `npm run db:seed`, `npm run test:backend`, `npm run test:smoke`, `npm run build`.

## Configuration

`NODE_ENV` is `development` in the combined launcher. `DEV_MAILBOX_ENABLED=true` enables mock verification codes and must never be used in production. `COOKIE_SECURE=true` adds Secure to cookies when local HTTPS is configured. `API_PORT` selects API port (default 4174); `API_HOST` defaults to loopback. `DATABASE_PATH` selects a local database path; the default is `.data/tadarus-dev.sqlite`. Keep secrets out of the repository. This implementation intentionally has no provider credentials or external service configuration.

## Architecture and scope

The Vite client uses same-origin JSON API calls with HttpOnly session cookies and CSRF tokens. The API uses Node's HTTP server and `node:sqlite`, migrations, foreign keys, constraints, and transaction boundaries. Development data is fictional. Invitation codes are stored as hashes and one-time plaintext is returned on creation; email codes are hashed and only exposed through the development mailbox. Ranking and analytics calculations run on the server.

This is an isolated development implementation, not a production deployment. Node's SQLite API is experimental; SQLite is not the Stage 08 production database selection. Before production, select and provision a supported PostgreSQL service, choose an email provider, design durable session storage, complete threat and privacy review, obtain authorized identity integrations if needed, and conduct deployment, operations, backup, recovery, load, accessibility, and security reviews. No PETRONAS system, employee directory, SSO, external mailbox, or production data is connected.

