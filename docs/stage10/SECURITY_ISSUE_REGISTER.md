# Security issue register

Findings are triage items, not confirmed exploitable vulnerabilities unless stated. Status reflects code and local tests as of 2026-12-24. No formal security certification or PETRONAS security approval is claimed.

| ID | Severity | Finding | Evidence | Required action | Status |
|---|---|---|---|---|---|
| SEC-01 | High — staging blocker | Current backend is development-only, uses experimental SQLite, and has no approved PostgreSQL or email/identity integration. | API refuses production; runtime uses `node:sqlite`; verification uses local mock mailbox. | Implement and review approved staging/production adapters and provider; complete security assessment. | Open |
| SEC-02 | Resolved in code; verify config | Development mailbox and reset endpoints previously allowed non-production modes if configured. They are now restricted to `NODE_ENV=development` or `test`. | Added integration test with `NODE_ENV=staging`; both endpoints return 404. | Keep mock disabled on shared environments; retain regression test. | Resolved (code) |
| SEC-03 | Medium | Rate-limit counters are in-process and keyed by socket peer; restart clears limits and instances do not share counters. | `limits` Map in `server/index.mjs`; 40-request local validation loop returned 429 after 20. | Use approved shared rate limiter and trusted proxy strategy before multi-instance use; test thresholds. | Open |
| SEC-04 | Medium | `GET /health` is a shallow connection indicator and does not validate schema readiness or downstream services. | Handler returns status/database connected. | Define liveness/readiness checks and safe monitoring before staging. | Open |
| SEC-05 | Medium | No deployed HTTPS, CSP, HSTS or browser security-header verification exists. | No staging endpoint; no frontend host policy. | Set TLS and approved web security policy at ingress, set secure cookies, verify through authorised browser checks. | Open |
| SEC-06 | Medium | No automated expiry-clock, full route authorization matrix, hostile-input fuzz or cross-browser security suite. | Nine focused API integration tests; no formal penetration test. | Expand high-risk tests and obtain independent security review before production. | Open |
| SEC-07 | Low | `node:sqlite` emits experimental feature warning and has no production support commitment here. | Warning observed under Node 24. | Replace with approved supported database driver/service for staging/production. | Open |

Owner and target date remain TBD; assign through authorised project governance.
