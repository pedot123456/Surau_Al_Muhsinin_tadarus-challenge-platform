# Security and Privacy Assessment

## Status and scope

This is a preliminary architecture gap assessment based on source review. It is not a penetration test, privacy impact assessment, legal opinion, PDPA compliance claim or PETRONAS cybersecurity approval. Relevant PETRONAS privacy, legal, IT, cybersecurity and programme stakeholders must review the production design.

## Current prototype exposure

- Participant and admin data, session and settings are stored in browser localStorage and can be read or modified by the browser user.
- The demo verification code is displayed in the interface; no real email challenge or secure session exists.
- Role, account status, invitation rules, leaderboard visibility and record access are implemented in frontend services/components, not enforced by a server.
- Invitation usage and shared allocation claims are not atomic across browsers/devices.
- Reading logs and admin activity are local and editable; no protected audit/retention/backup process exists.
- No production secrets, encryption service, monitoring, security assessment or incident response is configured.
- Demo seed content is fictional. Do not load real employee data into the prototype.

## Recommended control direction

| Risk / area | Potential impact | Proposed control for assessment | Evidence / approval needed |
|---|---|---|---|
| Unauthorised access / privilege escalation | Exposure, unauthorized changes or reports | Approved identity; server-side RBAC and programme/resource checks on each API; least privilege; admin MFA/stronger assurance if required; access review. | Threat model, negative authorization tests, identity and cybersecurity sign-off. |
| Account impersonation / insecure recovery | Access to another participant’s records | Provider-managed verified identity or securely designed passwordless flow; short-lived one-use challenge; attempt/rate limits; secure session expiry/revocation; recovery controls. | Selected identity design, abuse cases and security assessment. |
| Invitation code abuse | Ineligible registration, scope confusion or usage-limit bypass | High-entropy codes stored as keyed hashes; one-time display; atomic redemption; rate limits; revoke/expiry; generic validation responses; monitoring. | Code policy and application/security review. |
| Duplicate Juzuk claims | Conflicting progress and unfair assignment | Transactional conditional update, row lock, one-active-claim unique index, idempotency and concurrent integration tests. | Database migration review and concurrency test evidence. |
| Reading record manipulation | Incorrect progress or reporting | Server derives user identity; checks allocation ownership/claim/status; atomic completion; unique allocation log; reasoned correction workflow and audit. | Approved declaration and correction policy; negative tests. |
| Data leakage through APIs/exports | Email or activity exposed beyond need | Field-level minimisation, scoped queries, privacy-safe leaderboard identity, export controls, expiry, audit and small-group aggregation review. | Data classification, purpose/notice and report approval. |
| Input/transport/application attacks | Injection, CSRF, XSS, abuse or service disruption | Schema validation, parameterized SQL, output encoding, CSRF protection, restrictive CORS, secure headers, rate/size limits, dependency scanning and security testing. | Threat model, code review, test and remediation record. |
| Secret or key compromise | Unauthorized provider/database access | Central secrets manager, key rotation and least privilege; no credentials in frontend bundle or source control; separate environment identities. | Platform/security design and configuration review. |
| Database/backup compromise or loss | Disclosure or unrecoverable data | Approved encryption in transit/at rest, restricted DB network/roles, encrypted backups, restore tests and recovery objectives. | Hosting/data-residency approval and restore evidence. |
| Audit alteration or over-collection | Weak accountability or excess personal data in logs | Append-only or tightly controlled audit; actor/action/target/time/reason; redact secrets; access separation and retention. | Audit requirements, access review and retention approval. |
| Privacy/retention not defined | Excess collection, unclear use or retention | Data inventory, minimisation, purpose and notice, lawful basis/consent as determined by stakeholders, access/correction/deletion and retention schedule. | Privacy/legal review. |
| Operational incident or outage | Service interruption, delayed response or data loss | Monitoring, alerting, incident triage, support ownership, backup/restore, communications and tested rollback. | Operations owner, service objectives and exercise. |

## Privacy design questions

1. What is the approved purpose and minimum data set for registration and administration?
2. Is email required after identity verification, and who may view/export it?
3. What identity display, opt-out and visibility rules apply to individual leaderboards?
4. What notice/consent or other approved basis applies to activity recording and reminders?
5. What are retention, correction, deletion, access request and legal-hold rules?
6. What data classification and residency requirements apply to database, logs, email and backup?
7. What minimum aggregation thresholds are needed to avoid exposing small groups?

## Authentication and authorization recommendation

Do not assume SSO is available. First ask identity and security stakeholders which providers and patterns are approved. If no approved SSO is available, assess an enterprise-managed passwordless email challenge or secure password authentication with verified ownership, expiry, abuse controls, recovery, account lifecycle and monitoring. A PETRONAS SSO/OIDC integration can be evaluated as an optional path subject to identity owner approval, trust configuration, claims/role mapping and security review.

Use a server-side session or approved OIDC flow with Authorization Code + PKCE where applicable. Prefer opaque server-managed sessions in secure HttpOnly cookies for a browser application; define CSRF defenses, idle/absolute expiry and revocation. Never rely on user-provided role, email or participant ID for authorization. Derive identity from the trusted session and scope queries to programme roles.

| Role | Proposed permissions |
|---|---|
| Participant | Read/update approved self-service profile fields; view own allocation and reading history; claim/release eligible shared allocation; submit own completion; view only public/authorized leaderboards. |
| Programme Administrator | Manage assigned programme participants, organisation mapping, codes, allocations, settings and reports; corrections require reason and audit. No platform-wide role management by default. |
| Super Administrator (optional) | Manage platform configuration and programme-admin grants where necessary. Stronger assurance, tightly limited membership, audit and periodic review. Do not create unless operating model requires it. |

## Incident response readiness

Before pilot, define security/privacy incident reporting, triage/severity, evidence preservation, containment, access revocation, recovery, stakeholder notification and post-incident review. Notification timelines and external reporting obligations require formal legal/privacy/security guidance; none are specified here.
