# API Specification

**Status:** Proposed contract for review. Paths and fields are illustrative, versioned under `/api/v1`; no server currently implements them. Omit sensitive values from errors and logs. Use HTTPS, schema validation, pagination, request IDs, rate limits and idempotency keys for retryable writes.

## 1. Common conventions

Authenticated calls use an opaque server-managed session cookie (`Secure`, `HttpOnly`, appropriate `SameSite`) or another approved mechanism. Do not put session credentials in localStorage. JSON timestamps are UTC ISO 8601. Lists accept `limit` (bounded by server), `cursor`, approved filters and return `{ "items": [], "next_cursor": null }`.

Common error envelope:

```json
{"error":{"code":"ALLOCATION_UNAVAILABLE","message":"This allocation is no longer available.","request_id":"opaque-id"}}
```

Common status codes: `400` malformed/invalid request; `401` unauthenticated; `403` authenticated but forbidden; `404` absent or intentionally concealed resource; `409` state/uniqueness conflict; `422` valid JSON with business-rule failure; `429` rate limited; `500` unexpected server error. Never return database errors, secrets, other users’ private fields or unfiltered stack traces.

Roles: **Public** means unauthenticated and narrowly scoped; **Participant** means own programme records and approved public views; **Programme Admin** means explicitly assigned programme scope; **Super Admin** means limited platform-wide administration if approved. Every endpoint must enforce resource scope server-side.

## 2. Authentication

| Endpoint | Purpose / request | Response | Access and authorization | Errors |
|---|---|---|---|---|
| `POST /auth/login` | Begin approved email challenge. `{ "email":"person@example.test" }` | `202 {"challenge_id":"…","expires_at":"…"}`; response should avoid account enumeration. | Public; rate limit by account and source. | `400`, `429`, `503`; generic response for unknown/inactive identity. |
| `POST /auth/verify` | Verify one-time code or provider result. `{ "challenge_id":"…","code":"…" }` | `200 {"user":{"id":"…","name":"…","roles":[…]},"programme_context":…}` and sets secure session cookie. | Public challenge; single-use, expiry, attempt limit and binding enforced server-side. | `400`, `401`, `410` expired challenge, `429`. |
| `POST /auth/logout` | Revoke current session. Empty body. | `204`; clear cookie. | Authenticated. | `401`; idempotent policy may return `204`. |
| `GET /auth/me` | Return caller identity, role and scoped programme context. | Minimal identity/role/context, no provider secrets. | Authenticated. | `401`. |

Registration (when self-registration is approved) is separate from login:

| Endpoint | Purpose / request | Response | Access | Errors |
|---|---|---|---|---|
| `POST /registrations` | `{ "full_name":"…","email":"…","invitation_code":"…","verification_challenge_id":"…","verification_code":"…" }` | `201 {"participant":{"id":"…","business":…,"department":…},"next":"/dashboard"}`; never echo code. | Public, rate limited; identity proof and invitation redemption happen atomically with enrolment. | `400`, `409` duplicate/enrolment conflict, generic `422` invalid code/challenge, `429`, `503`. |

Account recovery is handled by the approved identity service, not a custom endpoint unless explicitly selected and assessed.

## 3. Participants

| Endpoint | Purpose / request | Response | Access | Errors |
|---|---|---|---|---|
| `GET /participants` | Admin list; filters `programme_id`, `business_id`, `department_id`, `status`, `cursor`, `limit`. | Paginated minimal fields; email only when justified by role and purpose. | Programme Admin in scope; Super Admin if approved. | `401`, `403`, `400`. |
| `GET /participants/{id}` | Read participant detail. | Scoped profile, affiliation, status, joined date; avoid unnecessary fields. | Participant may read own record; admin may read scoped record. | `401`, `403`, `404`. |
| `PATCH /participants/{id}` | Update allowed profile/affiliation fields. `{ "full_name":"…","business_id":"…","department_id":"…","reason":"…" }` | Updated minimal participant record and version. | Participant may update approved self-service fields; admin may update scoped fields; role fields excluded. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `PATCH /participants/{id}/status` | Activate/deactivate. `{ "status":"inactive","reason":"…" }` | `{ "id":"…","status":"inactive" }`. | Programme Admin in scope; super admin according to policy. | `401`, `403`, `404`, `409`, `422`. |

## 4. Organisation and invitation codes

| Endpoint | Purpose / request | Response | Access | Errors |
|---|---|---|---|---|
| `GET /businesses` | List active or admin-visible Business records; `status`, pagination. | Business IDs/names/status, scoped appropriately. | Public may receive a deliberately limited active list; admin sees scoped list. | `401` as needed, `403`, `400`. |
| `POST /businesses` | Create Business. `{ "name":"…","description":"…" }` | `201` record. | Programme Admin with organisation permission. | `400`, `401`, `403`, `409`, `422`. |
| `GET /departments` | List, optionally filter by `business_id`, `status`. | Paginated Department records and Business ID. | Public only if needed for registration; admin scoped. | `400`, `401`, `403`. |
| `POST /departments` | Create Department. `{ "business_id":"…","name":"…" }` | `201` record. | Programme Admin with organisation permission. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `GET /invitation-codes` | Admin list, filters/pagination. Never return plaintext or hash. | Masked code reference, scope, status, usage count/limit, expiry. | Programme Admin in scope. | `401`, `403`, `400`. |
| `POST /invitation-codes` | Create code. `{ "business_id":"…","department_id":"…","usage_limit":100,"expiry_date":"…" }` | `201 {"id":"…","code":"one-time-display","…":…}`. Show plaintext once only. | Programme Admin with invitation permission. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `POST /invitation-codes/validate` | Pre-check a code. `{ "code":"…" }` | Generic valid response with permitted registration context, or non-enumerating invalid result. Does not consume capacity. | Public, rate limited. | `400`, `404`/`422` generic invalid, `429`. |
| `PATCH /invitation-codes/{id}` | Update limit or expiry with reason. | Masked updated record. | Programme Admin in scope. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `PATCH /invitation-codes/{id}/status` | Activate/revoke. `{ "status":"inactive","reason":"…" }` | Masked updated record. | Programme Admin in scope. | `401`, `403`, `404`, `409`, `422`. |

