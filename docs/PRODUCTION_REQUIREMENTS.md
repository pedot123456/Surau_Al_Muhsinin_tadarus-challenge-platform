# Production Requirements

This checklist describes work that is not delivered by the local prototype. Prioritisation and control standards must be agreed with the responsible technology, security, privacy and programme owners.

## Product and operating model

- Approved programme scope, policies, participant eligibility, journey, exceptions and support channels.
- Authoritative Business/Department hierarchy and stewardship process.
- Approved allocation, claim/release, reading declaration, correction, leaderboard visibility and KPI definitions.
- Accessibility, supported browsers/devices, language, communications, training, service ownership and incident procedures.

## Identity and authorization

- Approved identity provider and real verification/delivery flow with expiry, abuse prevention and support.
- Server-managed sessions, secure cookies/tokens, expiry/revocation and account lifecycle.
- Server-side role and resource authorization for every operation; least privilege and access recertification.
- Protection against automated abuse, invitation-code guessing and account enumeration as applicable.

## Data and application

- Durable managed database, schema/migrations, integrity constraints and transactional atomic allocation claims.
- Server-side invitation validation, usage limits, status and date enforcement.
- Protected reading, participant, programme and audit records with correction history and approved exports.
- Data minimisation, classification, purpose limitation, notice, retention, deletion and correction process.
- TLS in transit, managed encryption at rest, key/secrets management and environment separation.
- Import/migration, data-quality validation, reconciliation and recovery procedures.

## Infrastructure, operations and assurance

- Approved hosting, domains, network design, environments, CI/CD, configuration and dependency management.
- Backups, restore drills, availability objectives, monitoring, alerting, support, incident response and patching.
- Threat model, code/dependency review, security testing and remediation sign-off before pilot.
- Privacy/legal/governance assessment and required approvals; no claim of formal compliance until assessed and approved.
- Functional, integration, accessibility, cross-browser, performance, failure-recovery and concurrency testing.
- Procurement-reviewed one-time and recurring estimates and named operational/service owners.

## Pilot gate

Do not use the prototype or live employee data as a substitute for these requirements. Pilot entry should require approved scope and cohort, production design, authorized identity and hosting, accepted security/privacy reviews, tested data integrity and concurrency, support readiness, incident/rollback plans, KPI definitions and explicit sponsor authorization.
