# Production Architecture

## 1. Current system assessment

The project is a single-page React 18 and TypeScript frontend built with Vite 6. React Router is not configured; `src/App.tsx` dispatches paths directly. Lucide React supplies icons. CSS supplies layouts and chart-like bars. There is no backend, database, external authentication, email service, server API, deployment configuration, monitoring stack or browser automation dependency.

Prototype modules are the public portal, invitation registration, participant dashboard/tracker/team pages, admin portal, leaderboards and analytics. Shared helpers in `src/lib/` operate on JSON stored in browser localStorage. Data interfaces in `src/data/model.ts` cover participants, Businesses, Departments, invitation codes, allocations, reading logs, programme settings and admin activity. Fictional seed data is defined under `src/data/`. The simulated login displays code `123456`; role checks and account status are evaluated in the browser. The `analytics.ts` module centralises demo ranking and reporting calculations.

| Function | Current prototype functionality | Production gap / classification |
|---|---|---|
| Authentication | Demo code displayed; session stored in localStorage | Backend integration and security enhancement required; identity option and email use require stakeholder approval. |
| Participant management | Local create/read/update/status flows | Backend integration, server authorization, protected data and lifecycle rules required. |
| Business/Department | Local hierarchy and active/inactive statuses | Backend integration and authoritative organisation source/owner approval required. |
| Invitation codes | Local status, date, limit and hierarchy validation | Backend integration, hashed code storage, abuse controls and atomic consumption required. |
| Allocation/claims | Individual/shared allocation records and local claim/release guards | Transactional backend logic and concurrency test required. |
| Reading records | Local completion log with self-verification | Protected server writes, ownership checks, correction workflow and retention rules required. |
| Leaderboards/analytics | Shared frontend calculations, filters and local exports | Authoritative backend service, approved definitions, privacy review and reconciliation required. |
| Audit | Local admin activity records | Protected, attributable, tamper-resistant server audit and retention policy required. |
| Hosting/operations | Local Vite development/preview | Approved infrastructure, environments, deployment, monitoring, backup, support and recovery required. |

The service smoke suite covers selected service paths and calculations. It does not provide browser end-to-end, multi-device concurrency, penetration, accessibility or formal privacy/security evidence. See the Stage 06 QA report and Stage 07 documentation for that evidence boundary.

## 2. Proposed logical architecture

```mermaid
flowchart TB
  subgraph Presentation[Presentation layer]
    PUB[Public portal]
    PAR[Participant portal]
    ADM[Admin portal]
    MAN[Management analytics]
  end
  subgraph App[Application layer — approved API boundary]
    AUTH[Authentication and session adapter]
    P[Participant service]
    ORG[Organisation service]
    INV[Invitation service]
    ALLOC[Juzuk allocation and claim service]
    READ[Reading record service]
    LB[Leaderboard service]
    REP[Reporting service]
    AUD[Audit service]
    NOTIFY[Notification service]
  end
  subgraph Data[Data layer]
    DB[(Relational database)]
    AUDIT[(Protected audit store)]
  end
  IDP[Approved identity provider] --> AUTH
  EMAIL[Approved email service] --> AUTH
  EMAIL --> NOTIFY
  PUB --> AUTH
  PAR --> AUTH
  ADM --> AUTH
  MAN --> AUTH
  AUTH --> P
  AUTH --> ORG
  AUTH --> INV
  AUTH --> ALLOC
  AUTH --> READ
  AUTH --> LB
  AUTH --> REP
  P --> DB
  ORG --> DB
  INV --> DB
  ALLOC --> DB
  READ --> DB
  LB --> DB
  REP --> DB
  NOTIFY --> DB
  P --> AUD
  ORG --> AUD
  INV --> AUD
  ALLOC --> AUD
  READ --> AUD
  AUD --> AUDIT
  subgraph Infra[Infrastructure and operations]
    HOST[Approved application hosting / gateway]
    BK[Encrypted backup and recovery]
    OBS[Monitoring, alerting and operational logging]
    SEC[Secrets, keys and configuration management]
  end
  HOST --> PUB
  HOST --> PAR
  HOST --> ADM
  HOST --> MAN
  HOST --> AUTH
  HOST --> DB
  API --> OBS
  DB --> BK
  SEC --> AUTH
  SEC --> DB
```

The diagram is a logical recommendation, not a selected product topology. A modular backend can initially be delivered as a well-separated application service. Separate microservices should be considered only if approved scale, ownership or isolation needs justify their operational cost.

## 3. Component responsibilities and flows

- **Presentation:** retain the existing public, participant and admin journeys; call APIs over TLS. Do not hold privileged access tokens in browser localStorage.
- **Authentication adapter:** use an approved identity service; validate provider results server-side; create and revoke application sessions; map trusted identities to local programme roles.
- **Participant and organisation services:** apply eligibility, profile, status and hierarchy rules. Expose only fields required by each caller.
- **Invitation service:** validate an opaque code against its hash, state, expiry, remaining usage and active organisation records; consume a use in the same transaction as registration.
- **Allocation service:** enforce allocation scope and claim transitions transactionally. Return conflict when an allocation is already taken.
- **Reading service:** allow an authenticated participant to record completion only against an eligible allocation they own or actively claim. Preserve the self-verification declaration and timestamp.
- **Leaderboard/reporting services:** calculate approved definitions on the server from consistent programme-scoped data. Apply visibility and export authorization on every request.
- **Audit service:** write append-only actor, action, target, reason and change metadata for sensitive operations. Keep secrets and unnecessary personal fields out of logs.
- **Notification service:** send only approved transactional messages and opted-in/configured reminders using an approved delivery service; support suppression and delivery failure handling.
- **Data and infrastructure:** relational integrity, managed backup/restore, protected secrets, health and security monitoring, environments, incident response and service ownership.

Typical registration flow: browser submits code and minimal identity fields → API validates request and authenticates/verifies identity → invitation service locks the code row and checks eligibility → user and programme participation records are created and code usage is consumed in one transaction → audit event commits → configured confirmation may be queued → API returns the participant’s scoped result.

Typical shared claim flow: authenticated participant requests allocation → API verifies programme membership and Department scope → transaction conditionally changes an available allocation and creates one active claim → competing request receives `409 ALLOCATION_UNAVAILABLE` → audit is written in the same transaction boundary or a reliable outbox.

## 4. Notification architecture

Use an application notification adapter to queue approved transactional events, with templates and delivery credentials held server-side. Candidate events are registration confirmation, code/registration support outcomes, programme announcements and milestone notices. Reading reminders must be disabled by default unless the programme owner and privacy stakeholders approve purpose, wording, timing, preference/consent handling and suppression. Do not send messages to employees during architecture work. Use idempotent event IDs, retries with limits, bounce/failure handling, delivery status without unnecessary content, and an approved provider. Do not expose the provider API key to the browser.

## 5. Recommended technology direction

Use PostgreSQL or an equivalent relational database approved for the selected environment because the core rules depend on foreign keys, uniqueness and transactions. Keep the React frontend initially and add a typed API client. Select backend runtime/framework only after internal technology standards and hosting options are known. PostgreSQL is a candidate, not an approved product choice.

## 6. Non-functional requirements to define

Before detailed design, stakeholders should define supported usage/concurrency, availability and recovery targets, response-time expectations, supported browsers/devices, accessibility target, data retention, audit retention, data residency/classification, reporting freshness, maintenance windows, service support and incident severity. No numeric service levels are assumed here.