Actual registration should use a single endpoint such as `POST /registrations` that validates and consumes the code atomically with user/programme-participant creation; the public validate endpoint is advisory only.

## 5. Allocations and reading logs

| Endpoint | Purpose / request | Response | Access | Errors |
|---|---|---|---|---|
| `GET /allocations` | List personal or admin-scoped allocations; filters programme, Department, type, state, pagination. | Scoped allocation rows with availability and permitted claimant details. | Participant own/group pool; Programme Admin in scope. | `400`, `401`, `403`. |
| `POST /allocations` | Assign individual or create group allocation. `{ "programme_id":"…","allocation_type":"group","department_id":"…","juzuk_number":4 }` | `201` allocation. | Programme Admin with allocation permission. | `400`, `401`, `403`, `404`, `409` duplicate group Juzuk, `422`. |
| `POST /allocations/claim` | Atomically claim shared allocation. `{ "allocation_id":"…","idempotency_key":"…" }` | `201 {"allocation":…,"claim":…}`. | Participant enrolled in the same Department/programme. | `401`, `403`, `404`, `409 ALLOCATION_UNAVAILABLE`, `422`. |
| `POST /allocations/release` | Release caller’s active claim. `{ "allocation_id":"…","reason":"…" }` | `200` new allocation/claim state. | Claiming participant; admin only with explicit permission and reason. | `401`, `403`, `404`, `409`, `422`. |
| `PATCH /allocations/{id}` | Admin correction/reassignment/status update with reason and expected version. | Updated allocation and version. | Programme Admin in scope; optimistic concurrency required. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `GET /reading-logs` | Admin report with approved date, Business, Department, type filters and pagination. | Minimized rows and aggregates; email not included unless specifically required and authorized. | Programme Admin with reading-report permission. | `400`, `401`, `403`. |
| `GET /reading-logs/me` | Participant reading history. Optional bounded dates. | Caller’s own records. | Participant. | `400`, `401`. |
| `POST /reading-logs` | Submit completion. `{ "allocation_id":"…","completion_date":"YYYY-MM-DD","self_verified":true,"policy_version":"…" }` | `201` canonical log and updated allocation. | Authenticated participant; API derives participant ID from session, never trusts submitted ID. | `400`, `401`, `403`, `404`, `409 ALREADY_COMPLETED`, `422`. |
| `POST /reading-logs/{id}/corrections` | Correct or void a log. `{ "action":"correct_date","completion_date":"YYYY-MM-DD","reason":"…","expected_version":3 }` | Updated current view plus correction event/version. Preserve original value in protected history. | Specifically authorized Programme Admin; require reason and audit. | `400`, `401`, `403`, `404`, `409` stale version, `422`. |

Completion must verify allocation scope, ownership/active claim, status, Juzuk and programme window. The reading log and allocation transition commit atomically. The declaration is self-verification, not independent reading verification.

## 6. Leaderboards, analytics, programme settings and audit

| Endpoint | Purpose / request | Response | Access | Errors |
|---|---|---|---|---|
| `GET /leaderboard/business` | Business ranking with approved date/programme scope. | Rank, Business label, approved aggregate metrics; no participant email. | Public/participant only if visibility enabled; admin scoped. | `400`, `401`, `403`, `404`. |
| `GET /leaderboard/departments` | Department ranking; optional Business filter. | Rank and approved Department metrics, no private contact details. | As visibility setting and role permit. | `400`, `401`, `403`, `404`. |
| `GET /leaderboard/individual` | Individual ranking and limited identity display. | Approved display name and metrics; masking/opt-out policy applied. | Only if individual leaderboard is enabled and approved; otherwise `403/404`. | `400`, `401`, `403`, `404`. |
| `GET /analytics/overview` | Management KPIs with dates, Business, Department and allocation type filters. | Versioned metric definitions, totals and scope metadata. | Programme Admin/authorized management role. | `400`, `401`, `403`, `422`. |
| `GET /analytics/reading-progress` | Completion/participation time series and aggregates. | Date buckets and counts; minimum group thresholds if required by privacy review. | Authorized programme analytics role. | `400`, `401`, `403`, `422`. |
| `GET /programme-settings` | Read permitted settings. | Programme dates/status, registration and visibility. | Public receives only publishable settings; admins receive scoped config. | `401`, `403`, `404`. |
| `PATCH /programme-settings` | Update programme configuration with reason/version. | Updated config and version. | Programme Admin with configuration permission. | `400`, `401`, `403`, `404`, `409`, `422`. |
| `GET /audit-logs` | Search protected audit events by date/actor/action/target. | Minimized, paginated audit events. | Dedicated audit/admin permission; users cannot inspect unrestricted audit. | `400`, `401`, `403`. |

## 7. API-wide controls

Validate and normalize all input server-side; parameterize database operations; enforce payload limits, CSRF protection for cookie sessions, CORS allowlists, rate limits, anti-enumeration behavior, audit events, privacy-safe errors, request correlation and pagination bounds. Apply idempotency to registration, claim and completion writes where retries could duplicate effects. Define API versioning and deprecation policy. Exports should be asynchronous or bounded if volume requires it, with authorized download expiry and audit.
