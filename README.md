# Stage 10 — UAT and pilot preparation

This repository supports local fictional-data development. It is not an approved staging deployment. The current backend uses experimental Node SQLite, its mock mailbox must not be exposed on a shared environment, and startup refuses production mode. No production approval is claimed.

## Technology and local setup

- React 18, TypeScript and Vite 6 frontend.
- Node.js 24 built-in SQLite API and HTTP server for local development.
- Run `npm ci`, then `npm run dev`. The API defaults to loopback port 4174; Vite selects an available local port.
- Fictional accounts: `ahmad@demo.test` participant and `admin@demo.test` admin. Verification is through the local development mailbox; no real email is sent.
- Database: `.data/tadarus-dev.sqlite`. Reset only with the development reset command/UI after confirming local test data can be discarded.

## Checks executed

```text
npm run test:backend   9 passed
npm run test:smoke     passed
npm run build          passed
```

A disposable local backup/restore check restored 7 fictional users and returned 0 foreign-key violations. A 15-request-per-route sequential loopback sample is recorded in the performance report; it is not a capacity test. `npm audit` reported 0 advisories at the scan time. The nine backend tests are automated checks, not UAT results.

## Stage 10 documents

- `docs/stage10/READINESS_ASSESSMENT.md` — audit by module and recommendation.
- `DEPLOYMENT_GUIDE.md` — local setup and future approved staging steps.
- `UAT_PLAN.md`, `PARTICIPANT_UAT_TEST_CASES.md`, `ADMIN_UAT_TEST_CASES.md`, `MANAGEMENT_UAT_TEST_CASES.md`, `UAT_RESULTS_TEMPLATE.csv`, `UAT_DEFECT_REGISTER.md`.
- `PERFORMANCE_TEST_REPORT.md` — actual local sample and proposed unrun profiles.
- `SECURITY_TEST_PLAN.md`, `SECURITY_TEST_RESULTS.md`, `SECURITY_ISSUE_REGISTER.md`.
- `BACKUP_AND_RECOVERY_PLAN.md`, `PILOT_IMPLEMENTATION_PLAN.md`, `OPERATIONAL_READINESS.md`, `GO_NO_GO_ASSESSMENT.md`.

All stakeholder UAT cases remain Pending. No tester, pilot unit, production infrastructure or support team has been assumed. Current recommendation is No-Go for shared staging with real testers or production until documented gates and approvals are met.

