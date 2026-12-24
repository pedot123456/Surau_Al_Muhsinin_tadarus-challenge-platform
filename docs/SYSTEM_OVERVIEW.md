# System Overview

## Executive view

The prototype demonstrates a web journey from programme information to registration, participant reading activity, administration and analytics. The visible pages are implemented in a React/TypeScript/Vite client. Records and the demo session are stored in browser `localStorage`; a shared analytics module calculates leaderboard and reporting values from those records. There is no application backend or database.

## Current prototype architecture

```mermaid
flowchart LR
  U[Participant or demo admin browser] --> UI[React pages and pathname routing]
  UI --> S[Client services and validation]
  S --> LS[(Browser localStorage)]
  S --> A[Shared analytics calculations]
  A --> UI
  D[Seeded fictional demo records] --> LS
```

This diagram reflects the current project. Browser storage is editable by the person controlling the browser and is not shared transactionally between devices. Frontend role checks are useful for demonstration flows but are not a security boundary.

## Current modules

| Module | What the prototype demonstrates | Boundary |
|---|---|---|
| Public portal | Programme landing page, information, participation steps and Business concept | Content and sample hierarchy need sponsor/brand approval. |
| Participant portal | Dashboard, individual/team allocation, reading tracker, team view and profile | One-browser sample records; completion is participant self-verification. |
| Invitation code system | Code status/expiry/usage validation and Business/Department assignment | Validation and usage count are client-side and not atomic across browsers. |
| Juzuk allocation | Individual assignments, shared Department pool, claims and completion | Local duplicate checks; no cross-device transaction or concurrency guarantee. |
| Admin portal | Participants, organisation, codes, allocations, monitoring, settings and activity | Client-side role checks; local editable activity history. |
| Leaderboard and analytics | Overall, Business, Department, individual views, filters, metrics and reports | Seeded data, client calculations; policies and definitions need approval. |

## Evidence-based implementation status

| Status | Scope |
|---|---|
| Implemented and covered by the service smoke suite | Invitation validation and registration service paths; admin CRUD and role-rejection checks; local allocation claim/release/completion; duplicate guards; shared analytics filters, ranking calculations and CSV safety; local persistence and demo reset. This is service-level evidence, not full UI journey coverage. |
| Implemented, but browser end-to-end or visual coverage is incomplete | Public, registration, participant, admin, leaderboard and analytics screens; navigation and controls; login flow; export/print interaction; responsive layouts. Ten current pages were captured in Edge, but no systematic interaction or viewport matrix was run. |
| Partial or simulated | Email verification displays a demo code rather than sending mail; session and role enforcement are client-side; audit history is browser-local and editable; reading completion is self-verification; cross-device concurrency is not guaranteed. |
| Not implemented / production dependency | Backend APIs and database; secure server sessions and authorization; atomic cross-user claims; managed identity/email, hosting, encryption/key management, backups, monitoring, incident/support processes, retention/deletion workflows, formal security/privacy review and production approvals. |

This classification reflects the local code, service smoke suite and screenshots. It does not imply independent security assurance or production readiness.

## Proposed production architecture (not implemented)

```mermaid
flowchart LR
  B[Participant and admin clients] --> GW[Approved hosting and API gateway]
  GW --> ID[Approved identity provider]
  GW --> API[Application API with server-side authorization]
  API --> DB[(Managed transactional database)]
  API --> AUD[Protected audit event store]
  API --> MSG[Approved email/notification service]
  API --> OBS[Monitoring, alerting and operational support]
  DB --> BK[Managed backup and recovery]
```

The proposed diagram is a planning model, not an approved architecture. Hosting, identity, data residency/classification, security controls, integration, service ownership and recovery design must be assessed with the relevant technology and governance stakeholders.

## Data and calculation flow

In the demo, registration writes a participant record and code usage count; allocation and reading actions update local allocation/log records; the shared analytics functions read the same collections for rankings and reporting. Business shared allocation rates use completed shared allocations divided by the shared total in scope. Participants and organisational units without a valid denominator remain unranked. Production definitions, transaction rules and report validation are pending.
