# Database Design

## 1. Recommended model

Use a relational schema with UUID primary keys, UTC timestamps (`timestamptz`), explicit programme scope and database-enforced relationships. PostgreSQL is a candidate subject to hosting approval. Names below are logical. Production migrations should be versioned and reviewed.

The prototype combines login identity and programme profile. A safer extensible model separates `users` from `programme_participants`; the latter carries programme-specific organisation mapping. The requested `users` fields are represented across these tables.

## 2. Entity relationship diagram

```mermaid
erDiagram
  BUSINESSES ||--o{ DEPARTMENTS : contains
  USERS ||--o{ PROGRAMME_PARTICIPANTS : joins
  PROGRAMMES ||--o{ PROGRAMME_PARTICIPANTS : includes
  BUSINESSES ||--o{ PROGRAMME_PARTICIPANTS : assigns
  DEPARTMENTS ||--o{ PROGRAMME_PARTICIPANTS : assigns
  PROGRAMMES ||--o{ INVITATION_CODES : scopes
  BUSINESSES ||--o{ INVITATION_CODES : maps
  DEPARTMENTS ||--o{ INVITATION_CODES : maps
  INVITATION_CODES ||--o{ PROGRAMME_PARTICIPANTS : registers
  PROGRAMMES ||--o{ JUZUK_ALLOCATIONS : scopes
  BUSINESSES ||--o{ JUZUK_ALLOCATIONS : aggregates
  DEPARTMENTS ||--o{ JUZUK_ALLOCATIONS : aggregates
  PROGRAMME_PARTICIPANTS ||--o{ JUZUK_ALLOCATIONS : individual_assignment
  JUZUK_ALLOCATIONS ||--o{ TEAM_CLAIMS : claimed_by
  PROGRAMME_PARTICIPANTS ||--o{ TEAM_CLAIMS : makes
  PROGRAMME_PARTICIPANTS ||--o{ READING_LOGS : submits
  JUZUK_ALLOCATIONS ||--o| READING_LOGS : completes
  PROGRAMMES ||--|| PROGRAMME_SETTINGS : configures
  USERS ||--o{ AUDIT_LOGS : acts
```

## 3. Proposed entities and keys

| Table | Important fields and constraints |
|---|---|
| `users` | `id PK`, `full_name`, normalized `email`, `status`, `created_at`, `updated_at`. `UNIQUE(email)` on normalized value. No password, OTP secret or provider token stored here unless approved design requires it. |
| `user_roles` | `user_id FK`, `role` (`participant`, `programme_admin`, `super_admin`), optional programme scope; composite primary key. Avoid trusting a role supplied by the client. |
| `businesses` | `id PK`, `name`, optional `description`, `status`, timestamps; unique active name per approved programme scope if required. |
| `departments` | `id PK`, `business_id FK`, `name`, `status`, timestamps; `UNIQUE(business_id,id)` supports composite consistency constraints. Define case/normalization policy. |
| `programmes` | `id PK`, `programme_name`, dates, lifecycle status, timestamps. Validate start/end order. |
| `programme_participants` | `id PK`, `programme_id FK`, `user_id FK`, `business_id`, `department_id`, optional `invitation_code_id`, participation status, joined/updated timestamps. `UNIQUE(programme_id,user_id)`. Composite FK ensures Department belongs to selected Business. |
| `invitation_codes` | `id PK`, `programme_id FK`, `code_hash`, optional non-secret display prefix, Business/Department FKs, `usage_limit`, `usage_count`, `expiry_date`, `status`, timestamps. Unique `(programme_id,code_hash)`. Never log or persist plaintext code. |
| `juzuk_allocations` | `id PK`, `programme_id FK`, `allocation_type` (`individual`,`group`), optional `programme_participant_id`, `business_id`, `department_id`, `juzuk_number` 1–30, state, `completed_at`, timestamps. Check constraints enforce type-specific required/forbidden fields. |
| `team_claims` | `id PK`, `allocation_id FK`, `programme_participant_id FK`, `claimed_at`, nullable `released_at`; partial unique index on `allocation_id WHERE released_at IS NULL` enforces one active claimant. |
| `reading_logs` | `id PK`, `programme_id FK`, `participant_id FK`, `allocation_id UNIQUE FK`, `juzuk_number`, allocation type, `completion_date`, `self_verified BOOLEAN`, `self_verified_at`, `created_at`; keep correction history in audited events or separate append-only corrections table. |
| `programme_settings` | `programme_id PK/FK`, registration state, leaderboard visibility JSON or typed columns, policy text/version, timestamps. Validate supported visibility keys. |
| `audit_logs` | `id PK`, `actor_id FK nullable for system`, action, target type/id, reason, previous/new structured values, request/correlation id, `created_at`; redact credentials and minimise personal data. Restrict update/delete to controlled retention process. |
| `invitation_redemptions` (optional) | One row per successful code use, code and participant FKs, timestamp; provides reliable usage reconciliation rather than relying solely on a counter. `UNIQUE(participant_id,invitation_code_id)` where appropriate. |

