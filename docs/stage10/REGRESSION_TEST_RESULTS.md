# End-to-end regression evidence

Run date: 2026-12-24. These are automated or local technical checks, **not UAT**.

| Workflow | Actual evidence | Outcome | Gap |
|---|---|---|---|
| 1. Registration | API integration test validates invitation and races two email verification redemptions; one is accepted and usage count increments once. | Pass for tested API path | No full browser journey or approved email provider; Business/Department display and assignment require UAT. |
| 2. Reading completion | API test records self-verified completion, rejects duplicate and invalid declaration, reads participant history. | Pass for tested API path | Browser tracker feedback and all progress widgets not covered. |
| 3. Team participation | Two simultaneous fictional participants claim one shared Juzuk; exactly one succeeds and one receives conflict. | Pass for exclusive claim | Several separate shared Juzuk completed by multiple participants and final team summary were not exercised end-to-end. |
| 4. Business analytics | Analytics overview and public business leaderboard endpoints respond in admin correction test; local smoke suite covers weighted ranking calculations. | Partial | No explicit cross-Department/business aggregation reconciliation against independent fixture. |
| 5. Admin operations | Admin creates/reassigns individual allocation; correction is recorded with correction history and audit event. Existing smoke covers legacy UI-service CRUD/settings. | Partial | Full API/UI org changes, settings propagation, historical views and mutation feedback need browser UAT. |
| 6. Data persistence | Migration/seed/restore test compared 7 fictional users and checked foreign keys; smoke suite includes persistence/session scenarios. | Pass for local DB check | Browser close/reopen against a persistent server DB and approved session policy not tested in UAT. |

Test commands in the latest run: `npm run test:backend` (9 passed, 0 failed), `npm run test:smoke` (passed), and `npm run build` (passed). `npm audit --json` reported zero advisories at scan time. The smoke script is legacy Stage 02–06 coverage and does not replace browser E2E.

Known integration limitation: some leaderboard/management views still calculate from frontend state, and several admin event handlers invoke asynchronous backend services from legacy synchronous callbacks. These paths require repair/verification before formal UAT exit.
