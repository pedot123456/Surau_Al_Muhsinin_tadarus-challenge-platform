# Data Migration Plan

## 1. Migration boundary

No migration is performed in Stage 08. The local browser dataset is a fictional demonstration fixture, not a reliable production source. Do not export or migrate real employee information. A future migration exercise should use only explicitly approved synthetic data.

## 2. Candidate mappings

| Prototype collection | Proposed target | Notes |
|---|---|---|
| participants | `users`, `user_roles`, `programme_participants` | Normalize email; separate account identity from programme affiliation. Never migrate demo role/session as trusted production authorization. |
| businesses | `businesses` | Validate approved names, status and source owner; do not assume demo labels are authoritative. |
| departments | `departments` | Validate Business foreign key and naming/duplication policy. |
| invitation codes | `invitation_codes`, optional `invitation_redemptions` | Local plaintext code values must not be copied as plaintext; for a future migration test, issue new synthetic codes or transform to approved keyed hashes. |
| allocations | `juzuk_allocations`, `team_claims` | Validate type-specific owner, Department scope, Juzuk range and state. Reconstruct claim history only if source data supports it. |
| reading logs | `reading_logs` plus correction/audit records | Preserve self-verification and timestamps only where meaningful; validate one completion per allocation and allocation relationship. |
| programme config | `programmes`, `programme_settings` | Confirm dates, registration and visibility rules with programme owner. |
| admin activity | `audit_logs` only if approved | Local entries are editable and lack production audit guarantees; treat as non-authoritative demonstration history, usually exclude from operational history. |
| session/local settings | No migration | Sessions must not be carried into a new environment; browser preferences are not authoritative records. |

## 3. Controlled migration procedure

1. **Approve source and scope:** identify exact approved source, data owner, purpose, data classification, target environment and authorization. Default to synthetic records.
2. **Freeze and snapshot:** for an approved source, capture a read-only snapshot, timestamp, schema/version and cryptographic checksum. Restrict access and document custody.
3. **Profile and validate:** count rows; detect missing IDs, malformed email, inactive references, duplicate normalized emails/codes, invalid Juzuk values, invalid dates, inconsistent Business/Department links, over-limit usage and unsupported states.
4. **Classify and resolve duplicates:** define deterministic matching rules; do not merge ambiguous identities automatically. Route exceptions to the data owner. Record rejected rows and reasons without unnecessary personal data.
5. **Transform to staging:** map to versioned relational schema, generate new IDs where necessary, create only synthetic credentials/codes, normalize timestamps to UTC, and produce a reconciliation manifest.
6. **Load in dependency order:** Businesses → Departments → users/roles → programmes/settings → invitation codes/redemptions → programme participants → allocations → claims → reading logs → approved audit history. Apply constraints and transactions.
7. **Validate relationships and counts:** compare source accepted counts to destination counts by entity/status; verify all foreign keys, unique constraints, allocation/claim relationships, code usage and reading-log links. Retain exception counts and resolution.
8. **Reconcile calculations:** run approved backend calculation fixtures against equivalent prototype service results using synthetic datasets; investigate differences in date windows, denominators, visibility, ties and corrections. Prototype output is a comparison source, not the authority.
9. **UAT and sign-off:** programme/data owner reviews sample records and aggregates; security/privacy/technology reviewers approve handling as required. Keep UAT isolated from production.
10. **Cutover or discard:** production cutover requires a separate authorized plan, freeze window, rollback and final reconciliation. If this is only a prototype exercise, securely remove staging data per approved retention rules.

## 4. Validation evidence

Maintain source/destination count report; row-level exception summary; relationship/constraint checks; checksum and batch ID; reconciliation of invitation uses and allocation/reading totals; leaderboard comparison by defined scope; access audit; and signed business/technical acceptance. Store evidence in approved repositories, not developer workstations containing production records.

## 5. Rollback

Use repeatable versioned scripts and a transaction or controlled batch design. Define stop conditions before execution. For production, restore/rollback strategy must protect writes made after cutover and be tested with representative data before approval. Do not treat deletion of browser localStorage as a production rollback mechanism.
