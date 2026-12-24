# Deployment guide — Stage 10

## Decision and environment boundary

No approved staging host, database service, mail provider, certificate, or infrastructure approval is configured in this repository. Do not point this application at PETRONAS infrastructure or real participant data. The current backend explicitly refuses `NODE_ENV=production`. Production deployment is out of scope and remains blocked pending authorised stakeholder approvals and a production architecture implementation.

The current local build is useful for fictional-data UAT only. It is not a staging-ready release candidate: Node's `node:sqlite` is experimental, the local API uses SQLite, and no email provider exists. The login and registration verification flow requires the development mailbox, which should not be exposed on an approved shared staging host. Plan migration to the approved PostgreSQL service and approved email service before staging UAT that uses a separate host.

## Local development run

Requirements: Node.js 24.5+ (verified locally with Node 24.11.1), npm, and dependencies from the lockfile.

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

The combined launcher sets `NODE_ENV=development` and `DEV_MAILBOX_ENABLED=true`. API defaults to `127.0.0.1:4174`; Vite binds to `127.0.0.1` on an available port and proxies `/api` and `/health`. The default database is `.data/tadarus-dev.sqlite`. Check `http://127.0.0.1:4174/health` for API/database health. Use fictional accounts documented in README. Do not copy `.data` into a hosted environment.

## Environment values currently implemented

The API reads `NODE_ENV`, `DEV_MAILBOX_ENABLED`, `API_HOST`, `API_PORT`, `DATABASE_PATH`, and `COOKIE_SECURE`. `COOKIE_SECURE=true` adds the Secure cookie attribute. These are process environment variables; the project does not load `.env` files automatically. Use Node `--env-file` only for a local private env file, or inject values through an approved secret manager. Never put real secrets in `.env.example`, Vite `VITE_*` variables, or built frontend assets.

Example local values (not secrets):

```dotenv
NODE_ENV=development
DEV_MAILBOX_ENABLED=true
API_HOST=127.0.0.1
API_PORT=4174
DATABASE_PATH=.data/tadarus-dev.sqlite
COOKIE_SECURE=false
```

For a future staging target: use a distinct hostname, database, credentials and encryption keys; set `COOKIE_SECURE=true`; disable the development mailbox; terminate TLS at the approved ingress; allow only approved tester identities; and provide an approved email integration before enabling registration. The current code has no production mail integration or PostgreSQL adapter. Production values and owners must be defined by the authorised platform/security teams; no production `.env` is supplied here.

## Build and migration sequence

1. Pin and install dependencies from `package-lock.json` (`npm ci`).
2. Run `npm run test:backend`, `npm run test:smoke`, and `npm run build`.
3. Build the frontend with `npm run build`; serve the generated `dist` from the approved static web tier.
4. Deploy the API as a separate service and configure same-origin routing for `/api` and `/health`.
5. Take and verify a database backup before applying migrations.
6. Apply reviewed migrations before starting API instances (`npm run db:migrate` is currently development-only SQLite tooling; it is not a PostgreSQL deployment procedure).
7. Set runtime environment values through the approved secret/configuration service. Keep API reachable only through approved ingress, enforce TLS, and verify `COOKIE_SECURE=true`.
8. Check `/health`, logs, registration, sign-in, participant ownership, admin RBAC, export access and a controlled smoke workflow with fictional data.
9. Confirm rollback and restore procedures before stakeholder UAT.

Do not deploy the current backend to a production environment: its startup guard refuses `NODE_ENV=production`, and there is no production adapter, mail service, deployment manifest, or approved infrastructure. No external deployment was attempted.

## Health and rollback

`GET /health` currently reports API response and whether the SQLite connection is present. It is not a deep database readiness, migration compatibility, dependency, or mail-provider check. A future deployment should separate liveness and readiness checks and report only non-sensitive state.

Rollback for local SQLite is to stop the process and restore a verified backup copy. Never overwrite a live SQLite database by copying only its main file while WAL is active. For future staging, use the approved database's tested point-in-time/backup restore procedure; app rollback must be compatible with the schema version. The current migration framework has version 1 only and no down-migration.
