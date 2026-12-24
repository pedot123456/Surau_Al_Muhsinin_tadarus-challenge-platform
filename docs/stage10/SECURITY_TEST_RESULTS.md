# Security test results — Stage 10

## Execution context

Local repository review and Node API integration tests on 2026-12-24; fictional in-memory database. No staging host or HTTPS endpoint was available. No external penetration test was performed.

## Results

| Check | Result | Evidence / limitation |
|---|---|---|
| Authentication and session behavior | Partial pass | Automated login/logout test passed. Session expiry is enforced in code at 8 hours; elapsed expiry behavior was not time-advanced in test. No password auth; email OTP is simulated locally. |
| Role authorization | Pass for tested paths | Automated participant admin-denial test passed; admin-only operations require server role. Route-by-route manual coverage remains pending. |
| CSRF | Pass for tested case | Automated write without CSRF token rejected. Cookie/header/hash comparison in implementation. Origin/referer policy review and browser UAT remain pending. |
| SQL injection protection | Code review pass, limited | Dynamic values use prepared statements in reviewed route queries; no formal fuzzing. |
| Registration and invitation validation | Pass for exercised path | Backend test validates code and races redemption; server requires privacy and assignment acknowledgements. |
| Shared allocation race | Pass | Automated simultaneous claim test produced one success and one conflict. |
| Reading ownership / duplicate | Pass | Automated completion test covers ownership and duplicate denial. |
| Development endpoint isolation | Pass for tested non-development mode | Integration test sets `NODE_ENV=staging`; mailbox and reset routes return 404. |
| Public participant data exposure | Pass for bootstrap test | Unauthenticated bootstrap returned empty participant list and no emails. Other public projections need ongoing review. |
| CSV formula injection | Pass for code/test coverage | Existing smoke checks include CSV safety; export endpoint also prefixes formula-sensitive values. |
| Rate limiting | Partial | In-process limits exist on login, registration, verification and invitation validation; 40-request local validation burst received 20 expected 429s after the threshold. Distributed/proxy-aware limits and automated threshold tests are absent. |
| Database constraints | Pass in tested paths | Migration and concurrency tests use foreign keys/unique constraints; backup restore foreign-key check returned 0 violations. |
| HTTPS and secure cookies | Not verified | No staging endpoint. `COOKIE_SECURE=true` is required on HTTPS deployment. |
| Dependency advisory scan | Pass at scan time | `npm audit --json` reported 0 vulnerabilities (0 info/low/moderate/high/critical), 122 dependency entries. Re-run at release because advisories change. |
| Secrets in frontend/source | Review only | No production secrets intentionally configured; no automated secret scanner or formal source-control history review performed. |
| XSS/CSP/browser security headers | Incomplete | React escapes ordinary text and API sets some response headers, but no browser security test, CSP deployment policy or formal XSS test was performed. |

## Overall conclusion

The covered local controls behaved as expected. Shared staging and production security readiness are **Not Ready** until the findings in `SECURITY_ISSUE_REGISTER.md` are resolved or accepted by authorised security owners and HTTPS/configuration evidence is collected. This is not a security certification.