## 4. Shared allocation duplicate prevention

Create a unique partial index that prevents more than one group allocation for the same programme, Department and Juzuk, regardless of availability or completion state:

```sql
CREATE UNIQUE INDEX uq_group_juzuk_per_department
  ON juzuk_allocations (programme_id, department_id, juzuk_number)
  WHERE allocation_type = 'group';
```

Require non-null `department_id` for group allocations. For individual assignments, a separate partial unique index can prevent duplicate `(programme_id, programme_participant_id, juzuk_number)` individual assignments. If programme policy allows multiple cycles, include a cycle/cohort key rather than weakening uniqueness implicitly.

Claim safety is separate from allocation uniqueness: lock the allocation row (`SELECT ... FOR UPDATE`) and conditionally transition `available` to `in_progress` in one transaction, then insert the active `team_claims` row. The partial active-claim index is a second guard. On conflict return a defined `409` response.

## 5. Indexes

- Unique normalized user email; user status and role lookup as needed.
- `programme_participants(programme_id,business_id,department_id,status)` for scoped lists and analytics.
- `invitation_codes(programme_id,code_hash)` unique; `(programme_id,status,expiry_date)` for administration; redemption foreign keys.
- `juzuk_allocations(programme_id,department_id,allocation_type,status)`; `(programme_id,participant_id,status)` for personal views; unique group index above.
- `team_claims(allocation_id)` partial active index; `(participant_id,claimed_at)` for claim history.
- `reading_logs(programme_id,completion_date)`, `(programme_id,participant_id,completion_date)`, and unique `allocation_id`.
- `audit_logs(created_at)`, `(actor_id,created_at)`, `(target_type,target_id,created_at)` with retention/partitioning considered only after volume is known.

Use query plans and representative approved scale to refine indexes; avoid indexing every field.

## 6. Validation and referential integrity

- Enforce valid enum/state transitions in application logic and database checks where practical.
- Constrain `juzuk_number BETWEEN 1 AND 30`, `usage_limit IS NULL OR usage_limit >= 0`, `usage_count >= 0`, and `usage_count <= usage_limit` when limit is not null.
- Enforce date ordering and programme membership. Department must belong to selected Business via composite foreign keys.
- Use restrictive delete behavior for users, allocations, logs and audit targets; prefer status/deactivation and an approved retention process over cascading historical deletion.
- Require individual allocations to reference the assigned participant; group allocations to reference a Department and no individual owner.
- Require completion log and allocation state updates in a single transaction; prevent a second canonical reading log for the same allocation.
- Record self-verification declaration, text/policy version if needed, actor and timestamp. It is not independent reading verification.
- Keep role grants separate from user-editable profile fields and apply programme scoping.

## 7. Invitation use atomicity

Within one database transaction: lock the code row; verify code hash, status, expiry, active Business/Department, and remaining capacity; create user/participation; insert redemption; increment `usage_count`; commit. Any failure rolls back all writes. A conditional atomic increment with a capacity predicate is an alternative if it preserves correct error outcomes. Never consume code capacity before registration commits.
