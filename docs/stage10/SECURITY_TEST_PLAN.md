# Security test plan

## Scope and boundaries

Safe review of the current repository and local in-memory test server only. No external host, corporate system, real user, intrusive scan or penetration test was targeted. This is not a formal penetration test, certification or PETRONAS security approval.

## Planned checks and evidence

| Area | Safe check | Evidence / success condition |
|---|---|---|
| Authentication | Test unknown/inactive accounts, challenge expiry/attempt controls and session expiry/revocation | No session on invalid/expired challenge; logout/expiry deny protected routes |
| Authorisation | Call participant/admin endpoints with each role | Server returns 401/403 and makes no protected mutation |
| CSRF | Send authenticated state-changing request without/mismatched token | 403; no state change |
| Input/SQL injection | Boundary/invalid values and parameterized query review; harmless SQL metacharacters | Validation rejects invalid values; no query structure/data leakage |
| XSS | Review React rendering and output handling; non-executable harmless markup strings in isolated test data | No raw HTML injection; document CSP/browser verification gap |
| Rate limiting | Exercise auth/registration/verification/invitation endpoints locally | 429 after configured per-process threshold |
| Tokens/sessions | Review entropy, hashing, cookie flags, expiry and storage | Raw session token not stored; HttpOnly/SameSite; secure flag enabled on HTTPS target |
| Sensitive data | Inspect public bootstrap, public routes, logs, errors and built assets | No participant emails in public bootstrap; no secrets or stack trace in client response |
| SQL | Inspect database access and constraints | Prepared statements for user values; FK and unique constraints active |
| Export | Exercise role checks and CSV formula escaping | Admin-only and dangerous spreadsheet cell prefixes quoted safely |
| HTTPS/configuration | Inspect configuration and deploy target | TLS and `COOKIE_SECURE=true` must be verified on actual staging; not currently available |
| Dependencies | `npm audit --json` | Record registry audit results and timestamp; repeat before release |

## Execution rules

Use fictional in-memory data and low request volumes. Preserve command output, build identity and dates. Stop if a test could affect a non-local service. Record each finding with severity, owner role and remediation; re-run only the affected check after a fix.
